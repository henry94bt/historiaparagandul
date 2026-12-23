"""
generar_json.py
---------------
Convierte el Excel enriquecido (excel26deenero.xlsx) en un reels.json limpio
que consumira la web. Se ejecuta UNA vez (o cada vez que anyadas reels nuevos).

Filosofia: este script es la unica frontera entre "los datos crudos" y "la web".
La web nunca toca el Excel; solo lee el JSON que sale de aqui.
"""

import ast  # para convertir el texto "['a', 'b']" en una lista de verdad
import json
import re  # para limpiar el texto con expresiones regulares
from pathlib import Path

import pandas as pd

# --- Rutas ---
# Path(__file__).parent = la carpeta donde vive este script (pipeline/)
PIPELINE = Path(__file__).parent
EXCEL = PIPELINE / "excel26deenero.xlsx"
SALIDA = PIPELINE.parent / "site" / "data" / "reels.json"  # ../site/data/reels.json


def parsear_coordenadas(loc):
    """La columna 'Localizacion' viene como '27.966, -15.583'. La partimos en dos floats."""
    lat, lon = map(float, str(loc).split(","))
    if not (27.5 <= lat <= 29.5 and -18.3 <= lon <= -13.3):
        raise ValueError(f"coordenadas fuera de Canarias: {loc}")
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
    t = t.replace("\\n", " ").replace("\n", " ")  # saltos de linea -> espacios
    t = re.sub(r"\s*Hashtags?\s*:?.*$", "", t, flags=re.I)  # corta la cola "Hashtags:[...]"
    t = re.sub(r"\s*:?\s*\[\s*['\"].*$", "", t)  # corta cualquier lista ['..'] que quede
    t = re.sub(r"#\w+", "", t)  # quita los #hashtags sueltos
    t = re.sub(r"\s+", " ", t).strip()  # colapsa espacios multiples
    return t


def fila_a_reel(indice, fila):
    """Un reel listo para la web.

    No se incluyen 'URL del video' ni 'URL de imagen': son enlaces temporales del
    CDN de Instagram y ya no funcionan.
    """
    lat, lon = parsear_coordenadas(fila["Localización"])
    return {
        "id": int(indice),  # 0..120, coincide con imagen_0.webp
        "titulo": str(fila["Titulo"]).strip(),
        "categoria": str(fila["Categoria"]).strip(),
        "descripcion": limpiar_descripcion(fila["Texto limpio"]),
        "lat": lat,
        "lon": lon,
        "url_post": str(fila["URL del Post"]).strip(),  # enlace permanente al reel
        "imagen": f"img/imagen_{indice}.webp",  # la genera optimizar_imagenes.py
        "fecha": str(fila["Fecha"])[:10],  # solo YYYY-MM-DD
        "likes": int(fila["Likes"]),
        "visualizaciones": int(fila["Visualizaciones"]),
        "hashtags": parsear_hashtags(fila["Hashtags"]),
    }


def main():
    df = pd.read_excel(EXCEL)
    reels = [fila_a_reel(indice, fila) for indice, fila in df.iterrows()]
    # ensure_ascii=False conserva tildes y eñes legibles en el JSON
    SALIDA.write_text(json.dumps(reels, ensure_ascii=False, indent=2), encoding="utf-8", newline="\n")
    print(f"Generados {len(reels)} reels en {SALIDA}")
    print(f"Categorias: {df['Categoria'].value_counts().to_dict()}")


if __name__ == "__main__":
    main()
