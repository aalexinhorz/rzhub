"""
cabezones-caras.py — rzhub.es
Saca de la foto de cada jugador los rasgos para dibujar su cara de dibujo
animado en Cabezones RZ (silueta de cabeza y pelo, colores, tipo de
barba, bigote, sonrisa y posición de ojos/nariz/boca) y los guarda en la
tabla cabezones_caras de Supabase. El juego los pinta con
src/lib/cabezones/cara.js; si un jugador no tiene rasgos, sale su foto.

Procesa el Real Zaragoza (tabla players) y los rivales (rivales_plantilla).
Solo los que no tengan rasgos o cuya foto haya cambiado, salvo --todos.
Nunca toca la columna `correcciones` (arreglos a mano, p. ej.
{"barba": "nada"}), que el juego aplica encima de los rasgos.

Preparación (una vez):
  python3 -m venv .venv-caras
  .venv-caras/bin/pip install opencv-python-headless numpy

Uso:
  .venv-caras/bin/python scripts/cabezones-caras.py
  .venv-caras/bin/python scripts/cabezones-caras.py --todos
  .venv-caras/bin/python scripts/cabezones-caras.py --solo z41 r1234
"""

import argparse
import datetime
import json
import os
import sys
import urllib.request

import cv2
import numpy as np


def _cargar_env_local():
    ruta = os.path.join(os.path.dirname(__file__), "..", ".env.local")
    if not os.path.exists(ruta):
        return
    with open(ruta, encoding="utf-8") as f:
        for linea in f:
            linea = linea.strip()
            if not linea or linea.startswith("#") or "=" not in linea:
                continue
            clave, _, valor = linea.partition("=")
            os.environ.setdefault(clave.strip(), valor.strip())


_cargar_env_local()

SUPABASE_URL = os.environ.get("VITE_SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
MODELO_URL = "https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"
MODELO = os.path.join(os.path.dirname(__file__), ".cache", "yunet.onnx")
N = 256

OK = "\033[92m✓\033[0m"
ERR = "\033[91m✗\033[0m"
INFO = "\033[94m→\033[0m"


# ── Supabase y descargas ──────────────────────────────────────
def supabase(ruta, metodo="GET", cuerpo=None, prefer=None):
    cabeceras = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}", "Content-Type": "application/json"}
    if prefer:
        cabeceras["Prefer"] = prefer
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    req = urllib.request.Request(f"{SUPABASE_URL}/rest/v1/{ruta}", data=datos, headers=cabeceras, method=metodo)
    with urllib.request.urlopen(req, timeout=30) as r:
        texto = r.read().decode()
        return json.loads(texto) if texto else None


