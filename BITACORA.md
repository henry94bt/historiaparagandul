# 🛠️ Bitácora técnica — HistoriaParaGandules

Registro de los problemas reales encontrados durante el desarrollo y cómo se
resolvieron. No es una lista de incidencias: es la prueba de que construir y lanzar
un producto de datos consiste, en buena parte, en diagnosticar y perseverar cuando
las cosas no salen a la primera.

---

### 1. Las URLs de Instagram caducan — casi se pierden las imágenes
**Problema:** las URLs de imagen y vídeo guardadas en el scrape original (del CDN de
Instagram) dejaron de funcionar: caducan a los meses (error implícito, devuelven nada).
**Causa:** el CDN firma las URLs con una fecha de expiración (`oe=`).
**Solución:** las 121 imágenes ya estaban descargadas localmente, así que se convirtieron
en la fuente de verdad y se versionaron en el repo. El scraper nuevo descarga la imagen
**en el momento**, no guarda la URL.
**Lección:** nunca dependas en tiempo de ejecución de un recurso externo efímero. Copia y versiona.

### 2. El título del mapa eran emojis sueltos
**Problema:** cada popup del mapa mostraba como título un emoji (🇮🇨, ⛺️…) en vez del título real.
**Causa:** el código tomaba `Texto del reel.split(' ')[0]` — la primera "palabra", que era el emoji inicial.
**Solución:** usar la columna `Titulo`, que ya existía limpia y no se estaba aprovechando.
**Lección:** revisa siempre la salida real; el bug estaba a la vista en el HTML generado.

### 3. "Texto limpio" no estaba limpio
**Problema:** las descripciones arrastraban una cola de basura: `Hashtags:['tejeda', ...]`.
**Causa:** la columna venía con los hashtags pegados al final como texto.
**Solución:** limpieza adicional con expresiones regulares al generar el JSON.
**Lección:** que una columna se llame "limpio" no significa que lo esté. Verifica.

### 4. OneDrive sincronizaba el proyecto sin pedirlo
**Problema:** riesgo de corromper la carpeta `.git` por la sincronización automática.
**Causa:** OneDrive respalda por defecto Escritorio, Documentos e Imágenes.
**Solución:** trabajar en `C:\dev`, fuera de las carpetas que OneDrive toca.
**Lección:** git y la sincronización automática de archivos no se llevan bien.

### 5. `pip` no se reconocía en PowerShell
**Problema:** `pip install ...` daba "no se reconoce como comando".
**Causa:** la carpeta de pip no estaba en el PATH de Windows.
**Solución:** usar el lanzador de Python: `py -m pip install ...`.

### 6. El mapa salía vacío al abrir el HTML
**Problema:** abriendo `mapa.html` con doble clic, el mapa no cargaba.
**Causa:** con `file://` el navegador bloquea por seguridad que el JavaScript cargue
otros archivos (`fetch` del `reels.json`).
**Solución:** servir la web con un servidor local (`py -m http.server` o Live Server).
**Lección:** el desarrollo web necesita un servidor, no abrir archivos sueltos.

### 7. El scraping anónimo de Instagram dejó de funcionar
**Problema:** el scraper original (sin login) devolvía error 401.
**Causa:** Instagram cerró el acceso anónimo y bajó drásticamente los límites de peticiones.
**Solución:** rehacer el scraper con sesión iniciada, lento e incremental, descargando imágenes.

### 8. Instaloader no encontraba la sesión guardada
**Problema:** `FileNotFoundError` al cargar la sesión, aunque el login se había hecho bien.
**Causa:** el login por terminal guarda la sesión en `AppData\Local\Instaloader`, pero
`load_session_from_file` la busca por defecto en una carpeta temporal distinta.
**Solución:** pasarle la ruta exacta del archivo de sesión.

### 9. "Profile does not exist" pese a existir
**Problema:** Instaloader decía que el perfil no existe (tiene 244 posts).
**Causa:** Instagram bloqueaba la consulta a la cuenta; la librería traduce ese bloqueo
como "no existe".
**Solución:** importar la sesión desde el navegador (cookies de Firefox), que Instagram
considera de confianza, en vez de la sesión creada por terminal.
**Lección:** los mensajes de error no siempre dicen la verdad; hay que entender qué pasa por debajo.

### 10. Mapa v2: época, ruta, enlaces por vídeo y hoja deslizante en móvil
**Problema:** en móvil la cabecera y los filtros se comían un tercio de la pantalla, el
logo blanco no se veía sobre fondo crema, el popup tapaba el mapa y el botón tenía texto
azul sobre naranja. No había forma de compartir un vídeo concreto ni de ver la historia por épocas.
**Solución:**
- `pipeline/epocas.csv` (revisado a mano) + `pipeline/enriquecer_epocas.py` añaden a
  `reels.json` `anio`, `cuando`, `resumen` y `epoca`. Hay que volver a ejecutarlo después
  de `generar_json.py`.
- `pipeline/generar_fichas.py` crea miniaturas (`img/mini/`), la imagen de vista previa
  (`img/og-mapa.png`), una tarjeta por vídeo (`img/og/`) y una página mínima por vídeo
  (`v/<id>.html`) con su propio og:image que redirige a `mapa.html?v=<id>`.
- Mapa reescrito sin frameworks: panel lateral en escritorio, hoja deslizante en móvil,
  línea temporal, ruta cronológica, «cerca de mí» y ficha con el vídeo incrustado.
**Lección:** GitHub Pages es estático y WhatsApp no ejecuta JavaScript: si cada vídeo
necesita su propia vista previa, necesita su propia página.

### 11. Juegos con los vídeos
Sección `site/juegos/` con cuatro juegos estáticos (sin cuentas ni cookies; récords en
localStorage): test de 10 preguntas, «¿Qué fue antes?», línea del tiempo y «¿Dónde pasó?»
(sustituye a `juego.html`, que ahora redirige). Las preguntas escritas a mano están en
`site/data/preguntas.json`, cada una con el `id` del vídeo del que sale; el resto se genera
con `anio`, `cuando`, `epoca` e isla. Las fechas aproximadas («s. XVI») solo se comparan con
otras si hay al menos 60 años de diferencia, para no pedir imposibles.
