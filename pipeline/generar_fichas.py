"""Genera lo necesario para compartir el mapa con buena vista previa.

0. site/img/mini/<id>.webp        → miniatura 112x112 para la lista del mapa
1. site/img/og-mapa.png           → imagen 1200x630 del mapa (og:image general)
2. site/img/og/<id>.jpg           → tarjeta 1200x630 de cada vídeo
3. site/v/<id>.html               → página mínima por vídeo con título, descripción
                                    y og:image propios, que redirige a mapa.html?v=<id>

GitHub Pages es estático: WhatsApp y las redes no ejecutan JavaScript, así que la
única forma de que cada vídeo tenga su propia vista previa es una página por vídeo.

Uso (después de enriquecer_epocas.py):  python pipeline/generar_fichas.py
"""

import html
import json
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
SITE = RAIZ / "site"
FUENTES = Path(__file__).resolve().parent / "fuentes"
BASE = "https://henry94bt.github.io/historiaparagandul/site/"

OCEANO, AGUA, CALIMA, ARENA = "#0A3440", "#96D6D6", "#C46E14", "#F6F1E9"
EPOCAS = {
    "antes": ("Antes de la conquista", "#7A2E12"),
    "conquista": ("La conquista", "#C46E14"),
    "antiguo": ("Siglos XVI–XVIII", "#DFA03A"),
    "xix": ("Siglo XIX", "#5BB3B1"),
    "xx": ("Siglo XX", "#1F6F7A"),
    "hoy": ("De 1976 a hoy", "#0A3440"),
}
W, H = 1200, 630


def fuente(peso, tam):
    return ImageFont.truetype(str(FUENTES / f"Poppins-{peso}.ttf"), tam)


def envolver(draw, texto, f, ancho, max_lineas):
    palabras, lineas, actual = texto.split(), [], ""
    for p in palabras:
        prueba = (actual + " " + p).strip()
        if draw.textlength(prueba, font=f) <= ancho:
            actual = prueba
        else:
            lineas.append(actual)
            actual = p
    if actual:
        lineas.append(actual)
    if len(lineas) > max_lineas:
        lineas = lineas[:max_lineas]
        while draw.textlength(lineas[-1] + "…", font=f) > ancho:
            lineas[-1] = lineas[-1].rsplit(" ", 1)[0]
        lineas[-1] += "…"
    return lineas


def logo(alto):
    im = Image.open(SITE / "img" / "logo.png").convert("RGBA")
    return im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS)


def og_mapa(reels):
    im = Image.new("RGB", (W, H), OCEANO)
    d = ImageDraw.Draw(im, "RGBA")
    # Puntos: proyección simple lon/lat sobre la mitad derecha
    lon0, lon1, lat0, lat1 = -18.3, -13.2, 27.55, 29.35
    x0, x1, y0, y1 = 520, 1160, 90, 560

    def xy(lat, lon):
        return (x0 + (lon - lon0) / (lon1 - lon0) * (x1 - x0), y1 - (lat - lat0) / (lat1 - lat0) * (y1 - y0))

    for r in reels:  # halo
        x, y = xy(r["lat"], r["lon"])
        d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=(150, 214, 214, 22))
    for r in sorted(reels, key=lambda r: r["anio"]):
        x, y = xy(r["lat"], r["lon"])
        c = EPOCAS[r["epoca"]][1]
        if c == OCEANO:
            c = AGUA
        d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=c, outline=ARENA, width=2)
    lg = logo(70)
    im.paste(lg, (60, 56), lg)
    f1 = fuente("Bold", 56)
    y = 180
    for l in ["La historia de", "Canarias, en el", "sitio donde pasó"]:
        d.text((60, y), l, font=f1, fill=ARENA)
        y += 66
    d.text((60, y + 18), f"{len(reels)} vídeos · por isla y por época", font=fuente("Regular", 26), fill=AGUA)
    # Franja de épocas
    x = 60
    cuenta = {k: sum(1 for r in reels if r["epoca"] == k) for k in EPOCAS}
    for k, (n, c) in EPOCAS.items():
        w = max(cuenta[k], 6) / sum(max(v, 6) for v in cuenta.values()) * 420
        d.rounded_rectangle([x, 520, x + w - 4, 534], 4, fill=c if c != OCEANO else AGUA)
        x += w
    d.text((60, 548), "De antes de la conquista a hoy", font=fuente("Regular", 18), fill=(150, 214, 214, 200))
    im.save(SITE / "img" / "og-mapa.png", optimize=True)