def descargar(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (RZ Hub cabezones)"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read()


def asegurar_modelo():
    if os.path.exists(MODELO):
        return
    os.makedirs(os.path.dirname(MODELO), exist_ok=True)
    print(f"  {INFO} Descargando el detector de caras (YuNet, OpenCV Zoo)…")
    with open(MODELO, "wb") as f:
        f.write(descargar(MODELO_URL))


# ── Análisis de la foto ───────────────────────────────────────
_det = None


def detector():
    global _det
    if _det is None:
        _det = cv2.FaceDetectorYN.create(MODELO, "", (N, N), 0.6, 0.3, 5000)
    return _det


def decodificar(bytes_img):
    im = cv2.imdecode(np.frombuffer(bytes_img, np.uint8), cv2.IMREAD_UNCHANGED)
    if im is None:
        return None, None
    if im.ndim == 2:
        im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGRA)
    if im.shape[2] == 3:
        # Sin transparencia (JPG de Transfermarkt): el fondo es el color
        # liso que se extiende desde las esquinas de arriba.
        lab = cv2.cvtColor(cv2.GaussianBlur(im, (5, 5), 0), cv2.COLOR_BGR2LAB)
        h, w = im.shape[:2]
        fondo = np.zeros((h + 2, w + 2), np.uint8)
        for semilla in ((0, 0), (w - 1, 0), (0, h // 2), (w - 1, h // 2)):
            if not fondo[semilla[1] + 1, semilla[0] + 1]:
                cv2.floodFill(lab, fondo, semilla, 0, (14, 6, 6), (14, 6, 6), 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8))
        alfa = np.where(fondo[1:-1, 1:-1] > 0, 0, 255).astype(np.uint8)
        im = np.dstack([im, alfa])
    h, w = im.shape[:2]
    lado = min(h, w)
    x0 = (w - lado) // 2
    im = cv2.resize(im[:lado, x0:x0 + lado], (N, N), interpolation=cv2.INTER_AREA)
    a = im[:, :, 3:4].astype(np.float32) / 255
    rgb = (im[:, :, :3].astype(np.float32) * a + 235 * (1 - a)).astype(np.uint8)
    return rgb, (im[:, :, 3] > 128).astype(np.uint8)


def hexa(bgr):
    b, g, r = [int(v) for v in bgr]
    return f"#{r:02x}{g:02x}{b:02x}"


def contornos(mascara, minimo, eps):
    cs, _ = cv2.findContours(mascara, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in sorted(cs, key=cv2.contourArea, reverse=True):
        if cv2.contourArea(c) < minimo:
            continue
        c = cv2.approxPolyDP(c, eps, True)
        if len(c) >= 3:
            out.append(c.reshape(-1, 2))
    return out


def rasgos(img, mask):
    """Rasgos normalizados: origen entre los ojos, unidad = distancia entre ojos."""
    _, caras = detector().detect(img)
    if caras is None:
        return None
    c = caras[0]
    ojoD = c[4:6]; ojoI = c[6:8]; nariz = c[8:10]; bocaD = c[10:12]; bocaI = c[12:14]
    u = float(np.linalg.norm(ojoI - ojoD))
    if u < 12:
        return None
    centro = (ojoD + ojoI) / 2
    boca = (bocaD + bocaI) / 2
    suave = cv2.bilateralFilter(img, 9, 50, 9)
    LAB = cv2.cvtColor(suave, cv2.COLOR_BGR2LAB).astype(np.float32)

    def med(cx, cy, r):
        z = suave[max(0, int(cy - r)):int(cy + r), max(0, int(cx - r)):int(cx + r)].reshape(-1, 3)
        return np.median(z, axis=0) if len(z) else np.array([128.0, 128.0, 128.0])

    piel_bgr = np.median([med(ojoD[0], ojoD[1] + .62 * u, .14 * u), med(ojoI[0], ojoI[1] + .62 * u, .14 * u),
                          med(centro[0], centro[1] - .5 * u, .1 * u)], axis=0)
    piel = cv2.cvtColor(np.uint8([[piel_bgr]]), cv2.COLOR_BGR2LAB)[0, 0].astype(np.float32)
    dist = np.linalg.norm((LAB - piel) * np.array([0.5, 1.3, 1.3]), axis=-1)

    # Cabeza: silueta, con la mandíbula cerrada en elipse (fuera cuello).
    cabeza = mask.copy()
    cabeza[int(min(N - 1, boca[1] + .95 * u)):] = 0
    mandibula = np.zeros_like(cabeza)
    cv2.ellipse(mandibula, (int(centro[0]), int(boca[1] - .1 * u)), (int(1.08 * u), int(.82 * u)), 0, 0, 180, 1, -1)
    corte = int(boca[1] - .1 * u)
    cabeza[corte:] &= mandibula[corte:]
    cabeza = cv2.morphologyEx(cabeza, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))

    # Piel por relleno desde frente, mejillas y nariz (comparando con el
    # color de la semilla); lo que queda fuera dentro de la cabeza es pelo.
    lab8 = cv2.cvtColor(suave, cv2.COLOR_BGR2LAB)
    relleno = np.zeros((N + 2, N + 2), np.uint8)
    semillas = [(centro[0], centro[1] - .5 * u), (ojoD[0], ojoD[1] + .6 * u), (ojoI[0], ojoI[1] + .6 * u),
                (nariz[0], nariz[1] - .15 * u), (centro[0] - .55 * u, centro[1] - .45 * u), (centro[0] + .55 * u, centro[1] - .45 * u)]
    tol = (24, 9, 10)
    for sx, sy in semillas:
        sx, sy = int(sx), int(sy)
        if 0 <= sx < N and 0 <= sy < N and dist[sy, sx] < 22 and not relleno[sy + 1, sx + 1]:
            cv2.floodFill(lab8.copy(), relleno, (sx, sy), 0, tol, tol, 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8))
    piel_zona = cv2.morphologyEx((relleno[1:-1, 1:-1] > 0).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)) > 0

    pelo = ((cabeza > 0) & ~piel_zona).astype(np.uint8)
    pelo[int(centro[1] - .05 * u):] = 0
    xs = np.arange(N)
    sobre_cara = (xs > c[0] + .08 * u) & (xs < c[0] + c[2] - .08 * u)
    pelo[int(centro[1] - .28 * u):, sobre_cara] = 0
    cv2.ellipse(pelo, (int(centro[0]), int(centro[1])), (int(.95 * u), int(.4 * u)), 0, 0, 360, 0, -1)
    pelo = cv2.morphologyEx(pelo, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    pelo = cv2.morphologyEx(pelo, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    # El pelo toca el borde de la cabeza y empieza arriba (una sombra en
    # el lateral de la cara no es pelo).
    n_comp, etiquetas, stats, _ = cv2.connectedComponentsWithStats(pelo)
    borde = cv2.dilate(cabeza, np.ones((3, 3), np.uint8)) - cv2.erode(cabeza, np.ones((9, 9), np.uint8))
    for i in range(1, n_comp):
        if not (borde[etiquetas == i] > 0).any() or stats[i, cv2.CC_STAT_AREA] < 40 or stats[i, cv2.CC_STAT_TOP] > centro[1] - .6 * u:
            pelo[etiquetas == i] = 0
    pelo_px = suave[pelo > 0]
    pelo_bgr = np.median(pelo_px, axis=0) if len(pelo_px) > 30 else piel_bgr

    # Barba: oscuridad frente a la mejilla del mismo lado (la luz viene de
    # un lado; en la mandíbula cuenta el lado más claro) y textura (una
    # sombra es lisa, la barba tiene pelo).
    L = LAB[:, :, 0]

    def zona(cx, cy, r):
        z = L[max(0, int(cy - r)):int(cy + r), max(0, int(cx - r)):int(cx + r)]
        return float(np.median(z)) if z.size else 255

    def osc(cx, cy, r):
        o = ojoD if abs(cx - ojoD[0]) < abs(cx - ojoI[0]) else ojoI
        return zona(o[0], o[1] + .62 * u, .12 * u) - zona(cx, cy, r)

    gris = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    det = np.abs(gris - cv2.GaussianBlur(gris, (0, 0), 1.6))

    def textura(cx, cy, r):
        z = det[max(0, int(cy - r)):int(cy + r), max(0, int(cx - r)):int(cx + r)]
        return float(z.mean()) if z.size else 0

    t_ref = (textura(ojoD[0], ojoD[1] + .62 * u, .12 * u) + textura(ojoI[0], ojoI[1] + .62 * u, .12 * u)) / 2 + 0.5
    t_barbilla = textura(boca[0], boca[1] + .42 * u, .12 * u) / t_ref
    t_mand = min(textura(bocaD[0] - .35 * u, bocaD[1] + .2 * u, .1 * u), textura(bocaI[0] + .35 * u, bocaI[1] + .2 * u, .1 * u)) / t_ref
    t_bigote = textura(nariz[0], (nariz[1] + boca[1]) / 2 + .03 * u, .07 * u) / t_ref
    barbilla = osc(boca[0], boca[1] + .45 * u, .09 * u)
    mand_clara = min(osc(bocaD[0] - .38 * u, bocaD[1] + .18 * u, .08 * u), osc(bocaI[0] + .38 * u, bocaI[1] + .18 * u, .08 * u))
    bigote = min(osc(nariz[0] - .18 * u, (nariz[1] + boca[1]) / 2 + .04 * u, .05 * u), osc(nariz[0] + .18 * u, (nariz[1] + boca[1]) / 2 + .04 * u, .05 * u))
    if mand_clara > 25 and (t_mand > 1.6 or barbilla > 50):
        barba = "completa"
    elif t_barbilla > 1.85 and (barbilla > 10 or t_barbilla > 2.3):
        barba = "perilla"
    elif mand_clara > 30:
        barba = "sombra"
    else:
        barba = "nada"
    tiene_bigote = barba == "completa" or bigote > 35 or t_bigote > 3.8
    barba_bgr = med(boca[0], boca[1] + .45 * u, .09 * u)
    lum = lambda col: 0.114 * col[0] + 0.587 * col[1] + 0.299 * col[2]
    if barba == "sombra" or lum(barba_bgr) > lum(pelo_bgr) + 25 or np.linalg.norm(barba_bgr.astype(float) - piel_bgr) < 30:
        barba_bgr = pelo_bgr

    # Dientes a la vista.
    bx0, bx1 = int(bocaD[0] + .1 * u), int(bocaI[0] - .1 * u)
    zona_boca = img[max(0, int(boca[1] - .1 * u)):int(boca[1] + .12 * u), bx0:bx1]
    hsv = cv2.cvtColor(zona_boca, cv2.COLOR_BGR2HSV) if zona_boca.size else None
    dientes = float(((hsv[:, :, 2] > 175) & (hsv[:, :, 1] < 70)).mean()) if hsv is not None else 0

    def norm(pts):
        return [[round(float((x - centro[0]) / u), 3), round(float((y - centro[1]) / u), 3)] for x, y in pts]

    silueta = contornos(cabeza, 400, .03 * u)
    if not silueta:
        return None
    return {
        "piel": hexa(piel_bgr), "pelo": hexa(pelo_bgr), "barbaColor": hexa(barba_bgr),
        "cabeza": [norm(silueta[0])],
        "peloFormas": [norm(p) for p in contornos(pelo, 60, .03 * u)[:4]],
        "barba": barba, "bigote": bool(tiene_bigote),
        "ojos": norm([ojoD, ojoI]), "nariz": norm([nariz])[0], "boca": norm([bocaD, bocaI]),
        "dientes": dientes > 0.15,
    }


# ── Programa ──────────────────────────────────────────────────
def jugadores():
    zaragoza = supabase("players?select=id,photo&is_zaragoza=eq.true&photo=not.is.null")
    rivales = supabase("rivales_plantilla?select=id,foto_url&foto_url=not.is.null")
    lista = [(f"z{p['id']}", p["photo"]) for p in zaragoza if "fallback" not in p["photo"]]
    lista += [(f"r{p['id']}", p["foto_url"]) for p in rivales]
    return lista


def main():
    ap = argparse.ArgumentParser(description="Rasgos de dibujo para Cabezones RZ")
    ap.add_argument("--todos", action="store_true", help="reprocesar aunque la foto no haya cambiado")
    ap.add_argument("--solo", nargs="+", help="solo estos ids (z<players.id> o r<rivales_plantilla.id>)")
    args = ap.parse_args()
    if not SUPABASE_URL or not SUPABASE_KEY:
        sys.exit(f"  {ERR} Faltan VITE_SUPABASE_URL / SUPABASE_SERVICE_KEY en .env.local")

    asegurar_modelo()
    # Se reintentan los que fallaron (foto caída o sin cara detectada).
    hechos = {f["id"]: f["foto"] for f in supabase("cabezones_caras?select=id,foto&rasgos=not.is.null")}
    pendientes = [(i, foto) for i, foto in jugadores()
                  if (args.solo and i in args.solo) or (not args.solo and (args.todos or hechos.get(i) != foto))]
    print(f"  {INFO} {len(pendientes)} fotos por procesar")

    lote, fallos = [], 0
    for n, (ident, foto) in enumerate(pendientes, 1):
        try:
            img, mask = decodificar(descargar(foto))
            r = rasgos(img, mask) if img is not None else None
        except Exception as e:  # foto caída, formato raro…
            r = None
            print(f"  {ERR} {ident}: {e}")
        if r is None:
            fallos += 1
        # Sin rasgos se guarda igual (rasgos null): el juego usa la foto.
        lote.append({"id": ident, "foto": foto, "rasgos": r, "actualizado_at": datetime.datetime.now(datetime.timezone.utc).isoformat()})
        if len(lote) == 25 or n == len(pendientes):
            supabase("cabezones_caras?on_conflict=id", "POST", lote, "resolution=merge-duplicates,return=minimal")
            print(f"  {OK} {n}/{len(pendientes)}")
            lote = []
    print(f"  {OK} Hecho. Sin cara detectada: {fallos}")


if __name__ == "__main__":
    main()
