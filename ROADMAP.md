# 🏝️ HistoriaParaGandules — Hoja de ruta

Plataforma web sobre historia y geografía canaria, construida a partir del
contenido de [@historiaparagandules](https://www.instagram.com/historiaparagandules/)
(Luis Cabrera Rodríguez). Doble objetivo: **producto con vida propia** + **pieza de
portafolio técnico** que demuestre capacidad de construir y lanzar un producto completo.

---

## Principios que gobiernan todo el proyecto

1. **El pipeline es una fábrica, no una tarea.** Los scripts (`generar_json.py`,
   `optimizar_imagenes.py`) procesan *los reels que se les den*. Añadir contenido nuevo
   = volver a ejecutarlos. Nada de trabajo manual repetido.

2. **Datos desacoplados de la web.** La web solo lee `reels.json`. Nunca toca Instagram
   ni el Excel en tiempo de ejecución. Esto elimina de raíz la fragilidad de las URLs
   caducadas del CDN de Instagram.

3. **Lanzar con lo que hay.** El dataset siempre estará "incompleto" porque Luis sigue
   publicando. Esperar a tenerlo todo = no lanzar nunca. Se lanza con los 121 reels
   actuales; el contenido nuevo entra después, por la misma fábrica.

4. **El framework lo mete la necesidad.** HTML/JS puro mientras sea mapa + landing.
   Astro entra cuando entre el blog, no antes.

5. **MVP no significa feo.** La Fase 0 ya sale presentable. Lo "muy pulido" es Fase 1.

---

## Estado del contenido

| | Capturado (ene 2025) | Cuenta real (jun 2026) |
|---|---|---|
| Publicaciones | 121 | ~244 |

Hay **~123 reels nuevos** pendientes de incorporar. Es trabajo de Fase 1, no bloquea
el lanzamiento. El cuello de botella no es descargarlos, sino **geolocalizarlos a mano**
(varias horas en Google Maps).

---

## FASE 0 — MVP publicable  ← objetivo inmediato

> Definición de "lanzado": un mapa interactivo bien presentado, con URL limpia y una
> página que explique qué es el proyecto. Nada más.

- [x] **Pipeline Excel → JSON** (`generar_json.py`) — genera `reels.json`, fuente única de verdad
- [ ] **Optimizar imágenes** (`optimizar_imagenes.py`) — 121 originales → miniaturas WebP (~400px, de 27 MB a ~2-3 MB)
- [ ] **Mapa Leaflet a mano** — clustering, popups con título real + miniatura + enlace al reel, filtro por categoría
- [ ] **Landing** — qué es el proyecto, enlaces al mapa y a Instagram
- [ ] **Deploy en Netlify** — URL limpia (dominio propio o subdominio Netlify)

**Por qué primero:** convierte el proyecto en algo real y compartible. Todo lo demás
itera sobre un producto ya lanzado, no sobre una promesa.

---

## FASE 1 — Contenido completo + mapa pulido

- [ ] **Decidir la vía de datos nuevos** — preferible obtenerlos de Luis (es su cuenta y
      posible socio) antes que scrapear con herramientas de terceros
- [ ] **Incorporar los ~123 reels nuevos** — geolocalizar + re-ejecutar la fábrica → JSON con 244
- [ ] **Estética del mapa** — marcadores personalizados por categoría, popups mejorados,
      filtro por isla, buscador, posible vista de cuadrícula/lista
- [ ] **Conversación con Luis** sobre el rol de la web (oficial vs portafolio personal)

**Por qué después:** ni el contenido completo ni el pulido impiden tener un v1 usable.
Y la fábrica de la Fase 0 hace que añadir los 123 nuevos sea ejecutar un script.

---

## FASE 2 — Blog (migración a Astro)

Aquí el sitio deja de ser "mapa + landing" y pasa a ser una plataforma de contenido.
Es el momento de migrar a **Astro**, porque está hecho para esto.

**Tipos de contenido previstos:**
- Artículos de historia y geografía canaria (la voz del proyecto, alimentados por Luis o
  ampliando lo que ya cuenta en los reels).
- Write-ups técnicos de tus proyectos de datos (cómo se hizo el scraping, el mapa, etc.).
  Esto convierte la web en escaparate doble: producto + portafolio.

**Cómo se construye:**
- Cada artículo = un archivo Markdown en una "colección de contenido" de Astro. Escribes
  en texto plano, Astro genera la página, el índice y los enlaces solo.
- El mapa de la Fase 0 se incrusta como una "isla" interactiva de Astro: el `mapa.js`
  modular se reaprovecha casi tal cual, por eso lo escribimos desacoplado.
- Conexión mapa ↔ blog: un artículo puede enlazar a su punto en el mapa, y un punto del
  mapa puede enlazar a su artículo. Los dos beben del mismo contenido.

**Extras de esta fase:** SEO real (metadatos, Open Graph), RSS, y dominio propio.

**Por qué aquí y no antes:** Astro solo compensa cuando hay contenido en Markdown que
gestionar. Meterlo en la Fase 0 sería complejidad sin retorno.

---

## FASE 3 — Juegos

La capa más divertida y la que más engancha en redes. Todos se construyen sobre el mismo
`reels.json`, así que el coste de datos es bajo — con una excepción importante (ver abajo).

- **Geo-adivinanza canaria** — se muestra una historia (título + descripción, sin decir el
  lugar) y el jugador tiene que pinchar en el mapa dónde cree que pasó. Puntúa según lo
  cerca que acierte. *Datos: ya los tienes (lat/lon + título). Es el juego más fácil de
  hacer y el que mejor aprovecha lo construido.*
- **Quiz de historia/geografía** — preguntas tipo test generadas desde las categorías y los
  textos de los reels. *Datos: ya los tienes.*
- **Canariordle** — un Wordle de palabras canarias (topónimos, guanchismos…). *Datos: hay
  que montar una lista de palabras aparte; no sale del JSON directamente.*
- **Línea del tiempo** — ordenar acontecimientos por fecha. *Ojo: el `reels.json` tiene la
  fecha de PUBLICACIÓN del reel, no la fecha histórica del hecho. Este juego necesita un
  campo nuevo (fecha histórica) que hoy no existe. Es el juego más caro en datos.*

**Por qué al final:** son puro valor añadido. Tienen sentido cuando ya hay cimientos
(datos + mapa + blog) y una audiencia que llega desde Instagram con ganas de jugar.

---

## Decisiones pendientes

- **Vía de adquisición de contenido nuevo** (Luis directo vs scraping) → Fase 1
- **Nombre de dominio** → antes del deploy de Fase 0
- **Rol de Luis** en el proyecto web → conversación de Fase 1

## Decisiones ya cerradas

- **Stack Fase 0–1:** HTML + CSS + JS puro + Leaflet (sin build)
- **Stack Fase 2+:** Astro
- **Repo:** uno solo, con `pipeline/` (el "cómo se hizo") y `site/` (lo que publica Netlify)
- **Fuente de datos:** `reels.json` generado desde `excel26deenero.xlsx`
