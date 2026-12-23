"""
importar_sesion.py
------------------
Plan B para iniciar sesion en Instaloader: en vez del login por terminal
(que Instagram frena), importa las cookies de Firefox donde ya iniciaste sesion
como usuario normal. Guarda la sesion donde el scraper la espera.

Requisitos antes de ejecutar:
  1. Tener Firefox e iniciar sesion en instagram.com con TU_CUENTA_SECUNDARIA (y navegar un poco).
  2. py -m pip install browser_cookie3
"""

import os

import browser_cookie3
import instaloader

USUARIO = "TU_CUENTA_SECUNDARIA"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:139.0) Gecko/20100101 Firefox/139.0"

# 1. Leer las cookies de instagram.com guardadas por Firefox
print("Leyendo cookies de Firefox...")
cookies = browser_cookie3.firefox(domain_name="instagram.com")

# 2. Crear Instaloader e inyectarle esas cookies
L = instaloader.Instaloader(max_connection_attempts=1, user_agent=UA)
L.context._session.cookies.update(cookies)

# 3. Comprobar que la sesion es valida
usuario_detectado = L.test_login()
if not usuario_detectado:
    print("ERROR: no hay sesion valida. ¿Iniciaste sesion en instagram.com en Firefox?")
    raise SystemExit

print(f"Sesion valida: conectado como {usuario_detectado}")

# 4. Guardar la sesion donde el scraper la busca (AppData\Local\Instaloader)
L.context.username = usuario_detectado
ruta = os.path.join(os.environ["LOCALAPPDATA"], "Instaloader", f"session-{USUARIO}")
os.makedirs(os.path.dirname(ruta), exist_ok=True)
L.save_session_to_file(ruta)
print(f"Sesion guardada en {ruta}")
print("Ya puedes ejecutar: py scraper_nuevos.py")
