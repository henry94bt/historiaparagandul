/* ============================================================
   comun.js — utilidades compartidas por los juegos
   Carga reels.json, limpia los datos y monta la tarjeta de
   resultado para compartir. Todo en window.HPG.
   ============================================================ */
(function () {
  "use strict";
  const BASE_PUBLICA = "https://henry94bt.github.io/historiaparagandul/site/";

  const EPOCAS = [
    { id: "antes",     nombre: "Antes de la conquista", color: "#7A2E12" },
    { id: "conquista", nombre: "La conquista",          color: "#C46E14" },
    { id: "antiguo",   nombre: "Siglos XVI–XVIII",      color: "#DFA03A" },
    { id: "xix",       nombre: "Siglo XIX",             color: "#5BB3B1" },
    { id: "xx",        nombre: "Siglo XX",              color: "#1F6F7A" },
    { id: "hoy",       nombre: "De 1976 a hoy",         color: "#0A3440" },
  ];
  const EPOCA = Object.fromEntries(EPOCAS.map((e) => [e.id, e]));

  const ISLAS = {
    "Gran Canaria": [27.72, 28.20, -15.85, -15.33], "Tenerife": [28.00, 28.60, -16.95, -16.10],
    "Lanzarote": [28.80, 29.30, -13.95, -13.30], "Fuerteventura": [28.03, 28.80, -14.60, -13.80],
    "La Palma": [28.40, 28.90, -18.05, -17.70], "La Gomera": [28.00, 28.25, -17.40, -17.08],
    "El Hierro": [27.62, 27.86, -18.20, -17.85],
  };
  const islaDe = (r) => {
    for (const [n, [a, b, c, d]] of Object.entries(ISLAS)) if (r.lat >= a && r.lat <= b && r.lon >= c && r.lon <= d) return n;
    return "Canarias";
  };
  const limpiarTitulo = (t) => (t || "").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").replace(/^["“”\s]+|["“”\s]+$/g, "").trim();
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Una fecha es «exacta» si es un año o un rango corto de años (1887–1888)
  const esExacto = (cuando) => /^\d{4}$/.test(cuando) || /^(\d{4})–(\d{4})$/.test(cuando) && (+cuando.slice(5) - +cuando.slice(0, 4)) <= 5;

  let cache;
  function cargar() {
    if (!cache) {
      cache = fetch("../data/reels.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((datos) =>
        datos.map((r) => ({
          ...r,
          titulo: limpiarTitulo(r.titulo),
          isla: islaDe(r),
          exacto: esExacto(r.cuando || ""),
        })));
    }
    return cache;
  }

  const mezclar = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const azar = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // ¿Se puede decir sin trampa cuál de los dos fue antes?
  // Con fechas aproximadas («s. XVI») exigimos al menos 60 años de diferencia.
  function separables(a, b) {
    if (a.anio === b.anio) return false;
    if (a.exacto && b.exacto) return true;
    return Math.abs(a.anio - b.anio) >= 60;
  }

  const enlaceVideo = (id) => `../mapa.html?v=${id}`;

  // ---------- Récords (por navegador) ----------
  function record(clave, valor) {
    try {
      const k = "hpg-record-" + clave;
      const previo = Number(localStorage.getItem(k) || 0);
      if (valor != null && valor > previo) { localStorage.setItem(k, String(valor)); return { nuevo: true, record: valor }; }
      return { nuevo: false, record: previo };
    } catch (e) { return { nuevo: false, record: 0 }; }
  }

  // ---------- Aviso ----------
  let temp;
  function avisar(texto) {
    let a = document.querySelector(".aviso");
    if (!a) { a = document.createElement("div"); a.className = "aviso"; a.setAttribute("role", "status"); document.body.appendChild(a); }
    a.textContent = texto; a.hidden = false;
    clearTimeout(temp); temp = setTimeout(() => (a.hidden = true), 3200);
  }

  // ---------- Tarjeta de resultado (imagen 1080x1350 para redes) ----------
  let logoImg;
  const cargarLogo = () => logoImg || (logoImg = new Promise((ok) => {
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = "../img/logo.png";
  }));

  function envolver(ctx, texto, ancho) {
    const palabras = texto.split(" "), lineas = []; let l = "";
    for (const p of palabras) { const t = l ? l + " " + p : p; if (ctx.measureText(t).width > ancho && l) { lineas.push(l); l = p; } else l = t; }
    if (l) lineas.push(l);
    return lineas;
  }

  async function tarjeta({ juego, cifra, unidad, frase }) {
    await document.fonts.ready;
    const W = 1080, H = 1350, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#0A3440"; x.fillRect(0, 0, W, H);
    // franja de épocas
    const anchoF = (W - 160) / EPOCAS.length;
    EPOCAS.forEach((e, i) => { x.fillStyle = e.id === "hoy" ? "#96D6D6" : e.color; x.fillRect(80 + i * anchoF, 120, anchoF - 8, 14); });
    const logo = await cargarLogo();
    if (logo) x.drawImage(logo, 80, 190, logo.width * (120 / logo.height), 120);
    x.fillStyle = "#96D6D6"; x.font = "600 40px Poppins, sans-serif";
    x.fillText(juego.toUpperCase(), 80, 430);
    x.fillStyle = "#C46E14"; x.font = "700 300px Poppins, sans-serif";
    x.fillText(String(cifra), 70, 720);
    const wC = x.measureText(String(cifra)).width;
    x.fillStyle = "#96D6D6"; x.font = "600 64px Poppins, sans-serif";
    x.fillText(unidad, 70 + wC + 24, 720);
    x.fillStyle = "#F6F1E9"; x.font = "600 58px Poppins, sans-serif";
    envolver(x, frase, W - 160).slice(0, 4).forEach((l, i) => x.fillText(l, 80, 860 + i * 76));
    x.fillStyle = "#96D6D6"; x.font = "500 36px Poppins, sans-serif";
    x.fillText("¿Me superas? · Historia para Gandules", 80, H - 110);
    return new Promise((ok) => c.toBlob(ok, "image/png"));
  }

  // Compartir: imagen + texto en móvil; en escritorio, copiar el texto
  async function compartir({ juego, cifra, unidad, frase, texto, ruta }) {
    const url = (/github\.io$/.test(location.hostname) ? BASE_PUBLICA : new URL("../", location.href).href) + "juegos/" + ruta;
    const mensaje = `${texto}\n${url}`;
    try {
      const blob = await tarjeta({ juego, cifra, unidad, frase });
      const archivo = new File([blob], "historia-para-gandules.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [archivo] }) && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ files: [archivo], text: mensaje });
        return;
      }
      if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ text: texto, url }); return; }
      await navigator.clipboard.writeText(mensaje);
      avisar("Resultado copiado. Pégalo en el grupo y que sufran.");
    } catch (e) {
      if (e && e.name === "AbortError") return;
      avisar("No se pudo compartir. Prueben a descargar la imagen.");
    }
  }

  async function descargar(datos) {
    const blob = await tarjeta(datos);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "historia-para-gandules.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // Lista de repaso al final: cada historia jugada enlaza a su vídeo
  function repaso(items) {
    return `<section class="repaso"><h2>Los vídeos de esta partida</h2><ol>${items.map(({ r, ok }) => `
      <li><a href="${enlaceVideo(r.id)}">
        <img src="../img/mini/${r.id}.webp" alt="" loading="lazy" width="44" height="44">
        <span>${esc(r.titulo)}</span>
        ${ok == null ? "" : `<span class="icono ${ok ? "bien" : "mal"}" aria-label="${ok ? "Acierto" : "Fallo"}">${ok ? "✓" : "✗"}</span>`}
      </a></li>`).join("")}</ol></section>`;
  }

  window.HPG = { EPOCAS, EPOCA, cargar, mezclar, azar, separables, enlaceVideo, record, avisar, compartir, descargar, repaso, esc };
})();
