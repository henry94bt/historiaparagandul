/* ¿Dónde pasó? — lees la historia y la clavas en el mapa */
(function () {
  "use strict";
  const { cargar, mezclar, enlaceVideo, esc, record, compartir, descargar, repaso } = window.HPG;
  const zona = document.getElementById("zona");

  const MODOS = {
    todas: { nombre: "Todas las islas", filtro: () => true, escala: 30, vista: [[27.6, -18.2], [29.3, -13.4]] },
    gc:    { nombre: "Solo Gran Canaria", filtro: (r) => r.isla === "Gran Canaria", escala: 6, vista: [[27.73, -15.85], [28.18, -15.35]] },
    resto: { nombre: "El resto de islas", filtro: (r) => r.isla !== "Gran Canaria", escala: 30, vista: [[27.6, -18.2], [29.3, -13.4]] },
  };
  let reels = [], modo = "todas", rondas = 5, seleccion = [], ronda = 0, total = 0, jugadas = [];
  let mapa, capa, miPin = null, estado = "eligiendo";

  function km(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const x = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const puntosDe = (d) => Math.round(1000 * Math.exp(-d / MODOS[modo].escala));
  const textoKm = (d) => (d < 1 ? `${Math.round(d * 1000)} m` : `${d.toLocaleString("es-ES", { maximumFractionDigits: 1 })} km`);
  const pin = (cls) => L.divIcon({ className: "pin-juego " + cls, html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] });

  // ---------- Ajustes ----------
  function portada() {
    const cuenta = (m) => reels.filter(MODOS[m].filtro).length;
    zona.innerHTML = `<p class="intro">Te contamos una historia y tú la clavas en el mapa. Cuantos menos kilómetros de error, más puntos (hasta 1000 por ronda).</p>
      <div class="ajustes">
        <label>Rondas<div class="segmento" id="rondas" style="--n:2">
          <button type="button" data-v="5" aria-pressed="true">5</button><button type="button" data-v="10" aria-pressed="false">10</button></div></label>
        <label>Dónde<select id="modo">${Object.entries(MODOS).map(([k, m]) => `<option value="${k}">${m.nombre} (${cuenta(k)})</option>`).join("")}</select></label>
      </div>
      <button type="button" class="btn btn-calima btn-ancho" id="jugar">A jugar</button>`;
    zona.querySelector("#rondas").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      rondas = Number(b.dataset.v);
      zona.querySelectorAll("#rondas button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    });
    zona.querySelector("#modo").value = modo;
    zona.querySelector("#jugar").onclick = () => { modo = zona.querySelector("#modo").value; empezar(); };
  }

  // ---------- Partida ----------
  function empezar() {
    seleccion = mezclar(reels.filter(MODOS[modo].filtro)).slice(0, rondas);
    ronda = 0; total = 0; jugadas = [];
    zona.innerHTML = `<div class="donde">
      <div>
        <div class="marcador" style="margin-top:0"><span>Ronda <b id="ronda">1</b> de <b>${rondas}</b></span><span>Puntos <b id="total">0</b></span></div>
        <article class="tarjeta" id="pista"></article>
        <div class="donde-pie" style="margin-top:.8rem"><p class="donde-info" id="info">Toca el mapa donde creas que pasó.</p>
          <button type="button" class="btn btn-calima" id="accion" disabled>Confirmar</button></div>
      </div>
      <div id="mapa-juego" aria-label="Mapa de Canarias para marcar tu respuesta"></div>
    </div>`;
    mapa = L.map("mapa-juego", { zoomSnap: 1, attributionControl: true });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 18,
    }).addTo(mapa);
    capa = L.layerGroup().addTo(mapa);
    mapa.on("click", (e) => {
      if (estado !== "eligiendo") return;
      if (miPin) miPin.setLatLng(e.latlng);
      else miPin = L.marker(e.latlng, { icon: pin("pin-yo"), draggable: true }).addTo(capa);
      document.getElementById("accion").disabled = false;
      document.getElementById("info").textContent = "¿Ahí? Puedes moverlo antes de confirmar.";
    });
    document.getElementById("accion").onclick = () => (estado === "eligiendo" ? confirmar() : siguiente());
    nuevaRonda();
  }

  function nuevaRonda() {
    estado = "eligiendo";
    const r = seleccion[ronda];
    capa.clearLayers(); miPin = null;
    document.getElementById("ronda").textContent = ronda + 1;
    document.getElementById("pista").innerHTML = `<div class="pista-compacta"><img src="../img/mini/${r.id}.webp" alt="" width="72" height="72">
      <div><h2>${esc(r.titulo)}</h2><p>${esc(r.resumen)} · ${esc(r.cuando)}</p></div></div>`;
    const b = document.getElementById("accion");
    b.textContent = "Confirmar"; b.disabled = true;
    document.getElementById("info").textContent = "Toca el mapa donde creas que pasó.";
    mapa.invalidateSize();
    mapa.fitBounds(MODOS[modo].vista, { animate: false });
  }

  function confirmar() {
    estado = "revelado";
    const r = seleccion[ronda];
    const real = L.latLng(r.lat, r.lon), yo = miPin.getLatLng();
    miPin.dragging.disable();
    const d = km(yo, real), p = puntosDe(d);
    total += p;
    jugadas.push({ r, ok: p >= 500 });
    L.marker(real, { icon: pin("pin-real") }).addTo(capa);
    L.polyline([yo, real], { color: "#C46E14", weight: 3, dashArray: "6 6" }).addTo(capa);
    mapa.fitBounds(L.latLngBounds([yo, real]), { padding: [50, 50], maxZoom: 14 });
    document.getElementById("total").textContent = total.toLocaleString("es-ES");
    const frase = d < 1 ? "¡Clavado!" : d < 5 ? "¡Muy cerca!" : d < 25 ? "No va mal." : d < 80 ? "Te fuiste un poco." : "Te fuiste a otra isla.";
    document.getElementById("info").innerHTML = `<b>${frase}</b> A ${textoKm(d)} · <b>${p} pts</b><br><a href="${enlaceVideo(r.id)}" target="_blank" rel="noopener" style="color:var(--agua)">Ver el vídeo →</a>`;
    const b = document.getElementById("accion");
    b.textContent = ronda === rondas - 1 ? "Ver resultado" : "Siguiente";
  }

  function siguiente() {
    ronda++;
    if (ronda < rondas) nuevaRonda(); else final();
  }

  function final() {
    mapa.remove();
    const max = rondas * 1000, pct = total / max;
    const v = pct > .85 ? "GPS con patas." : pct > .65 ? "Te conoces las islas de memoria." : pct > .4 ? "Te orientas, que no es poco." : pct > .2 ? "Un paseíto por el mapa no te vendría mal." : "¿Seguro que no estabas en Madeira?";
    const rec = record("donde-" + modo + "-" + rondas, total);
    const datos = { juego: "¿Dónde pasó?", cifra: total.toLocaleString("es-ES"), unidad: "pts", frase: v,
      texto: `Hice ${total.toLocaleString("es-ES")} de ${max.toLocaleString("es-ES")} puntos en «¿Dónde pasó?» de Historia para Gandules. ¿Me superas?`, ruta: "donde.html" };
    zona.innerHTML = `<section class="final entra">
      <div class="cifra">${total.toLocaleString("es-ES")}<small> / ${max.toLocaleString("es-ES")}</small></div>
      <p class="veredicto">${esc(v)}</p><p class="subveredicto">${esc(MODOS[modo].nombre)} · ${rondas} rondas</p>
      <p class="record">${rec.nuevo ? "¡Nuevo récord en este navegador!" : `Tu récord en este modo: ${rec.record.toLocaleString("es-ES")}`}</p>
      <div class="botones dos">
        <button type="button" class="btn btn-calima" id="compartir">Retar a alguien</button>
        <button type="button" class="btn btn-borde" id="otra">Otra partida</button>
      </div>
      <button type="button" class="btn btn-borde btn-ancho" id="descargar" style="margin-top:.6rem;min-height:44px;font-size:.85rem">Descargar la tarjeta</button>
      ${repaso(jugadas)}
      <div class="botones"><a class="btn btn-agua" href="./">Más juegos</a></div>
    </section>`;
    document.getElementById("compartir").onclick = () => compartir(datos);
    document.getElementById("descargar").onclick = () => descargar(datos);
    document.getElementById("otra").onclick = portada;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  cargar().then((rs) => { reels = rs; portada(); })
    .catch(() => { zona.innerHTML = `<p class="intro">No cargaron las historias. Recarga la página en un momento.</p>`; });
})();
