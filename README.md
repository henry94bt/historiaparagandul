# Historia para Gandules

An interactive map of Canary Islands history: 121 short videos by history teacher Luis Cabrera Rodríguez, each pinned to the place it talks about.

**[Open the map](https://henry94bt.github.io/historiaparagandul/)** (in Spanish) · [Documentación en español](README.es.md)

## Problem statement

[@historiaparagandules](https://www.instagram.com/historiaparagandules/) explains local history on Instagram, where posts appear by date and cannot be searched by place or period. This project turns them into something you can explore on a map and a timeline.

## Data sources

- **Instagram posts by @historiaparagandules**, used with the author's permission: text, date, cover image and public counts, from February to December 2024.
- **Manual work:** coordinates, titles, categories, historical year and summary of each video.

## Tech stack

Python, pandas and Pillow for the data; Leaflet, HTML, CSS and JavaScript without a build step for the website; pytest, Ruff and GitHub Actions.

## Architecture

```mermaid
flowchart LR
  X[Excel<br/>121 videos] --> G[generar_json.py]
  C[epocas.csv<br/>reviewed by hand] --> E[enriquecer_epocas.py]
  G --> E --> J[(reels.json)] --> W[Map, timeline and games]
  I[Original images] --> O[optimizar_imagenes.py] --> W
```

The website only reads `reels.json`. It never depends on Instagram, whose image links expire after a few months.

## Data workflow

1. **Collect** posts with Instaloader. This step needs an Instagram session and is not automated.
2. **Locate and classify** each video by hand.
3. **Clean** the text and validate that every coordinate is in the Canary Islands.
4. **Add** the year, period and one-line summary.
5. **Publish** the JSON and compressed WebP images.

## Key features

- Filters by category and historical period, with marker clustering.
- Designed for phones, where the audience comes from.
- Small history games built on the same data.

## Results

- 121 places in five categories, from before the Castilian conquest to today.
- A test rebuilds the published JSON from the spreadsheet on every change, so the two cannot drift apart.

The problems found along the way are in [BITACORA.md](BITACORA.md) (in Spanish).

## Installation and execution

```bash
git clone https://github.com/henry94bt/historiaparagandul.git
cd historiaparagandul
python -m venv .venv
source .venv/bin/activate         # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt

python pipeline/generar_json.py
python pipeline/enriquecer_epocas.py
pytest
python -m http.server --directory site   # open http://localhost:8000
```

## Project structure

```
pipeline/    data preparation scripts, spreadsheet and original images
site/        website
tests/       data and transformation tests
```

`pipeline/legacy` and `pipeline/notebooks` keep the first version, for reference.

## Future improvements

- Add the videos published since December 2024.

## Credits

Content: [Luis Cabrera Rodríguez](https://www.instagram.com/historiaparagandules/), who keeps all rights to the videos, texts and images. Data pipeline and website: Henry.