JUEGOS = {
    "juegos": (
        "JUEGOS",
        ["¿Cuánto sabes de", "la historia de", "Canarias?"],
        "Cuatro juegos con los vídeos de @historiaparagandules",
    ),
    "test": ("//01 · TEST", ["Test de historia", "canaria"], "10 preguntas sacadas de los vídeos"),
    "antes": ("//02 · RACHA", ["¿Qué fue", "antes?"], "Dos historias. ¿Cuál pasó primero?"),
    "cronologia": ("//03 · CRONOLOGÍA", ["Línea del", "tiempo"], "Coloca cada historia en su sitio"),
    "donde": ("//04 · MAPA", ["¿Dónde pasó?"], "Clava la historia en el mapa"),
}


def og_juegos(reels):
    for clave, (etiqueta, lineas, sub) in JUEGOS.items():
        im = Image.new("RGB", (W, H), OCEANO)
        d = ImageDraw.Draw(im, "RGBA")
        # mosaico de miniaturas a la derecha
        fotos = [r for r in reels if r["id"] % 7 == len(clave) % 7][:9] or reels[:9]
        lado, x0, y0 = 176, 640, 46
        for k, r in enumerate(fotos[:9]):
            f = Image.open(SITE / r["imagen"]).convert("RGB")
            l = min(f.size)
            f = f.crop(((f.width - l) // 2, (f.height - l) // 2, (f.width + l) // 2, (f.height + l) // 2)).resize(
                (lado, lado), Image.LANCZOS
            )
            im.paste(f, (x0 + (k % 3) * (lado + 10), y0 + (k // 3) * (lado + 10)))
        d.rectangle([x0 - 10, 0, W, H], fill=(10, 52, 64, 110))
        x = 60
        for k, (n, c) in enumerate(EPOCAS.values()):
            d.rounded_rectangle([x, 56, x + 78, 66], 4, fill=c if c != OCEANO else AGUA)
            x += 86
        d.text((60, 110), etiqueta, font=fuente("SemiBold", 26), fill=AGUA)
        y = 160
        for l in lineas:
            d.text((60, y), l, font=fuente("Bold", 64), fill=ARENA)
            y += 76
        d.text((60, y + 16), sub, font=fuente("Regular", 26), fill=AGUA)
        lg = logo(64)
        im.paste(lg, (60, H - 64 - 50), lg)
        im.save(SITE / "img" / f"og-{clave}.png", optimize=True)


def og_video(r):
    im = Image.new("RGB", (W, H), OCEANO)
    foto = Image.open(SITE / r["imagen"]).convert("RGB")
    ancho = 400
    escala = max(ancho / foto.width, H / foto.height)
    foto = foto.resize((round(foto.width * escala), round(foto.height * escala)), Image.LANCZOS)
    izq = (foto.width - ancho) // 2
    arr = (foto.height - H) // 2
    im.paste(foto.crop((izq, arr, izq + ancho, arr + H)), (0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    nombre, color = EPOCAS[r["epoca"]]
    fx = 460
    sello = f"{r['cuando']} · {nombre}"
    fs = fuente("SemiBold", 24)
    wsello = d.textlength(sello, font=fs)
    d.rounded_rectangle([fx, 60, fx + wsello + 36, 104], 22, fill=color if color != OCEANO else CALIMA)
    d.text((fx + 18, 64), sello, font=fs, fill=OCEANO if r["epoca"] in ("antiguo", "xix") else "#ffffff")
    ft = fuente("Bold", 46)
    y = 130
    for l in envolver(d, limpiar(r["titulo"]), ft, W - fx - 60, 3):
        d.text((fx, y), l, font=ft, fill=ARENA)
        y += 58
    fr = fuente("Regular", 27)
    y += 14
    for l in envolver(d, r.get("resumen", ""), fr, W - fx - 60, 3):
        d.text((fx, y), l, font=fr, fill=AGUA)
        y += 40
    lg = logo(56)
    im.paste(lg, (fx, H - 56 - 44), lg)
    d.text((W - 60, H - 72), r["isla"], font=fuente("SemiBold", 24), fill=ARENA, anchor="rs")
    (SITE / "img" / "og").mkdir(exist_ok=True)
    im.save(SITE / "img" / "og" / f"{r['id']}.jpg", quality=72, optimize=True, progressive=True)


ISLAS = {
    "Gran Canaria": [27.72, 28.20, -15.85, -15.33],
    "Tenerife": [28.00, 28.60, -16.95, -16.10],
    "Lanzarote": [28.80, 29.30, -13.95, -13.30],
    "Fuerteventura": [28.03, 28.80, -14.60, -13.80],
    "La Palma": [28.40, 28.90, -18.05, -17.70],
    "La Gomera": [28.00, 28.25, -17.40, -17.08],
    "El Hierro": [27.62, 27.86, -18.20, -17.85],
}


def isla_de(r):
    for n, (a, b, c, d) in ISLAS.items():
        if a <= r["lat"] <= b and c <= r["lon"] <= d:
            return n
    return "Canarias"


def miniatura(r):
    foto = Image.open(SITE / r["imagen"]).convert("RGB")
    lado = min(foto.width, foto.height)
    arr = (foto.height - lado) // 2
    izq = (foto.width - lado) // 2
    mini = foto.crop((izq, arr, izq + lado, arr + lado)).resize((112, 112), Image.LANCZOS)
    (SITE / "img" / "mini").mkdir(exist_ok=True)
    mini.save(SITE / "img" / "mini" / f"{r['id']}.webp", quality=70, method=6)


EMOJI = re.compile("[\U0001f000-\U0001faff\u2600-\u27bf\ufe0f]")


def limpiar(t):
    return EMOJI.sub("", t).strip().strip('"“” ').strip()


def pagina(r):
    e = lambda s: html.escape(str(s), quote=True)
    titulo = limpiar(r["titulo"])
    destino = f"../mapa.html?v={r['id']}"
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(titulo)} · Historia para Gandules</title>
<meta name="description" content="{e(r.get("resumen", ""))}">
<link rel="canonical" href="{BASE}mapa.html?v={r["id"]}">
<meta property="og:type" content="article">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="Historia para Gandules">
<meta property="og:title" content="{e(titulo)}">
<meta property="og:description" content="{e(r.get("resumen", ""))} · {e(r["cuando"])}, {e(r["isla"])}">
<meta property="og:url" content="{BASE}v/{r["id"]}.html">
<meta property="og:image" content="{BASE}img/og/{r["id"]}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0A3440">
<meta http-equiv="refresh" content="0; url={destino}">
<script>location.replace("{destino}" + location.hash);</script>
</head>
<body style="font-family:system-ui;background:#0A3440;color:#F6F1E9;padding:2rem">
<p><a style="color:#96D6D6" href="{destino}">{e(titulo)}</a> — Historia para Gandules</p>
</body>
</html>
"""


def main():
    reels = json.loads((SITE / "data" / "reels.json").read_text(encoding="utf-8"))
    for r in reels:
        r["isla"] = isla_de(r)
    og_mapa(reels)
    og_juegos(reels)
    (SITE / "v").mkdir(exist_ok=True)
    for r in reels:
        miniatura(r)
        og_video(r)
        (SITE / "v" / f"{r['id']}.html").write_text(pagina(r), encoding="utf-8")
    print(f"✓ og-mapa.png, {len(reels)} tarjetas en img/og/ y {len(reels)} páginas en v/")


if __name__ == "__main__":
    main()
