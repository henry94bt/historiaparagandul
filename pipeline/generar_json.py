"""
generar_json.py
---------------
Convierte el Excel enriquecido (excel26deenero.xlsx) en un reels.json limpio
que consumira la web. Se ejecuta UNA vez (o cada vez que anyadas reels nuevos).

Filosofia: este script es la unica frontera entre "los datos crudos" y "la web".
La web nunca toca el Excel; solo lee el JSON que sale de aqui.
"""

import pandas as pd
import json
import ast   # para convertir el texto "['a', 'b']" en una lista de verdad
import re    # para limpiar el texto con expresiones regulares
from pathlib import Path

# --- Rutas ---
# Path(__file__).parent = la carpeta donde vive este script (pipeline/)
PIPELINE = Path(__file__).parent
EXCEL = PIPELINE / "excel26deenero.xlsx"
SALIDA = PIPELINE.parent / "site" / "data" / "reels.json"  # ../site/data/reels.json


def parsear_coordenadas(loc):
    """La columna 'Localizacion' viene como '27.966, -15.583'. La partimos en dos floats."""
    lat, lon = map(float, str(loc).split(","))
    return lat, lon


def parsear_hashtags(valor):
    """
    La columna 'Hashtags' viene como el TEXTO "['tejeda', 'sanmateo']", no como lista.
    ast.literal_eval convierte ese texto en una lista de Python de forma segura.
    """
    try:
        resultado = ast.literal_eval(str(valor))
        return resultado if isinstance(resultado, list) else []
    except (ValueError, SyntaxError):
        return []


def limpiar_descripcion(texto):
    """
    'Texto limpio' ya no tiene emojis, pero AUN arrastra dos cosas:
      1. Saltos de linea escritos como texto literal: \\n\\n
      2. Los hashtags pegados al final (#tejeda #sanmateo...)
    Aqui lo dejamos como un parrafo limpio para el popup del mapa.
    Leccion: que una columna se llame 'Texto limpio' no significa que lo este.
    """
    t = str(texto)
    t = t.replace("\\n", " ").replace("\n", " ")        # saltos de linea -> espacios
    t = re.sub(r"\s*Hashtags?\s*:?.*$", "", t, flags=re.I)  # corta la cola "Hashtags:[...]"
    t = re.sub(r"\s*:?\s*\[\s*['\"].*$", "", t)         # corta cualquier lista ['..'] que quede
    t = re.sub(r"#\w+", "", t)                          # quita los #hashtags sueltos
    t = re.sub(r"\s+", " ", t).strip()                  # colapsa espacios multiples
    return t


# --- Carga ---
df = pd.read_excel(EXCEL)
print(f"Leidas {len(df)} filas del Excel.")

# --- Transformacion ---
# Construimos una lista de diccionarios; cada uno es un reel.
# Fijate en lo que NO incluimos: 'URL del video' y 'URL de imagen' (CDN de
# Instagram, ya muertas). No arrastramos datos basura al sistema nuevo.
reels = []
for indice, fila in df.iterrows():
    lat, lon = parsear_coordenadas(fila["Localización"])
    reels.append({
        "id": int(indice),                                  # 0..120, coincide con imagen_0.webp
        "titulo": str(fila["Titulo"]).strip(),
        "categoria": str(fila["Categoria"]).strip(),
        "descripcion": limpiar_descripcion(fila["Texto limpio"]),
        "lat": lat,
        "lon": lon,
        "url_post": str(fila["URL del Post"]).strip(),      # enlace permanente al reel
        "imagen": f"img/imagen_{indice}.webp",              # ruta relativa (la genera el paso 2)
        "fecha": str(fila["Fecha"])[:10],                   # solo YYYY-MM-DD
        "likes": int(fila["Likes"]),
        "visualizaciones": int(fila["Visualizaciones"]),
        "hashtags": parsear_hashtags(fila["Hashtags"]),
    })

# --- Guardado ---
# ensure_ascii=False -> conserva tildes y ñ legibles en el JSON
# indent=2 -> JSON legible por humanos (en produccion podriamos minificarlo)
with open(SALIDA, "w", encoding="utf-8") as f:
    json.dump(reels, f, ensure_ascii=False, indent=2)

print(f"Generados {len(reels)} reels en {SALIDA}")
print(f"Categorias: {df['Categoria'].value_counts().to_dict()}")
