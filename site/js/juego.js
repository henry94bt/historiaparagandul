/* ============================================================
   juego.js — Geo-adivinanza canaria
   Te muestra un reel sin decir donde es; pinchas en el mapa y
   te puntua segun lo cerca que aciertes. Usa el mismo reels.json.
   ============================================================ */

const RONDAS = 5;   // cuantas preguntas por partida

const COLORES = {
  "Toponimia de Lugares": "#14746f",
  "Acontecimientos Históricos": "#bb3e03",
  "Biografías de Personajes Históricos": "#5f0f40",
  "Arquitectura": "#ca6702",
  "Curiosidades Históricas": "#386641",
};

// --- Estado del juego ---
let reels = [];            // todos los reels
let seleccion = [];        // los RONDAS reels elegidos para esta partida
let ronda = 0;             // ronda actual (0..RONDAS-1)
let puntosTotal = 0;
let reelActual = null;
let estado = "adivinando"; // "adivinando" | "revelado"

// Capas del mapa que cambian cada ronda
let marcadorAdivinanza = null;  // donde pincha el jugador
let marcadorReal = null;        // la respuesta correcta
let linea = null;               // une ambos puntos al revelar

// --- Crear el mapa (sin marcadores) ---
const mapa = L.map("mapa-juego").setView([28.6, -15.6], 7);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
}).addTo(mapa);

// --- Utilidades ---

// Distancia en km entre dos coordenadas (formula de Haversine).
// Es la forma estandar de medir distancias sobre la esfera terrestre.
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // radio de la Tierra en km
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Puntos segun la distancia: 1000 si aciertas justo, bajando exponencialmente.
function calcularPuntos(km) {
  return Math.round(1000 * Math.exp(-km / 40));
}

// Mezcla un array al azar (algoritmo de Fisher-Yates)
function mezclar(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function iconoJuego(texto, color) {
  return L.divIcon({
    className: "pin-juego",
    html: `<span style="background:${color}">${texto}</span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

// --- Logica de las rondas ---

function nuevaRonda() {
  estado = "adivinando";
  reelActual = seleccion[ronda];

  // Limpiar el mapa de la ronda anterior
  [marcadorAdivinanza, marcadorReal, linea].forEach((capa) => capa && mapa.removeLayer(capa));
  marcadorAdivinanza = marcadorReal = linea = null;

  // Volver a la vista general de Canarias
  mapa.setView([28.6, -15.6], 7);

  // Pintar el reto
  const color = COLORES[reelActual.categoria] || "#5b524a";
  document.getElementById("badge").textContent = reelActual.categoria;
  document.getElementById("badge").style.background = color;
  document.getElementById("titulo-reto").textContent = reelActual.titulo;
  let desc = reelActual.descripcion || "";
  if (desc.length > 220) desc = desc.slice(0, 220).trim() + "…";
  document.getElementById("desc-reto").textContent = desc;

  // Actualizar marcador y botones
  document.getElementById("ronda").textContent = ronda + 1;
  document.getElementById("feedback").innerHTML = "";
  const boton = document.getElementById("boton");
  boton.textContent = "Confirmar";
  boton.disabled = true; // hasta que el jugador pinche
}

// Al pinchar en el mapa: colocar/mover la adivinanza
mapa.on("click", (e) => {
  if (estado !== "adivinando") return;
  if (marcadorAdivinanza) {
    marcadorAdivinanza.setLatLng(e.latlng);
  } else {
    marcadorAdivinanza = L.marker(e.latlng, { icon: iconoJuego("?", "#c1440e") }).addTo(mapa);
  }
  document.getElementById("boton").disabled = false;
});

function confirmar() {
  if (!marcadorAdivinanza) return;
  estado = "revelado";

  // Mostrar la respuesta real
  marcadorReal = L.marker([reelActual.lat, reelActual.lon], {
    icon: iconoJuego("✓", "#14746f"),
  }).addTo(mapa);

  // Unir adivinanza y respuesta con una linea
  const g = marcadorAdivinanza.getLatLng();
  linea = L.polyline([[g.lat, g.lng], [reelActual.lat, reelActual.lon]],
                     { color: "#1d1a17", dashArray: "5,6", weight: 2 }).addTo(mapa);
  mapa.fitBounds(linea.getBounds(), { padding: [60, 60] });

  // Calcular distancia y puntos
  const km = haversine(g.lat, g.lng, reelActual.lat, reelActual.lon);
  const pts = calcularPuntos(km);
  puntosTotal += pts;

  const kmTexto = km < 10 ? km.toFixed(1) : Math.round(km);
  document.getElementById("feedback").innerHTML =
    `<span class="km">A ${kmTexto} km</span> · <span class="pts">+${pts} puntos</span>`;
  document.getElementById("puntos").textContent = puntosTotal;

  const boton = document.getElementById("boton");
  boton.textContent = ronda + 1 >= RONDAS ? "Ver resultado" : "Siguiente";
}

function siguiente() {
  ronda++;
  if (ronda >= RONDAS) {
    finPartida();
  } else {
    nuevaRonda();
  }
}

function finPartida() {
  document.getElementById("puntos-final").textContent = puntosTotal;
  const max = RONDAS * 1000;
  const pct = puntosTotal / max;
  let mensaje;
  if (pct > 0.8) mensaje = "¡Eres un guanche de pura cepa! 🌋";
  else if (pct > 0.5) mensaje = "Muy bien, conoces tu tierra.";
  else if (pct > 0.25) mensaje = "No está mal, pero hay islas por descubrir.";
  else mensaje = "¡A repasar la geografía canaria!";
  document.getElementById("mensaje-final").textContent = `${mensaje}  (${puntosTotal} de ${max})`;
  document.getElementById("fin").classList.add("visible");
}

function reiniciar() {
  ronda = 0;
  puntosTotal = 0;
  document.getElementById("puntos").textContent = 0;
  document.getElementById("fin").classList.remove("visible");
  seleccion = mezclar(reels).slice(0, RONDAS);
  nuevaRonda();
}

// El boton hace una cosa u otra segun el estado del juego
document.getElementById("boton").addEventListener("click", () => {
  if (estado === "adivinando") confirmar();
  else siguiente();
});
document.getElementById("reiniciar").addEventListener("click", reiniciar);

// --- Arranque: cargar datos y empezar ---
document.getElementById("total-rondas").textContent = RONDAS;
fetch("data/reels.json")
  .then((r) => r.json())
  .then((datos) => {
    reels = datos.filter((d) => typeof d.lat === "number" && typeof d.lon === "number");
    seleccion = mezclar(reels).slice(0, RONDAS);
    nuevaRonda();
  })
  .catch((err) => {
    console.error("No se pudo cargar reels.json:", err);
    document.getElementById("titulo-reto").textContent = "No se pudieron cargar los datos.";
  });
