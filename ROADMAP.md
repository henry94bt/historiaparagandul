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

- [ ] Migrar el sitio a Astro; portar el mapa como "isla" (el JS modular se reaprovecha)
- [ ] Artículos de historia/geografía canaria + write-ups de proyectos de datos
- [ ] SEO, RSS, metadatos

**Por qué aquí:** Astro está hecho para contenido en Markdown. Antes del blog sería
complejidad sin retorno. El mapa escrito en Fase 0 se reaprovecha tal cual.

---

## FASE 3 — Juegos

- [ ] Geo-adivinanza canaria
- [ ] Canariordle
- [ ] Quiz de historia/geografía
- [ ] Línea del tiempo

**Por qué al final:** se construyen sobre el mismo `reels.json`. Puro valor añadido una
vez que los cimientos (datos + mapa + blog) están sólidos.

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
