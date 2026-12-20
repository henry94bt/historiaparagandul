/* ============================================================
   mapa.js — Historia para Gandules
   Lee data/reels.json (con anio, cuando, resumen y epoca, que añade
   pipeline/enriquecer_epocas.py) y pinta el mapa, la línea temporal,
   la lista, la ficha, la ruta cronológica y el modo «cerca de mí».
   Sin frameworks: Leaflet + markercluster y poco más.
   ============================================================ */
(function () {
  "use strict";

  // Dirección pública, para los enlaces que se comparten
  const BASE_PUBLICA = "https://henry94bt.github.io/historiaparagandul/site/";

  // Épocas: el color va de la calima (lo más antiguo) al océano (lo más reciente)
  const EPOCAS = [
    { id: "antes",     nombre: "Antes de la conquista", corto: "Antes",     rango: "hasta 1402",  color: "#7A2E12" },
    { id: "conquista", nombre: "La conquista",          corto: "Conquista", rango: "1402–1496",   color: "#C46E14" },
    { id: "antiguo",   nombre: "Siglos XVI–XVIII",      corto: "XVI–XVIII", rango: "1497–1799",   color: "#DFA03A" },
    { id: "xix",       nombre: "Siglo XIX",             corto: "XIX",       rango: "1800–1899",   color: "#5BB3B1" },
    { id: "xx",        nombre: "Siglo XX",              corto: "XX",        rango: "1900–1975",   color: "#1F6F7A" },
    { id: "hoy",       nombre: "De 1976 a hoy",         corto: "Hoy",       rango: "1976–hoy",    color: "#0A3440" },
  ];
  const EPOCA = Object.fromEntries(EPOCAS.map((e) => [e.id, e]));

  // El JSON no trae la isla: la deducimos de las coordenadas
  const ISLAS = {
    "Gran Canaria":  [27.72, 28.20, -15.85, -15.33],
    "Tenerife":      [28.00, 28.60, -16.95, -16.10],
    "Lanzarote":     [28.80, 29.30, -13.95, -13.30],
    "Fuerteventura": [28.03, 28.80, -14.60, -13.80],
    "La Palma":      [28.40, 28.90, -18.05, -17.70],
    "La Gomera":     [28.00, 28.25, -17.40, -17.08],
    "El Hierro":     [27.62, 27.86, -18.20, -17.85],
  };
  const islaDe = (r) => {
    for (const [n, [a, b, c, d]] of Object.entries(ISLAS)) if (r.lat >= a && r.lat <= b && r.lon >= c && r.lon <= d) return n;
    return "Otras";
  };

  const $ = (s) => document.querySelector(s);
  const normalizar = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Quita comillas envolventes y emojis de los títulos que vienen de Instagram
  const limpiarTitulo = (t) => (t || "").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/^["“”\s]+|["“”\s]+$/g, "").trim();
  const movil = () => window.matchMedia("(max-width: 760px)").matches;
  const num = (n) => Number(n || 0).toLocaleString("es-ES");

  const ICONOS = {
    atras: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    compartir: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/></svg>',
  };

  // ---------- Estado ----------
  const estado = { epoca: "", isla: "", tema: "", q: "", cerca: null, abierto: null };
  let reels = [];
  let porId = new Map();
  let marcadores = new Map();
  let visibles = [];
  let marcadorYo = null;

  // ---------- Mapa ----------
  const mapa = L.map("mapa", { zoomControl: false, zoomSnap: 0.25, zoomDelta: 0.5, attributionControl: true, minZoom: 6, maxBounds: [[25.5, -20.5], [31, -11]] })
    .setView([28.3, -15.8], 7);
  L.control.zoom({ position: "topright" }).addTo(mapa);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(mapa);

  const grupo = L.markerClusterGroup({
    maxClusterRadius: (z) => (z < 10 ? 50 : 36),
    showCoverageOnHover: false,
    spiderfyDistanceMultiplier: 1.4,
    iconCreateFunction(c) {
      const hijos = c.getAllChildMarkers();
      const n = hijos.length;
      // Anillo con el reparto de épocas del grupo
      const cuenta = {};
      hijos.forEach((m) => (cuenta[m.options.epoca] = (cuenta[m.options.epoca] || 0) + 1));
      let acum = 0;
      const tramos = EPOCAS.filter((e) => cuenta[e.id]).map((e) => {
        const ini = (acum / n) * 360; acum += cuenta[e.id];
        return `${e.color} ${ini}deg ${(acum / n) * 360}deg`;
      });
      const lado = n < 10 ? 38 : n < 40 ? 46 : 54;
      return L.divIcon({
        html: `<div style="--anillo:conic-gradient(${tramos.join(",")})"><b>${n}</b></div>`,
        className: "grupo", iconSize: [lado, lado],
      });
    },
  });
  mapa.addLayer(grupo);

  const iconoPin = (r, activo) => L.divIcon({
    className: "pin" + (activo ? " activo" : ""),
    html: `<span style="--c:${EPOCA[r.epoca]?.color || "#4b6670"}"></span>`,
    iconSize: [18, 18], iconAnchor: [9, 9],
  });

  // Margen que tapa el panel, para encuadrar y centrar bien
  function huecos() {
    if (movil()) {
      const vis = window.innerHeight - $("#panel").getBoundingClientRect().top;
      return { tl: [24, 72], br: [24, Math.max(vis, 0) + 24], dx: 0, dy: (Math.max(vis, 0) - 56) / 2 };
    }
    const w = $("#panel").getBoundingClientRect().right;
    return { tl: [w + 24, 24], br: [56, 24], dx: -w / 2, dy: 0 };
  }

  function encuadrar(lista, animar = true) {
    if (!lista.length) return;
    const h = huecos();
    const b = L.latLngBounds(lista.map((r) => [r.lat, r.lon]));
    mapa.fitBounds(b, { paddingTopLeft: h.tl, paddingBottomRight: h.br, maxZoom: 13, animate: animar });
  }

  // Centra un punto en la parte del mapa que no tapa el panel
  function centrarEn(latlng, zoom) {
    const h = huecos();
    const p = mapa.project(latlng, zoom).add([h.dx, h.dy]);
    const destino = mapa.unproject(p, zoom);
    const lejos = mapa.getCenter().distanceTo(destino) > 40000;
    if (lejos) mapa.flyTo(destino, zoom, { duration: 0.9 });
    else mapa.setView(destino, zoom, { animate: true });
  }

  // ---------- Filtrado ----------
  const pasaFiltros = (r, sinEpoca) =>
    (sinEpoca || !estado.epoca || r.epoca === estado.epoca) &&
    (!estado.isla || r.isla === estado.isla) &&
    (!estado.tema || r.categoria === estado.tema) &&
    (!estado.q || r.busqueda.includes(estado.q));

  const cronologico = (a, b) => a.anio - b.anio || a.id - b.id;

  function distanciaKm(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const textoDist = (km) => (km < 1 ? `a ${Math.round(km * 1000)} m` : `a ${km.toLocaleString("es-ES", { maximumFractionDigits: km < 10 ? 1 : 0 })} km`);

  function aplicar({ encuadre = true } = {}) {
    visibles = reels.filter((r) => pasaFiltros(r)).sort(cronologico);

    grupo.clearLayers();
    grupo.addLayers(visibles.map((r) => marcadores.get(r.id)));

    pintarLinea();
    pintarLista();
    if (encuadre && visibles.length && !estado.cerca) encuadrar(visibles);
  }

  // ---------- Línea temporal ----------
  function pintarLinea() {
    const cuenta = {};
    reels.forEach((r) => { if (pasaFiltros(r, true)) cuenta[r.epoca] = (cuenta[r.epoca] || 0) + 1; });
    const barra = $("#epocas");
    barra.classList.toggle("filtrada", !!estado.epoca);
    barra.innerHTML = EPOCAS.map((e) => {
      const n = cuenta[e.id] || 0;
      return `<button type="button" class="tramo" data-epoca="${e.id}" style="--peso:${Math.max(n, 8)};--c:${e.color}"
        aria-pressed="${estado.epoca === e.id}" title="${e.nombre} (${e.rango}): ${n} ${n === 1 ? "historia" : "historias"}">
        <i></i><span>${e.corto}<small>${n}</small></span></button>`;
    }).join("");
    $("#epoca-todas").setAttribute("aria-pressed", String(!estado.epoca));
  }

  // ---------- Lista ----------
  function pintarLista() {
    const n = visibles.length;
    let filas = visibles;
    if (estado.cerca) {
      filas = visibles.map((r) => ({ r, d: distanciaKm(estado.cerca, r) })).sort((a, b) => a.d - b.d);
    }
    const ep = estado.epoca ? ` · ${EPOCA[estado.epoca].nombre}` : "";
    $("#contador").textContent = n === 0 ? "" :
      estado.cerca ? `${n} ${n === 1 ? "historia" : "historias"}, de la más cercana a la más lejana`
                   : `${n} ${n === 1 ? "historia" : "historias"}${ep}, en orden cronológico`;

    if (!n) {
      $("#lista").innerHTML = `<li class="vacio"><b>Aquí no pasó nada… o eso dicen.</b>Ninguna historia con estos filtros. Prueben a quitar alguno.</li>`;
      return;
    }
    $("#lista").innerHTML = filas.map((f) => {
      const r = f.r || f;
      const extra = f.d != null ? textoDist(f.d) : r.isla;
      return `<li><button type="button" class="tarjeta" data-id="${r.id}">
        <img src="img/mini/${r.id}.webp" alt="" loading="lazy" decoding="async" width="56" height="56">
        <span><span class="meta" style="--c:${EPOCA[r.epoca].color}"><i></i>${esc(r.cuando)} · ${esc(extra)}</span>
        <h3>${esc(r.titulo)}</h3></span></button></li>`;
    }).join("");
  }

  // ---------- Ficha ----------
  function abrirFicha(id, { historial = true, mover = true } = {}) {
    const r = porId.get(id);
    if (!r) return;
    if (estado.abierto != null && estado.abierto !== id) marcarActivo(estado.abierto, false);
    estado.abierto = id;
    marcarActivo(id, true);

    // Ruta: anterior y siguiente en orden cronológico dentro de lo filtrado
    let orden = visibles.includes(r) ? visibles : reels.slice().sort(cronologico);
    const i = orden.indexOf(r);
    const ant = orden[i - 1], sig = orden[i + 1];
    const ep = EPOCA[r.epoca];
    const desc = r.descripcion || "";

    const v = $("#vista-ficha");
    v.innerHTML = `
      <div class="ficha-top">
        <button type="button" class="volver" data-accion="cerrar">${ICONOS.atras} Todas las historias</button>
        <button type="button" class="icono" data-accion="compartir" aria-label="Compartir esta historia" title="Compartir">${ICONOS.compartir}</button>
      </div>
      <div class="ficha-media" id="media">
        <img src="${esc(r.imagen)}" alt="">
        <button type="button" class="play" data-accion="video" aria-label="Ver el vídeo aquí"><span>${ICONOS.play} Ver el vídeo aquí</span></button>
      </div>
      <div class="ficha-cuerpo">
        <span class="sello" style="--c:${ep.color};--t:${["antiguo", "xix"].includes(ep.id) ? "#0A3440" : "#fff"}">${esc(r.cuando)} · ${esc(ep.nombre)}</span>
        <h2>${esc(r.titulo)}</h2>
        <p class="resumen">${esc(r.resumen || "")}</p>
        <div class="datos"><span><b>${esc(r.isla)}</b></span><span>${esc(r.categoria)}</span><span>${num(r.visualizaciones)} reproducciones</span></div>
        ${desc ? `<details class="mas"><summary>Leer la historia completa</summary><p>${esc(desc)}</p></details>` : ""}
        <div class="acciones">
          <a class="btn btn-oceano" href="${esc(r.url_post)}" target="_blank" rel="noopener">${ICONOS.ig} En Instagram</a>
          <button type="button" class="btn btn-borde" data-accion="compartir">${ICONOS.compartir} Compartir</button>
        </div>
        <div class="recorrido">
          <div class="recorrido-titulo">Recorre la historia · ${i + 1} de ${orden.length}</div>
          <div class="progreso"><i style="width:${((i + 1) / orden.length) * 100}%"></i></div>
          <div class="pasos">
            <button type="button" class="paso ant" ${ant ? `data-id="${ant.id}"` : "disabled"}>
              <small>← ${ant ? esc(ant.cuando) : "Principio"}</small><span>${ant ? esc(ant.titulo) : "Antes de esto, solo lava"}</span></button>
            <button type="button" class="paso sig" ${sig ? `data-id="${sig.id}"` : "disabled"}>
              <small>${sig ? esc(sig.cuando) : "Fin"} →</small><span>${sig ? esc(sig.titulo) : "Y hasta aquí, por ahora"}</span></button>
          </div>
        </div>
      </div>`;
    $("#vista-lista").hidden = true;
    v.hidden = false;
    v.scrollTop = 0;

    if (movil() && $("#panel").dataset.estado === "asomo") ponerHoja("medio");
    if (mover) mostrarEnMapa(r);

    const url = new URL(location.href);
    url.searchParams.set("v", id);
    if (historial) history.pushState({ v: id }, "", url);
    else history.replaceState({ v: id }, "", url);
    document.title = `${r.titulo} · Historia para Gandules`;
  }

  function cerrarFicha({ historial = true } = {}) {
    if (estado.abierto == null) return;
    marcarActivo(estado.abierto, false);
    estado.abierto = null;
    $("#vista-ficha").hidden = true;
    $("#vista-ficha").innerHTML = "";
    $("#vista-lista").hidden = false;
    const url = new URL(location.href);
    url.searchParams.delete("v");
    if (historial) history.pushState({}, "", url);
    document.title = "Mapa de la historia de Canarias · Historia para Gandules";
  }

  function marcarActivo(id, activo) {
    const m = marcadores.get(id), r = porId.get(id);
    if (m && r) m.setIcon(iconoPin(r, activo));
  }

  function mostrarEnMapa(r) {
    const m = marcadores.get(r.id);
    const zoom = Math.max(mapa.getZoom(), 11.5);
    if (m && grupo.hasLayer(m)) {
      // Si está dentro de un grupo, nos acercamos hasta que se vea solo
      const padre = grupo.getVisibleParent(m);
      if (padre && padre !== m) {
        centrarEn(m.getLatLng(), Math.max(zoom, 16));
        return;
      }
    }
    centrarEn([r.lat, r.lon], zoom);
  }

  function verVideo() {
    const r = porId.get(estado.abierto);
    if (!r) return;
    const base = r.url_post.endsWith("/") ? r.url_post : r.url_post + "/";
    $("#media").innerHTML = `<iframe src="${esc(base)}embed/" title="Vídeo: ${esc(r.titulo)}" loading="lazy" allowfullscreen scrolling="no" allow="encrypted-media; picture-in-picture"></iframe>`;
    if (movil()) ponerHoja("lleno");
  }

  async function compartir() {
    const r = porId.get(estado.abierto);
    if (!r) return;
    const enLocal = !/github\.io$/.test(location.hostname);
    const url = enLocal ? new URL(`v/${r.id}.html`, location.href).href : `${BASE_PUBLICA}v/${r.id}.html`;
    const datos = { title: r.titulo, text: `${r.resumen} 📍 Historia para Gandules`, url };
    try {
      if (navigator.share && movil()) { await navigator.share(datos); return; }
      await navigator.clipboard.writeText(url);
      avisar("Enlace copiado. Directo al grupo de la familia.");
    } catch (e) {
      if (e && e.name === "AbortError") return;
      prompt("Copia este enlace:", url);
    }
  }

  // ---------- Cerca de mí ----------
  function cercaDeMi() {
    const btn = $("#btn-cerca");
    if (estado.cerca) { // segundo toque: apagar
      estado.cerca = null;
      if (marcadorYo) { mapa.removeLayer(marcadorYo); marcadorYo = null; }
      btn.setAttribute("aria-pressed", "false");
      btn.lastChild.textContent = " Cerca de mí";
      aplicar();
      return;
    }
    if (!("geolocation" in navigator)) { avisar("Este navegador no sabe dónde está. Ni nosotros."); return; }
    btn.setAttribute("aria-busy", "true");
    navigator.geolocation.getCurrentPosition((pos) => {
      btn.removeAttribute("aria-busy");
      const yo = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      estado.cerca = yo;
      btn.setAttribute("aria-pressed", "true");
      btn.lastChild.textContent = " Quitar «cerca»";
      if (marcadorYo) mapa.removeLayer(marcadorYo);
      marcadorYo = L.marker([yo.lat, yo.lon], { icon: L.divIcon({ className: "yo", html: "<span></span>", iconSize: [18, 18] }), interactive: false, keyboard: false }).addTo(mapa);
      aplicar({ encuadre: false });
      const cercanos = visibles.map((r) => ({ r, d: distanciaKm(yo, r) })).sort((a, b) => a.d - b.d);
      if (!cercanos.length) return;
      if (cercanos[0].d > 250) {
        avisar("Parece que no están en Canarias. Les enseñamos lo más cercano igual.");
        encuadrar(cercanos.slice(0, 5).map((c) => c.r));
      } else {
        const b = L.latLngBounds([[yo.lat, yo.lon], ...cercanos.slice(0, 4).map((c) => [c.r.lat, c.r.lon])]);
        const h = huecos();
        mapa.fitBounds(b, { paddingTopLeft: h.tl, paddingBottomRight: h.br, maxZoom: 15 });
      }
      if (movil()) ponerHoja("medio");
      $("#vista-lista").scrollTop = $("#contador").offsetTop - $("#vista-lista").offsetTop - 8;
    }, () => {
      btn.removeAttribute("aria-busy");
      avisar("Sin permiso de ubicación no hay «cerca de mí». Pueden activarlo en el navegador.");
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  // ---------- Hoja deslizante (móvil) ----------
  const ESTADOS = ["asomo", "medio", "lleno"];
  function ponerHoja(e) {
    $("#panel").dataset.estado = e;
  }
  function arrastreHoja() {
    const panel = $("#panel"), asa = $("#asa");
    let y0 = null, t0 = 0, top0 = 0, movido = false;
    const alturas = () => {
      const H = panel.offsetHeight, vh = window.innerHeight;
      return { asomo: H - 232, medio: H - vh * 0.55, lleno: 0 };
    };
    asa.addEventListener("pointerdown", (ev) => {
      if (!movil()) return;
      y0 = ev.clientY; t0 = performance.now(); movido = false;
      top0 = new DOMMatrix(getComputedStyle(panel).transform).m42;
      asa.setPointerCapture(ev.pointerId);
      panel.classList.add("arrastrando");
    });
    asa.addEventListener("pointermove", (ev) => {
      if (y0 == null) return;
      const dy = ev.clientY - y0;
      if (Math.abs(dy) > 4) movido = true;
      const y = Math.min(Math.max(top0 + dy, 0), panel.offsetHeight - 120);
      panel.style.transform = `translateY(${y}px)`;
    });
    const soltar = (ev) => {
      if (y0 == null) return;
      panel.classList.remove("arrastrando");
      const dy = ev.clientY - y0, dt = performance.now() - t0;
      panel.style.transform = "";
      y0 = null;
      const actual = panel.dataset.estado;
      if (!movido) { // toque: siguiente estado
        ponerHoja(actual === "asomo" ? "medio" : actual === "medio" ? "lleno" : "asomo");
        return;
      }
      const vel = dy / Math.max(dt, 1);
      const idx = ESTADOS.indexOf(actual);
      if (Math.abs(vel) > 0.5) { ponerHoja(ESTADOS[Math.min(Math.max(idx + (vel < 0 ? 1 : -1), 0), 2)]); return; }
      const y = top0 + dy, a = alturas();
      const masCerca = ESTADOS.reduce((m, e) => (Math.abs(a[e] - y) < Math.abs(a[m] - y) ? e : m), "asomo");
      ponerHoja(masCerca);
    };
    asa.addEventListener("pointerup", soltar);
    asa.addEventListener("pointercancel", soltar);
  }

  // ---------- Avisos ----------
  let temporizador;
  function avisar(texto) {
    const a = $("#aviso");
    a.textContent = texto;
    a.hidden = false;
    document.body.style.setProperty("--visible-px", (window.innerHeight - $("#panel").getBoundingClientRect().top) + "px");
    clearTimeout(temporizador);
    temporizador = setTimeout(() => (a.hidden = true), 3500);
  }

  // ---------- Controles ----------
  function construirControles() {
    const islas = {}, temas = {};
    reels.forEach((r) => { islas[r.isla] = (islas[r.isla] || 0) + 1; temas[r.categoria] = (temas[r.categoria] || 0) + 1; });
    const opciones = (obj) => Object.keys(obj).sort((a, b) => obj[b] - obj[a]).map((k) => `<option value="${esc(k)}">${esc(k)} (${obj[k]})</option>`).join("");
    $("#isla").insertAdjacentHTML("beforeend", opciones(islas));
    $("#tema").insertAdjacentHTML("beforeend", opciones(temas));

    $("#isla").addEventListener("change", (e) => { estado.isla = e.target.value; aplicar(); });
    $("#tema").addEventListener("change", (e) => { estado.tema = e.target.value; aplicar(); });

    let espera;
    $("#buscar").addEventListener("input", (e) => {
      clearTimeout(espera);
      espera = setTimeout(() => { estado.q = normalizar(e.target.value.trim()); aplicar(); }, 180);
    });
    $("#buscar").addEventListener("focus", () => { if (movil() && $("#panel").dataset.estado === "asomo") ponerHoja("medio"); });

    $("#epocas").addEventListener("click", (e) => {
      const b = e.target.closest(".tramo");
      if (!b) return;
      estado.epoca = estado.epoca === b.dataset.epoca ? "" : b.dataset.epoca;
      aplicar();
    });
    $("#epoca-todas").addEventListener("click", () => { estado.epoca = ""; aplicar(); });

    $("#btn-ruta").addEventListener("click", () => {
      if (!visibles.length) return;
      abrirFicha(visibles[0].id);
      if (movil()) ponerHoja("medio");
    });
    $("#btn-cerca").addEventListener("click", cercaDeMi);

    $("#lista").addEventListener("click", (e) => {
      const t = e.target.closest(".tarjeta");
      if (t) abrirFicha(Number(t.dataset.id));
    });
    $("#vista-ficha").addEventListener("click", (e) => {
      const paso = e.target.closest(".paso[data-id]");
      if (paso) { abrirFicha(Number(paso.dataset.id), { historial: false }); return; }
      const a = e.target.closest("[data-accion]");
      if (!a) return;
      if (a.dataset.accion === "cerrar") cerrarFicha();
      if (a.dataset.accion === "video") verVideo();
      if (a.dataset.accion === "compartir") compartir();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && estado.abierto != null) cerrarFicha();
      if (estado.abierto != null && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
        const btn = e.key === "ArrowRight" ? $(".paso.sig[data-id]") : e.key === "ArrowLeft" ? $(".paso.ant[data-id]") : null;
        if (btn) btn.click();
      }
    });

    window.addEventListener("popstate", () => {
      const v = new URL(location.href).searchParams.get("v");
      if (v != null && porId.has(Number(v))) abrirFicha(Number(v), { historial: false });
      else cerrarFicha({ historial: false });
    });

    // En móvil, tocar el mapa vacío baja la hoja
    mapa.on("click", () => { if (movil() && $("#panel").dataset.estado !== "asomo") ponerHoja("asomo"); });
    arrastreHoja();
  }

  // ---------- Arranque ----------
  fetch("data/reels.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((datos) => {
      reels = datos.map((r) => ({
        ...r,
        titulo: limpiarTitulo(r.titulo),
        epoca: r.epoca || "xx",
        anio: r.anio ?? 1950,
        cuando: r.cuando || "",
        isla: islaDe(r),
        busqueda: normalizar([r.titulo, r.descripcion, r.resumen, (r.hashtags || []).join(" ")].join(" ")),
      }));
      porId = new Map(reels.map((r) => [r.id, r]));
      reels.forEach((r) => {
        const m = L.marker([r.lat, r.lon], { icon: iconoPin(r, false), epoca: r.epoca, title: r.titulo, riseOnHover: true });
        m.on("click", () => abrirFicha(r.id));
        marcadores.set(r.id, m);
      });
      construirControles();

      const v = new URL(location.href).searchParams.get("v");
      const inicial = v != null && porId.has(Number(v)) ? Number(v) : null;
      aplicar({ encuadre: inicial == null });
      if (inicial != null) {
        // Enlace directo a un vídeo: vamos derechos a su ficha
        const r = porId.get(inicial);
        mapa.setView([r.lat, r.lon], 12, { animate: false });
        abrirFicha(inicial, { historial: false });
      }
    })
    .catch((err) => {
      console.error("No se pudo cargar reels.json:", err);
      $("#lista").innerHTML = `<li class="vacio"><b>No cargaron las historias.</b>Recarguen la página en un momento.</li>`;
    });
})();
