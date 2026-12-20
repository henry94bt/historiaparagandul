/* Test de historia canaria: 10 preguntas mezcladas, todas sacadas de los vídeos */
(function () {
  "use strict";
  const { cargar, mezclar, azar, separables, enlaceVideo, EPOCAS, EPOCA, esc, record, compartir, descargar, repaso } = window.HPG;
  const TOTAL = 10;
  const LETRAS = "ABCD";
  const ISLAS = ["Gran Canaria", "Tenerife", "Lanzarote", "Fuerteventura", "La Palma", "La Gomera", "El Hierro"];
  const DELATORES = /canaria|tenerife|lanzarote|fuerteventura|palma|gomera|hierro|santa cruz|laguna|vegueta|arrecife|teguise|teror|g[aá]ldar|ag[uü]imes|telde|arucas|firgas|gu[ií]a|ingenio|maspalomas/i;

  let reels = [], preguntas = [], i = 0, aciertos = 0, jugadas = [];
  const zona = document.getElementById("zona");

  // ---------- Generadores de preguntas ----------
  function curada(q, porId) {
    const r = porId.get(q.id);
    return { tipo: "opciones", r, texto: q.p, opciones: mezclar([q.ok, ...q.no]), ok: q.ok, foto: true };
  }

  function anio(r) {
    const usados = new Set([r.anio]);
    const desv = r.anio > 1800 ? [7, 15, 25, 40, 60] : [20, 40, 70, 100, 150];
    while (usados.size < 4) {
      const d = azar(desv) * (Math.random() < .5 ? -1 : 1) + Math.round(Math.random() * 6 - 3);
      const a = r.anio + d;
      if (a > 0 && a <= 2026 && ![...usados].some((u) => Math.abs(u - a) < 4)) usados.add(a);
    }
    const ops = mezclar([...usados].map(String));
    return { tipo: "opciones", r, texto: `¿En qué año pasó esto?`, pista: r.resumen, opciones: ops, ok: String(r.anio), foto: true };
  }

  function antes(a, b) {
    const primero = a.anio < b.anio ? a : b;
    return { tipo: "opciones", r: primero, otros: [a, b], texto: "¿Qué pasó antes?", opciones: mezclar([a.titulo, b.titulo]), ok: primero.titulo };
  }

  function isla(r) {
    const otras = mezclar(ISLAS.filter((x) => x !== r.isla)).slice(0, 3);
    return { tipo: "opciones", r, texto: "¿En qué isla pasó esto?", pista: r.titulo, opciones: mezclar([r.isla, ...otras]), ok: r.isla, foto: true };
  }

  function epoca(r) {
    const e = EPOCA[r.epoca];
    const otras = mezclar(EPOCAS.filter((x) => x.id !== r.epoca)).slice(0, 3).map((x) => x.nombre);
    // Mantener el orden cronológico de las épocas ayuda a pensar
    const ops = EPOCAS.map((x) => x.nombre).filter((n) => n === e.nombre || otras.includes(n));
    return { tipo: "opciones", r, texto: "¿De qué época es esta historia?", pista: r.titulo, opciones: ops, ok: e.nombre, foto: true };
  }

  function ordenar(cuatro) {
    return { tipo: "ordenar", r: cuatro[0], otros: cuatro, texto: "Ordénalas de la más antigua a la más reciente", items: mezclar(cuatro) };
  }

  function montarPartida(lista) {
    const porId = new Map(reels.map((r) => [r.id, r]));
    const usados = new Set();
    const libre = (r) => !usados.has(r.id);
    const usar = (...rs) => rs.forEach((r) => usados.add(r.id));
    const out = [];

    mezclar(lista).filter((q) => porId.has(q.id)).slice(0, 4).forEach((q) => { out.push(curada(q, porId)); usados.add(q.id); });

    mezclar(reels.filter((r) => r.exacto && r.anio > 1000 && libre(r) && !/\d{4}/.test(r.titulo + r.resumen))).slice(0, 2).forEach((r) => { usar(r); out.push(anio(r)); });

    const mez = mezclar(reels.filter(libre));
    for (const a of mez) {
      const b = mez.find((x) => x !== a && separables(a, x) && Math.abs(a.anio - x.anio) < 400);
      if (b) { usar(a, b); out.push(antes(a, b)); break; }
    }

    // Cuatro historias que se puedan ordenar sin trampas
    for (let intento = 0; intento < 200; intento++) {
      const c = mezclar(reels.filter(libre)).slice(0, 4);
      if (c.every((x, k) => c.every((y, m) => k === m || separables(x, y)))) { usar(...c); out.push(ordenar(c)); break; }
    }

    const candIsla = reels.filter((r) => libre(r) && !DELATORES.test(r.titulo + " " + r.resumen));
    const fuera = candIsla.filter((r) => r.isla !== "Gran Canaria");
    const ri = (Math.random() < .6 && fuera.length ? azar(fuera) : azar(candIsla));
    if (ri) { usar(ri); out.push(isla(ri)); }

    const re = azar(reels.filter((r) => libre(r) && !/\d/.test(r.titulo)));
    if (re) { usar(re); out.push(epoca(re)); }

    // Si algún tipo no salió, rellenamos con preguntas escritas a mano
    for (const q of mezclar(lista)) {
      if (out.length >= TOTAL) break;
      if (porId.has(q.id) && !usados.has(q.id)) { out.push(curada(q, porId)); usados.add(q.id); }
    }
    return mezclar(out).slice(0, TOTAL);
  }

  // ---------- Pintar ----------
  function pintar() {
    const q = preguntas[i];
    document.getElementById("n").textContent = i + 1;
    document.getElementById("barra").style.width = `${(i / TOTAL) * 100}%`;
    const foto = q.foto ? `<img class="foto" src="../${esc(q.r.imagen)}" alt="">` : "";
    let cuerpo;
    if (q.tipo === "opciones") {
      cuerpo = `<div class="opciones">${q.opciones.map((o, k) => `
        <button type="button" class="opcion" data-valor="${esc(o)}"><span class="letra">${LETRAS[k]}</span><span>${esc(o)}</span></button>`).join("")}</div>`;
    } else {
      cuerpo = `<ol class="ordenar" id="orden">${q.items.map((r) => filaOrden(r)).join("")}</ol>
        <button type="button" class="btn btn-calima btn-ancho" id="comprobar" style="margin-top:1rem">Comprobar</button>`;
    }
    zona.innerHTML = `<article class="tarjeta entra">${foto}<div class="tarjeta-cuerpo">
      <h2 class="pregunta">${esc(q.texto)}</h2>${q.pista ? `<p class="pista">${esc(q.pista)}</p>` : ""}
      ${cuerpo}<div id="resultado"></div></div></article>`;
    if (q.tipo === "ordenar") actualizarFlechas();
    zona.querySelector(".tarjeta").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  const filaOrden = (r) => `<li data-id="${r.id}"><span class="n"></span><span>${esc(r.titulo)}</span>
    <span class="flechas"><button type="button" data-mover="-1" aria-label="Subir">↑</button><button type="button" data-mover="1" aria-label="Bajar">↓</button></span></li>`;

  function actualizarFlechas() {
    const lis = [...document.querySelectorAll("#orden li")];
    lis.forEach((li, k) => {
      li.querySelector(".n").textContent = k + 1;
      li.querySelector('[data-mover="-1"]').disabled = k === 0;
      li.querySelector('[data-mover="1"]').disabled = k === lis.length - 1;
    });
  }

  function resolver(ok, q, extra = "") {
    if (ok) aciertos++;
    jugadas.push(...(q.otros || [q.r]).map((r) => ({ r, ok })));
    document.getElementById("aciertos").textContent = aciertos;
    const r = q.r;
    const frasesBien = ["¡Eso es!", "¡Toma ya!", "Correcto, cronista.", "¡Bien visto!"];
    const frasesMal = ["Pues no.", "Casi… pero no.", "Ay, no.", "Esa no era."];
    const ultima = i === TOTAL - 1;
    document.getElementById("resultado").innerHTML = `
      <div class="solucion ${ok ? "bien" : "mal"} entra"><b>${azar(ok ? frasesBien : frasesMal)}</b>
        ${extra || `${esc(r.resumen)} <span style="white-space:nowrap">(${esc(r.cuando)})</span>`}
        <br><a href="${enlaceVideo(r.id)}" target="_blank" rel="noopener">Ver el vídeo en el mapa →</a></div>
      <button type="button" class="btn btn-calima btn-ancho" id="siguiente" style="margin-top:1rem">${ultima ? "Ver mi resultado" : "Siguiente"}</button>`;
    document.getElementById("siguiente").focus({ preventScroll: true });
    document.getElementById("resultado").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  zona.addEventListener("click", (e) => {
    const q = preguntas[i];
    const op = e.target.closest(".opcion");
    if (op && !op.disabled) {
      const ok = op.dataset.valor === q.ok;
      zona.querySelectorAll(".opcion").forEach((b) => {
        b.disabled = true;
        if (b.dataset.valor === q.ok) b.classList.add("bien");
        else if (b === op) b.classList.add("mal");
        else b.classList.add("apagada");
      });
      if (!ok) op.classList.add("tiembla");
      let extra = "";
      if (q.otros) extra = q.otros.slice().sort((a, b) => a.anio - b.anio).map((r) => `${esc(r.cuando)}: ${esc(r.titulo)}`).join("<br>");
      resolver(ok, q, extra);
      return;
    }
    const mover = e.target.closest("[data-mover]");
    if (mover && !mover.disabled) {
      const li = mover.closest("li");
      if (mover.dataset.mover === "-1") li.previousElementSibling.before(li); else li.nextElementSibling.after(li);
      actualizarFlechas();
      mover.focus();
      return;
    }
    if (e.target.id === "comprobar") {
      const lis = [...document.querySelectorAll("#orden li")];
      const correcto = q.otros.slice().sort((a, b) => a.anio - b.anio).map((r) => r.id);
      let todo = true;
      lis.forEach((li, k) => {
        const bien = Number(li.dataset.id) === correcto[k];
        todo = todo && bien;
        li.classList.add(bien ? "bien" : "mal");
        li.querySelector(".flechas").remove();
        const r = q.otros.find((x) => x.id === Number(li.dataset.id));
        li.children[1].insertAdjacentHTML("beforeend", `<small>${esc(r.cuando)}</small>`);
      });
      e.target.remove();
      const extra = "Orden correcto:<br>" + correcto.map((id) => q.otros.find((r) => r.id === id)).map((r) => `${esc(r.cuando)}: ${esc(r.titulo)}`).join("<br>");
      resolver(todo, q, extra);
      return;
    }
    if (e.target.id === "siguiente") {
      i++;
      if (i < TOTAL) pintar(); else final();
    }
  });

  // ---------- Final ----------
  function veredicto(n) {
    if (n === 10) return ["Cronista oficial de Canarias, como mínimo.", "Diez de diez. A ti te tendrían que poner una calle."];
    if (n >= 8) return ["Sabes más que el abuelo de la plaza.", "Y eso es mucho decir."];
    if (n >= 6) return ["Aprobado con nota.", "Un par de vídeos más y lo bordas."];
    if (n >= 4) return ["Ni tan mal…", "Pero toca maratón de vídeos este finde."];
    return ["Gandul de manual.", "Tranquilo, que para eso está el mapa."];
  }

  function final() {
    document.getElementById("barra").style.width = "100%";
    const [v, sub] = veredicto(aciertos);
    const rec = record("test", aciertos);
    const datos = { juego: "Test de historia canaria", cifra: aciertos, unidad: "/10", frase: v,
      texto: `Saqué ${aciertos}/10 en el test de historia canaria de Historia para Gandules. ¿Me superas?`, ruta: "test.html" };
    zona.innerHTML = `<section class="final entra">
      <div class="cifra">${aciertos}<small>/10</small></div>
      <p class="veredicto">${esc(v)}</p><p class="subveredicto">${esc(sub)}</p>
      <p class="record">${rec.nuevo ? "¡Nuevo récord en este navegador!" : `Tu récord: ${rec.record}/10`}</p>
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
    document.getElementById("otra").onclick = empezar;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  let banco = [];
  function empezar() {
    i = 0; aciertos = 0; jugadas = [];
    document.getElementById("aciertos").textContent = 0;
    preguntas = montarPartida(banco);
    pintar();
  }

  Promise.all([cargar(), fetch("../data/preguntas.json").then((r) => r.json())])
    .then(([rs, qs]) => { reels = rs; banco = qs; empezar(); })
    .catch(() => { zona.innerHTML = `<p class="intro">No cargaron las preguntas. Recarga la página en un momento.</p>`; });
})();
