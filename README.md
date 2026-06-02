# 🏝️ HistoriaParaGandules

Plataforma web interactiva sobre la historia y geografía de Canarias. Toma el contenido
divulgativo de la cuenta de Instagram [@historiaparagandules](https://www.instagram.com/historiaparagandules/)
—creada por el profesor de Historia **Luis Cabrera Rodríguez**— y lo lleva a un mapa
navegable: cada reel queda anclado al lugar canario del que habla.

> **Estado:** en construcción · Fase 0 (MVP). Ver [`ROADMAP.md`](ROADMAP.md).

## Qué hace

- 🗺️ **Mapa interactivo** — 121 puntos geolocalizados de historia, toponimia, biografías,
  arquitectura y curiosidades, cada uno enlazado a su reel original.
- 🔍 **Filtros por categoría** y agrupación de marcadores (clustering).
- 📱 **Optimizado para móvil**, que es donde llega la audiencia desde Instagram.

## Cómo está construido

Este repo separa deliberadamente **cómo se hicieron los datos** de **lo que se publica**:

```
historiaparagandules/
├─ site/            # lo que sirve Netlify (la web)
│  ├─ index.html    #   landing
│  ├─ mapa.html     #   mapa Leaflet
│  ├─ css/ js/      #   estilos y lógica
│  ├─ data/         #   reels.json — fuente única de verdad de la web
│  └─ img/          #   miniaturas WebP optimizadas
└─ pipeline/        # cómo se obtuvieron y prepararon los datos
   ├─ generar_json.py        # Excel enriquecido → reels.json
   ├─ optimizar_imagenes.py  # originales → WebP para web
   ├─ notebooks/             # scraping, EDA, enriquecido con LLM
   └─ legacy/                # versión anterior (archivo histórico)
```

**Decisión de arquitectura clave:** la web nunca habla con Instagram ni con Excel en
tiempo de ejecución; solo lee `reels.json`. El pipeline de datos se ejecuta aparte y
genera ese JSON. Esto desacopla datos de presentación y elimina la fragilidad de las
URLs caducables de Instagram.

## Stack

| Capa | Tecnología | Por qué |
|------|-----------|---------|
| Datos | Python · pandas · Instaloader | Scraping + transformación del contenido |
| Imágenes | Pillow · WebP | De 27 MB a ~2-3 MB para carga rápida |
| Mapa | Leaflet + markercluster | Control total sobre diseño e interacción |
| Web | HTML · CSS · JS | Sin build; migrará a Astro al añadir el blog |
| Deploy | Netlify | URL limpia, despliegue continuo |

## Créditos

Contenido divulgativo original de [@historiaparagandules](https://www.instagram.com/historiaparagandules/)
(Luis Cabrera Rodríguez). Desarrollo de la plataforma web y del pipeline de datos: Henry.
