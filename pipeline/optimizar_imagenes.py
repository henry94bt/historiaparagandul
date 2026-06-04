"""
optimizar_imagenes.py
---------------------
Coge las imagenes originales (1080x1920, ~27 MB en total) y genera miniaturas
WebP ligeras para la web. Cada imagen_N.jpg -> imagen_N.webp, conservando el
numero para que coincida con el campo "imagen" del reels.json.

Se ejecuta UNA vez (o cuando anyadas imagenes nuevas). Es parte de la "fabrica":
no procesa 121 imagenes, procesa las que haya en la carpeta de origen.
"""

from pathlib import Path
from PIL import Image   # Pillow: la libreria estandar de imagenes en Python

# --- Configuracion (cambia estos numeros si quieres ajustar peso/calidad) ---
ANCHO_MAX = 360    # ancho maximo en pixeles; el alto se ajusta solo (manteniendo proporcion)
CALIDAD = 80       # calidad WebP de 1 a 100; 80 es el punto dulce calidad/peso

# --- Rutas ---
PIPELINE = Path(__file__).parent
ORIGEN = PIPELINE / "imagenes-originales"        # de donde leemos
DESTINO = PIPELINE.parent / "site" / "img"       # donde escribimos (../site/img)
DESTINO.mkdir(parents=True, exist_ok=True)        # crea site/img si no existe

# --- Proceso ---
originales = sorted(ORIGEN.glob("*.jpg"))
print(f"Encontradas {len(originales)} imagenes originales.")

peso_antes = 0
peso_despues = 0

for ruta in originales:
    peso_antes += ruta.stat().st_size           # bytes del original

    img = Image.open(ruta)

    # Calculamos el alto proporcional al nuevo ancho.
    # Ej: 1080x1920 con ANCHO_MAX=400 -> 400x711 (no deforma la imagen).
    proporcion = ANCHO_MAX / img.width
    nuevo_alto = int(img.height * proporcion)
    img = img.resize((ANCHO_MAX, nuevo_alto), Image.LANCZOS)  # LANCZOS = mejor calidad al reducir

    # Guardamos como WebP con el MISMO nombre pero extension .webp
    salida = DESTINO / (ruta.stem + ".webp")     # ruta.stem = "imagen_0" sin extension
    img.save(salida, "WEBP", quality=CALIDAD)

    peso_despues += salida.stat().st_size        # bytes del resultado

# --- Resumen ---
mb_antes = peso_antes / 1_000_000
mb_despues = peso_despues / 1_000_000
print(f"Generadas {len(originales)} miniaturas WebP en {DESTINO}")
print(f"Peso: {mb_antes:.1f} MB  ->  {mb_despues:.1f} MB  "
      f"(reduccion del {100 * (1 - peso_despues / peso_antes):.0f}%)")
