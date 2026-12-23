"""Añade a site/data/reels.json los campos de cronología del mapa.

Lee pipeline/epocas.csv (id;anio;cuando;resumen), revisado a mano a partir de
las descripciones de cada reel, y escribe en cada reel:
  - anio:    año de referencia para ordenar (negativo = antes de Cristo)
  - cuando:  cómo se muestra la fecha ("1599", "s. XVI", "Antigüedad"…)
  - resumen: una línea para la ficha del mapa
  - epoca:   clave de época calculada a partir de `anio`

Es idempotente: se puede volver a ejecutar después de generar_json.py.
Uso:  python pipeline/enriquecer_epocas.py
"""

import csv
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
JSON = RAIZ / "site" / "data" / "reels.json"
CSV = Path(__file__).resolve().parent / "epocas.csv"

# (clave, año máximo incluido)
EPOCAS = [
    ("antes", 1401),  # Antes de los castellanos (geología y aborígenes incluidos)
    ("conquista", 1496),  # 1402 Rubicón → 1496 fin de la conquista de Tenerife
    ("antiguo", 1799),  # s. XVI–XVIII
    ("xix", 1899),
    ("xx", 1975),
    ("hoy", 9999),  # de la Transición a hoy
]


def epoca_de(anio: int) -> str:
    for clave, tope in EPOCAS:
        if anio <= tope:
            return clave
    return "hoy"


def main():
    reels = json.loads(JSON.read_text(encoding="utf-8"))
    filas = {int(f["id"]): f for f in csv.DictReader(CSV.open(encoding="utf-8"), delimiter=";")}
    faltan = [r["id"] for r in reels if r["id"] not in filas]
    if faltan:
        print(f"⚠ Reels sin fila en epocas.csv (quedan sin época): {faltan}")
    for r in reels:
        f = filas.get(r["id"])
        if not f:
            continue
        r["anio"] = int(f["anio"])
        r["cuando"] = f["cuando"]
        r["resumen"] = f["resumen"]
        r["epoca"] = epoca_de(r["anio"])
    JSON.write_text(json.dumps(reels, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"✓ {len(reels) - len(faltan)} reels enriquecidos en {JSON.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
