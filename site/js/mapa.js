/* ============================================================
   mapa.js — logica del mapa de Historia para Gandules
   Lee site/data/reels.json y pinta los reels geolocalizados.
   Escrito de forma modular para poder reaprovecharlo en Astro.
   ============================================================ */

// Color de cada categoria. Las claves deben COINCIDIR EXACTAMENTE con el
// texto del campo "categoria" del JSON (acentos incluidos).
const COLORES = {
  "Toponimia de Lugares": "#14746f",
  "Acontecimientos Históricos": "#bb3e03",
  "Biografías de Personajes Históricos": "#5f0f40",
  "Arquitectura": "#ca6702",
  "Curiosidades Históricas": "#386641",
};
const COLOR_POR_DEFECTO = "#5b524a"; // por si en el futuro aparece una categoria nueva

// Estado: que categorias estan activas ahora mismo (un Set para añadir/quitar facil)
let categoriasActivas = new Set();
let reels = [];                       // todos los reels cargados del JSON
let grupoCluster;                     // la capa que agrupa los marcadores

// --- 1. Crear el mapa ---
// L.map('mapa') engancha Leaflet al <div id="mapa">.
const mapa = L.map("mapa").setView([28.3, -15.6], 8); // centro y zoom inicial

// --- 2. Poner el "fondo" del mapa (las teselas / tiles) ---
// Usamos CARTO Voyager: un mapa claro y limpio, gratuito, sin clave de API.
L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
  attribution: '&copy; OpenStreetMap &copy; CARTO',
  maxZoom: 19,
}).addTo(mapa);

// --- 3. Crear el grupo de clustering ---
// En vez de añadir cada marcador directo al mapa, los metemos en este grupo,
// que agrupa automaticamente los que estan cerca en un solo circulo con numero.
grupoCluster = L.markerClusterGroup({
  maxClusterRadius: 45,
  iconCreateFunction: function (cluster) {
    // Personalizamos el aspecto del circulo de cluster (en vez del azul por defecto)
    return L.divIcon({
      html: `<div class="cluster-inner">${cluster.getChildCount()}</div>`,
      className: "cluster-reel",
      iconSize: [38, 38],
    });
  },
});
mapa.addLayer(grupoCluster);

// --- Utilidades pequeñas ---

// Evita que un texto con < > & rompa el HTML del popup (buena practica de seguridad)
function escapar(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// Crea el icono (puntito de color) de un marcador segun su categoria
function crearIcono(categoria) {
  const color = COLORES[categoria] || COLOR_POR_DEFECTO;
  return L.divIcon({
    className: "pin-reel",
    html: `<span class="pin" style="background:${color}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],     // el "pico" del icono: su centro
    popupAnchor: [0, -10],  // donde sale el popup respecto al icono
  });
}

// Construye el HTML que se ve dentro del popup de un reel
function crearPopup(reel) {
  const color = COLORES[reel.categoria] || COLOR_POR_DEFECTO;
  // Recortamos la descripcion si es muy larga, para que el popup no sea enorme
  let desc = reel.descripcion || "";
  if (desc.length > 160) desc = desc.slice(0, 160).trim() + "…";

  return `
    <div class="popup-reel">
      <img src="${reel.imagen}" alt="${escapar(reel.titulo)}" loading="lazy">
      <div class="popup-cuerpo">
        <span class="popup-badge" style="background:${color}">${escapar(reel.categoria)}</span>
        <h3>${escapar(reel.titulo)}</h3>
        <p class="popup-desc">${escapar(desc)}</p>
        <div class="popup-stats">
          <span>❤ ${reel.likes.toLocaleString("es-ES")}</span>
          <span>▶ ${reel.visualizaciones.toLocaleString("es-ES")}</span>
        </div>
        <a class="popup-boton" href="${reel.url_post}" target="_blank" rel="noopener">Ver reel en Instagram</a>
      </div>
    </div>`;
}

// --- 4. Pintar los marcadores segun los filtros activos ---
function pintar() {
  grupoCluster.clearLayers(); // borramos lo que hubiera

  const visibles = reels.filter((r) => categoriasActivas.has(r.categoria));
  visibles.forEach((reel) => {
    const marcador = L.marker([reel.lat, reel.lon], { icon: crearIcono(reel.categoria) });
    marcador.bindPopup(crearPopup(reel), { maxWidth: 250 });
    grupoCluster.addLayer(marcador);
  });

  // Encuadrar el mapa para que se vean todos los marcadores visibles
  if (visibles.length > 0) {
    mapa.fitBounds(grupoCluster.getBounds(), { padding: [40, 40], maxZoom: 12 });
  }
}

// --- 5. Construir los "chips" de filtro (que tambien hacen de leyenda) ---
function construirFiltros() {
  // Contamos cuantos reels hay por categoria
  const cuentas = {};
  reels.forEach((r) => (cuentas[r.categoria] = (cuentas[r.categoria] || 0) + 1));

  // Ordenamos de mas a menos frecuente
  const categorias = Object.keys(cuentas).sort((a, b) => cuentas[b] - cuentas[a]);

  const contenedor = document.getElementById("filtros");
  categorias.forEach((cat) => {
    categoriasActivas.add(cat); // todas activas al principio

    const color = COLORES[cat] || COLOR_POR_DEFECTO;
    const chip = document.createElement("button");
    chip.className = "chip";
    chip.innerHTML = `
      <span class="punto" style="background:${color}"></span>
      <span>${cat}</span>
      <span class="cuenta">${cuentas[cat]}</span>`;

    // Al hacer clic: encender/apagar esa categoria y repintar
    chip.addEventListener("click", () => {
      if (categoriasActivas.has(cat)) {
        categoriasActivas.delete(cat);
        chip.classList.add("apagado");
      } else {
        categoriasActivas.add(cat);
        chip.classList.remove("apagado");
      }
      pintar();
    });

    contenedor.appendChild(chip);
  });
}

// --- 6. Arranque: cargar el JSON y poner todo en marcha ---
// fetch() pide el archivo al servidor. OJO: esto NO funciona abriendo el html
// con doble clic (file://); hay que servirlo (ver instrucciones). 
fetch("data/reels.json")
  .then((respuesta) => respuesta.json())
  .then((datos) => {
    reels = datos;
    construirFiltros();
    pintar();
  })
  .catch((error) => {
    console.error("No se pudo cargar reels.json:", error);
    alert("No se pudieron cargar los datos. ¿Estas sirviendo la web con un servidor local?");
  });
