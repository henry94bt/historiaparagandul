/* Línea del tiempo: coloca cada historia en su hueco. 3 vidas. */
(function () {
  "use strict";
  const { cargar, mezclar, separables, EPOCA, esc, record, compartir, descargar, repaso } = window.HPG;
  const zona = document.getElementById("zona");
  const VIDAS = 3;
  let reels = [], bolsa = [], linea = [], actual, vidas, puntos, jugadas = [], bloqueado = false;

  const colorTexto = (r) => (["antiguo", "xix"].includes(r.epoca) ? "#0A3440" : "#fff");

  // La siguiente historia tiene que poderse distinguir de todas las que ya están en la línea
  function sacar() {
    const k = bolsa.findIndex((x) => linea.every((y) => separables(x, y)));
    return k < 0 ? null : bolsa.splice(k, 1)[0];
  }

  const hito = (r, cls = "") => `<li class="hito ${cls}" style="--c:${EPOCA[r.epoca].color}">
    <img src="../img/mini/${r.id}.webp" alt="" width="44" height="44"><span><b>${esc(r.cuando)}</b>${esc(r.titulo)}</span></li>`;

  const hueco = (k) => {
    const prev = linea[k - 1], sig = linea[k];
    const txt = !prev ? `Antes de ${sig.cuando}` : !sig ? `Después de ${prev.cuando}` : `Entre ${prev.cuando} y ${sig.cuando}`;
    return `<li><button type="button" class="hueco" data-pos="${k}">＋ ${esc(txt)}</button></li>`;
  };

  function pintar(marcado) {
    document.getElementById("puntos").textContent = puntos;
    document.getElementById("vidas").textContent = "●".repeat(vidas) + "○".repeat(VIDAS - vidas);
    const items = [];
    linea.forEach((r, k) => {
      if (!marcado) items.push(hueco(k));
      items.push(hito(r, marcado && marcado.r === r ? (marcado.ok ? "nuevo-bien entra" : "nuevo-mal tiembla") : ""));
    });
    if (!marcado) items.push(hueco(linea.length));
    const porColocar = actual && !marcado ? `<div class="por-colocar entra">
        <article class="carta"><img src="../${esc(actual.imagen)}" alt=""><div class="carta-texto">
          <span class="fecha" style="background:var(--calima)">¿Cuándo?</span><h2>${esc(actual.titulo)}</h2></div></article></div>` : "";
    const aviso = marcado ? `<div class="solucion ${marcado.ok ? "bien" : "mal"} entra" style="color:var(--tinta)"><b>${marcado.ok ? "¡En su sitio!" : "Ahí no era."}</b>
      «${esc(marcado.r.titulo)}» es de ${esc(marcado.r.cuando)}.</div>` : "";
    zona.innerHTML = `${porColocar}${aviso}<ol class="linea-tiempo ${marcado ? "resuelto" : ""}">${items.join("")}</ol>`;
  }

  zona.addEventListener("click", (e) => {
    const b = e.target.closest(".hueco");
    if (!b || bloqueado) return;
    bloqueado = true;
    const k = Number(b.dataset.pos);
    const prev = linea[k - 1], sig = linea[k];
    const ok = (!prev || prev.anio < actual.anio) && (!sig || actual.anio < sig.anio);
    const r = actual;
    jugadas.push({ r, ok });
    if (ok) puntos++; else vidas--;
    linea.push(r);
    linea.sort((a, b) => a.anio - b.anio);
    pintar({ r, ok });
    const nodo = zona.querySelector(".nuevo-bien, .nuevo-mal");
    if (nodo) nodo.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(() => {
      if (vidas <= 0) return final(false);
      actual = sacar();
      if (!actual) return final(true);
      bloqueado = false;
      pintar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, ok ? 1300 : 2200);
  });

  function veredicto(n) {
    if (n >= 20) return "Tienes la historia de Canarias ordenadita en la cabeza.";
    if (n >= 12) return "Esto ya es nivel catedrático.";
    if (n >= 7) return "Muy buena línea, sí señor.";
    if (n >= 3) return "Vas cogiendo el ritmo.";
    return "Los siglos se te mezclan un poco, ¿eh?";
  }

  function final(completo) {
    const rec = record("cronologia", puntos);
    const v = completo ? "Colocaste todas las que se podían. Respeto." : veredicto(puntos);
    const datos = { juego: "Línea del tiempo", cifra: puntos, unidad: puntos === 1 ? "historia" : "historias", frase: v,
      texto: `Coloqué ${puntos} historias en la línea del tiempo de Historia para Gandules. ¿Me superas?`, ruta: "cronologia.html" };
    zona.innerHTML = `<section class="final entra">
      <div class="cifra">${puntos}</div>
      <p class="veredicto">${esc(v)}</p>
      <p class="record">${rec.nuevo ? "¡Nuevo récord en este navegador!" : `Tu récord: ${rec.record}`}</p>
      <div class="botones dos">
        <button type="button" class="btn btn-calima" id="compartir">Retar a alguien</button>
        <button type="button" class="btn btn-borde" id="otra">Otra partida</button>
      </div>
      <button type="button" class="btn btn-borde btn-ancho" id="descargar" style="margin-top:.6rem;min-height:44px;font-size:.85rem">Descargar la tarjeta</button>
      ${repaso(linea.map((r) => ({ r, ok: (jugadas.find((j) => j.r === r) || {}).ok ?? null })))}
      <div class="botones"><a class="btn btn-agua" href="./">Más juegos</a></div>
    </section>`;
    document.getElementById("compartir").onclick = () => compartir(datos);
    document.getElementById("descargar").onclick = () => descargar(datos);
    document.getElementById("otra").onclick = empezar;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function empezar() {
    vidas = VIDAS; puntos = 0; jugadas = []; bloqueado = false;
    bolsa = mezclar(reels);
    linea = [bolsa.shift()];
    actual = sacar();
    pintar();
  }

  cargar().then((rs) => { reels = rs; empezar(); })
    .catch(() => { zona.innerHTML = `<p class="intro">No cargaron las historias. Recarga la página en un momento.</p>`; });
})();
