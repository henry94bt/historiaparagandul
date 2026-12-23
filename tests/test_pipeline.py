import json
import sys
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "pipeline"))

import enriquecer_epocas  # noqa: E402
import generar_json  # noqa: E402


@pytest.fixture(scope="module")
def reels():
    return json.loads((RAIZ / "site" / "data" / "reels.json").read_text(encoding="utf-8"))


def test_coordenadas():
    assert generar_json.parsear_coordenadas("27.966, -15.583") == (27.966, -15.583)


@pytest.mark.parametrize("mal", ["-15.583, 27.966", "0, 0", "40.4, -3.7"])
def test_coordenadas_fuera_de_canarias(mal):
    with pytest.raises(ValueError, match="fuera de Canarias"):
        generar_json.parsear_coordenadas(mal)


@pytest.mark.parametrize(
    ("entrada", "salida"),
    [("['tejeda', 'sanmateo']", ["tejeda", "sanmateo"]), ("nan", []), ("'suelto'", []), ("['sin cerrar", [])],
)
def test_hashtags(entrada, salida):
    assert generar_json.parsear_hashtags(entrada) == salida


@pytest.mark.parametrize(
    "sucio",
    [
        "El Roque Nublo\\n\\nes un símbolo. #tejeda #cumbre",
        "El Roque Nublo es  un símbolo. Hashtags:['tejeda', 'cumbre']",
        "El Roque Nublo es un símbolo. ['tejeda']",
    ],
)
def test_descripcion_limpia(sucio):
    assert generar_json.limpiar_descripcion(sucio) == "El Roque Nublo es un símbolo."


@pytest.mark.parametrize(
    ("anio", "epoca"), [(-500, "antes"), (1401, "antes"), (1402, "conquista"), (1496, "conquista"), (1497, "antiguo"),
                        (1799, "antiguo"), (1800, "xix"), (1975, "xx"), (1976, "hoy")]
)  # fmt: skip
def test_limites_de_epoca(anio, epoca):
    assert enriquecer_epocas.epoca_de(anio) == epoca


def test_el_json_publicado_sale_del_excel(reels):
    """Si alguien edita el JSON a mano, o el Excel sin regenerar, falla aquí."""
    df = generar_json.pd.read_excel(generar_json.EXCEL)
    generados = [generar_json.fila_a_reel(i, fila) for i, fila in df.iterrows()]
    publicados = [{k: r[k] for k in generados[0]} for r in reels]
    assert publicados == generados


def test_cada_reel_tiene_imagen_epoca_y_enlace(reels):
    for r in reels:
        assert (RAIZ / "site" / r["imagen"]).is_file(), r["id"]
        assert r["epoca"] == enriquecer_epocas.epoca_de(r["anio"]), r["id"]
        assert r["url_post"].startswith("https://www.instagram.com/"), r["id"]
    assert len({r["url_post"] for r in reels}) == len(reels)
