"""
scraper_nuevos.py
-----------------
Descarga SOLO los reels nuevos de @historiaparagandules (los que aun no tienes).
A diferencia del scraper viejo:
  1. Usa sesion iniciada (no anonimo, que ya no funciona -> error 401).
  2. Es incremental: salta los reels que ya estan en tu Excel.
  3. Descarga la imagen de cada reel al disco EN EL MOMENTO (las URLs caducan).

Antes de ejecutarlo hay que iniciar sesion UNA vez por terminal (ver instrucciones).
"""

import instaloader
import requests
import pandas as pd
import time
import os
from pathlib import Path

# ---------------- Configuracion ----------------
USUARIO = "TU_CUENTA_SECUNDARIA"             # tu cuenta secundaria (la del login)
PERFIL = "historiaparagandules"     # perfil a scrapear
PAUSA = 8                           # segundos entre reels (subelo si te sale error 429)
MAX_REVISADOS = 400                 # tope de seguridad de posts a recorrer
# User-Agent de un Firefox real, para que la peticion parezca de navegador
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:139.0) Gecko/20100101 Firefox/139.0"

PIPELINE = Path(__file__).parent
EXCEL_EXISTENTE = PIPELINE / "excel26deenero.xlsx"
ORIGEN_IMG = PIPELINE / "imagenes-originales"
SALIDA = PIPELINE / "reels_nuevos.xlsx"
ORIGEN_IMG.mkdir(parents=True, exist_ok=True)

# ---------------- 1. Saber que reels ya tenemos ----------------
# Extraemos el "shortcode" (el codigo del post) de cada URL que ya tienes,
# para no volver a descargar lo mismo.
df_existente = pd.read_excel(EXCEL_EXISTENTE)
def shortcode_de_url(url):
    return str(url).rstrip("/").split("/")[-1]
ya_tengo = set(df_existente["URL del Post"].apply(shortcode_de_url))
indice = len(df_existente)   # los nuevos siguen la numeracion: 121, 122, 123...
print(f"Ya tienes {len(ya_tengo)} reels. Los nuevos se numeraran desde imagen_{indice}.")

# ---------------- 2. Conectar con sesion iniciada ----------------
L = instaloader.Instaloader(download_pictures=False, download_videos=False,
                            download_comments=False, save_metadata=False,
                            user_agent=UA)
# El login guardo la sesion en AppData\Local\Instaloader, pero load_session_from_file
# por defecto busca en otra carpeta. Le pasamos la ruta exacta para que la encuentre.
ruta_sesion = os.path.join(os.environ["LOCALAPPDATA"], "Instaloader", f"session-{USUARIO}")
L.load_session_from_file(USUARIO, filename=ruta_sesion)
perfil = instaloader.Profile.from_username(L.context, PERFIL)

# ---------------- 3. Recorrer y bajar solo lo nuevo ----------------
nuevos = []
revisados = 0
for post in perfil.get_posts():     # del mas reciente al mas antiguo
    revisados += 1
    if revisados > MAX_REVISADOS:
        break
    if not post.is_video:           # solo reels/videos
        continue
    if post.shortcode in ya_tengo:  # ya lo tienes -> saltar
        continue

    # Es un reel NUEVO: descargamos su imagen
    nombre_img = f"imagen_{indice}.jpg"
    try:
        respuesta = requests.get(post.url, timeout=30)   # post.url = imagen de portada
        with open(ORIGEN_IMG / nombre_img, "wb") as f:
            f.write(respuesta.content)
    except Exception as e:
        print(f"  No se pudo bajar la imagen de {post.shortcode}: {e}")
        continue

    nuevos.append({
        "id": indice,
        "Fecha": post.date.strftime("%Y-%m-%d %H:%M:%S"),
        "Texto del reel": post.caption or "",
        "Likes": post.likes or 0,
        "Comentarios": post.comments or 0,
        "Visualizaciones": post.video_view_count or 0,
        "Duración del video (s)": post.video_duration or 0,
        "URL del Post": f"https://www.instagram.com/p/{post.shortcode}/",
        "imagen": nombre_img,
        # Columnas VACIAS que rellenaras tu despues:
        "Localización": "",   # <- geolocalizar a mano (Google Maps)
        "Titulo": "",         # <- titulo limpio
        "Categoria": "",      # <- una de tus 5 categorias
    })
    print(f"  [{len(nuevos)}] NUEVO: {post.date.strftime('%Y-%m-%d')}  imagen_{indice}.jpg")
    indice += 1
    time.sleep(PAUSA)        # pausa para no disparar el limite de Instagram

# ---------------- 4. Guardar ----------------
if nuevos:
    pd.DataFrame(nuevos).to_excel(SALIDA, index=False)
    print(f"\nListo: {len(nuevos)} reels nuevos guardados en {SALIDA.name}")
    print("Siguiente: rellenar a mano las columnas Localización, Titulo y Categoria.")
else:
    print("\nNo se encontraron reels nuevos (o Instagram bloqueo la peticion).")