/* ¿Qué fue antes? — racha: ¿la historia nueva pasó antes o después que la conocida? */
(function () {
  "use strict";
  const { cargar, mezclar, separables, EPOCA, esc, record, compartir, descargar, repaso } = window.HPG;
  const zona = document.getElementById("zona");
  let reels = [], bolsa = [], conocida, nueva, racha = 0, jugadas = [], bloqueado = false;

  const colorTexto = (r) => (["antiguo", "xix"].includes(r.epoca) ? "#0A3440" : "#fff");

  function siguienteDe(a) {
    const k = bolsa.findIndex((x) => separables(a, x));
    if (k < 0) return null;
    return bolsa.splice(k, 1)[0];
  }

  const carta = (r, revelada, cls = "") => `
    <article class="carta ${cls}">
      <img src="../${esc(r.imagen)}" alt="" loading="lazy">
      <div class="carta-texto">
        <span class="fecha" style="--c:${EPOCA[r.epoca].color};--t:${colorTexto(r)}">${revelada ? esc(r.cuando) : "¿?"}</span>
        <h2>${esc(r.titulo)}</h2>
      </div>
    </article>`;

  function pintar() {
    zona.innerHTML = `<div class="duelo entra">
      ${carta(conocida, true, "conocida")}
      <p class="vs">La de abajo, ¿pasó antes o después?</p>
      ${carta(nueva, false, "nueva")}
      <div class="botones dos eleccion">
        <button type="button" class="btn btn-calima" data-resp="antes">↑ Antes</button>
        <button type="button" class="btn btn-agua" data-resp="despues">↓ Después</button>
      </div>
      <div id="resultado"></div>
    </div>`;
    bloqueado = false;
  }

  zona.addEventListener("click", (e) => {
    const b = e.target.closest("[data-resp]");
    if (!b || bloqueado) return;
    bloqueado = true;
    const ok = (b.dataset.resp === "antes") === (nueva.anio < conocida.anio);
    jugadas.push({ r: nueva, ok });
    const fecha = zona.querySelector(".nueva .fecha");
    fecha.textContent = nueva.cuando;
    zona.querySelector(".nueva").classList.add(ok ? "acierto" : "fallo", ok ? "entra" : "tiembla");
    zona.querySelectorAll("[data-resp]").forEach((x) => (x.disabled = true));
    if (ok) {
      racha++;
      document.getElementById("racha").textContent = racha;
      setTimeout(() => {
        conocida = nueva;
        nueva = siguienteDe(conocida);
        if (!nueva) { final(true); return; }
        pintar();
      }, 1100);
    } else {
      setTimeout(() => final(false), 1300);
    }
  });

  function veredicto(n) {
    if (n >= 20) return "Máquina del tiempo con patas.";
    if (n >= 12) return "Te sabes la historia mejor que el que la escribió.";
    if (n >= 7) return "Buena racha, sí señor.";
    if (n >= 3) return "No está mal para empezar.";
    return "Eso fue un calentamiento, ¿no?";
  }

  function final(completo) {
    const rec = record("antes", racha);
    document.getElementById("mejor").textContent = Math.max(rec.record, racha);
    const v = completo ? "Te acabaste todas las historias. Respeto." : veredicto(racha);
    const datos = { juego: "¿Qué fue antes?", cifra: racha, unidad: racha === 1 ? "acierto" : "seguidas", frase: v,
      texto: `Llevé una racha de ${racha} en «¿Qué fue antes?» de Historia para Gandules. ¿Me superas?`, ruta: "antes.html" };
    const fallo = !completo ? `<p class="subveredicto">«${esc(nueva.titulo)}» es de ${esc(nueva.cuando)}, y «${esc(conocida.titulo)}» de ${esc(conocida.cuando)}.</p>` : "";
    zona.innerHTML = `<section class="final entra">
      <div class="cifra">${racha}</div>
      <p class="veredicto">${esc(v)}</p>${fallo}
      <p class="record">${rec.nuevo ? "¡Nuevo récord en este navegador!" : `Tu récord: ${rec.record}`}</p>
      <div class="botones dos">
        <button type="button" class="btn btn-calima" id="compartir">Retar a alguien</button>
        <button type="button" class="btn btn-borde" id="otra">Otra racha</button>
      </div>
      <button type="button" class="btn btn-borde btn-ancho" id="descargar" style="margin-top:.6rem;min-height:44px;font-size:.85rem">Descargar la tarjeta</button>
      ${repaso([{ r: primera, ok: null }, ...jugadas])}
      <div class="botones"><a class="btn btn-agua" href="./">Más juegos</a></div>
    </section>`;
    document.getElementById("compartir").onclick = () => compartir(datos);
    document.getElementById("descargar").onclick = () => descargar(datos);
    document.getElementById("otra").onclick = empezar;
  }

  let primera;
  function empezar() {
    racha = 0; jugadas = [];
    document.getElementById("racha").textContent = 0;
    document.getElementById("mejor").textContent = record("antes").record;
    bolsa = mezclar(reels);
    conocida = bolsa.shift();
    primera = conocida;
    nueva = siguienteDe(conocida);
    pintar();
  }

  cargar().then((rs) => { reels = rs; empezar(); })
    .catch(() => { zona.innerHTML = `<p class="intro">No cargaron las historias. Recarga la página en un momento.</p>`; });
})();
