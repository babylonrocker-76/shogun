"""Genera la mappa realistica del Giappone e la griglia esagonale.

Uso: python3 tools/build_map.py <cartella_tile_terrarium_z8> <cartella_progetto>

Le tile di elevazione (formato Terrarium, zoom 8) vengono da
https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/{x}/{y}.png
(Mapzen / AWS Terrain Tiles: SRTM, GMTED, ETOPO1 e altri dati pubblici).
Produce:
  public/img/map.jpg      immagine della mappa con rilievo e fondali
  server/mapdata.json     esagoni (terra e mare) con quota e coordinate
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter

TILES, OUT = sys.argv[1], sys.argv[2]
Z = 8
X0, X1, Y0, Y1 = 219, 232, 91, 105                 # tile incluse
LON_MIN, LON_MAX, LAT_MIN, LAT_MAX = 128.5, 146.5, 30.3, 45.8
SCALE = 2                                           # px immagine per unità di gioco
R = 26                                              # raggio esagono (unità di gioco)

def lonlat_to_px(lon, lat):
    n = 256 * 2 ** Z
    x = (lon + 180) / 360 * n
    y = (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n
    return x, y

def px_to_lonlat(x, y):
    n = 256 * 2 ** Z
    lon = x / n * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))
    return lon, lat

# --- mosaico delle quote
W, H = (X1 - X0 + 1) * 256, (Y1 - Y0 + 1) * 256
elev = np.zeros((H, W), dtype=np.float32)
for tx in range(X0, X1 + 1):
    for ty in range(Y0, Y1 + 1):
        a = np.asarray(Image.open(os.path.join(TILES, f'8_{tx}_{ty}.png')).convert('RGB'), dtype=np.float32)
        elev[(ty - Y0) * 256:(ty - Y0 + 1) * 256, (tx - X0) * 256:(tx - X0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

gx0, gy0 = lonlat_to_px(LON_MIN, LAT_MAX)
gx1, gy1 = lonlat_to_px(LON_MAX, LAT_MIN)
cx0, cy0 = int(gx0 - X0 * 256), int(gy0 - Y0 * 256)
cx1, cy1 = int(gx1 - X0 * 256), int(gy1 - Y0 * 256)
elev = elev[cy0:cy1, cx0:cx1]
H, W = elev.shape
origin = (X0 * 256 + cx0, Y0 * 256 + cy0)           # pixel globali dell'angolo in alto a sinistra
land = elev > 0.5

# --- colori: tinte ipsometriche e batimetriche
def ramp(v, stops):
    xs = np.array([s[0] for s in stops], dtype=np.float32)
    cols = np.array([s[1] for s in stops], dtype=np.float32)
    out = np.empty(v.shape + (3,), dtype=np.float32)
    for c in range(3):
        out[..., c] = np.interp(v, xs, cols[:, c])
    return out

hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
LAND = [(0, hx('#6f8f56')), (80, hx('#7d9a5c')), (250, hx('#6c8a4c')), (600, hx('#5f7a43')), (1000, hx('#7f7a52')),
        (1500, hx('#8f7c5f')), (2100, hx('#9d9184')), (2700, hx('#d8d4ce')), (3200, hx('#f6f5f2'))]
SEA = [(-9000, hx('#0b2342')), (-5000, hx('#123a63')), (-2500, hx('#1b4d7c')), (-1000, hx('#2a6493')),
       (-200, hx('#3f80ab')), (-50, hx('#62a3c3')), (0, hx('#86c1d3'))]
def blur(a, sigma):
    rad = int(3 * sigma)
    k = np.exp(-np.arange(-rad, rad + 1) ** 2 / (2 * sigma ** 2)); k /= k.sum()
    a = np.apply_along_axis(lambda m: np.convolve(np.pad(m, rad, mode='edge'), k, 'valid'), 0, a)
    return np.apply_along_axis(lambda m: np.convolve(np.pad(m, rad, mode='edge'), k, 'valid'), 1, a)

smooth_elev = blur(elev, 1.2)
col = np.where(land[..., None], ramp(smooth_elev, LAND), ramp(np.minimum(smooth_elev, 0), SEA))

# --- ombreggiatura del rilievo (sole da nord-ovest)
zf = np.where(land, smooth_elev * 1.0, smooth_elev * 0.08)  # fondali appena accennati
gy, gx = np.gradient(zf, 250.0)                               # ~250 m per pixel
slope = np.arctan(np.hypot(gx, gy) * 2.2)
aspect = np.arctan2(-gx, gy)
az, alt = math.radians(315), math.radians(40)
shade = np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
shade = np.clip(shade, 0, 1)
flat = math.sin(alt)
k = np.where(land, 0.95, 0.55)
col = col * (1 + k * (shade - flat))[..., None]

# --- linea di costa e schiuma
mask = Image.fromarray((land * 255).astype(np.uint8))
dil = np.asarray(mask.filter(ImageFilter.MaxFilter(3))) > 0
ero = np.asarray(mask.filter(ImageFilter.MinFilter(3))) > 0
coast = dil & ~ero
glow = np.asarray(Image.fromarray((dil * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), dtype=np.float32) / 255
col = np.where((~land)[..., None], col * (1 - 0.18 * glow[..., None]) + 255 * 0.18 * glow[..., None], col)
col[coast] = col[coast] * 0.45 + np.array(hx('#2b2418')) * 0.55

# --- vignettatura leggera e grana
yy, xx = np.mgrid[0:H, 0:W]
vig = 1 - 0.28 * (((xx / W - 0.5) ** 2 + (yy / H - 0.5) ** 2) * 2) ** 1.4
rng = np.random.default_rng(3)
col = col * vig[..., None] + rng.normal(0, 3, (H, W, 1))
img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8))
os.makedirs(os.path.join(OUT, 'public', 'img'), exist_ok=True)
img.save(os.path.join(OUT, 'public', 'img', 'map.jpg'), quality=86, optimize=True, progressive=True)

# --- griglia esagonale su tutta la mappa
GW, GH = W / SCALE, H / SCALE
w = math.sqrt(3) * R
samples = [(0, 0)] + [(f * R * math.cos(math.radians(60 * k - 30 + o)), f * R * math.sin(math.radians(60 * k - 30 + o)))
                      for f, o in ((0.45, 30), (0.85, 0)) for k in range(6)]

def foreign(lon, lat):
    # terre del continente (Corea, Siberia, Sachalin): fuori dal gioco
    return (lon < 129.6 and lat > 34.75) or (lon < 131.0 and lat > 35.5) or (lat > 42.0 and lon < 139.3) or lat > 45.55

hexes = []
r = 0
while r * 1.5 * R < GH + R:
    q = -math.ceil(r / 2) - 1
    while True:
        x, y = w * (q + r / 2), 1.5 * R * r
        if x > GW + w / 2:
            break
        if x >= -w / 2:
            vals = []
            for dx, dy in samples:
                px, py = int((x + dx) * SCALE), int((y + dy) * SCALE)
                if 0 <= px < W and 0 <= py < H:
                    vals.append(float(elev[py, px]))
            if vals:
                lf = sum(v > 0.5 for v in vals) / len(vals)
                lon, lat = px_to_lonlat(origin[0] + x * SCALE, origin[1] + y * SCALE)
                landv = [v for v in vals if v > 0.5]
                h = {'q': q, 'r': r, 'x': round(x, 1), 'y': round(y, 1), 'lon': round(lon, 3), 'lat': round(lat, 3),
                     'land': lf >= 0.45, 'elev': round(sum(landv) / len(landv)) if landv else round(sum(vals) / len(vals)),
                     'peak': round(max(vals))}
                if h['land'] and foreign(lon, lat):
                    h['foreign'] = True
                hexes.append(h)
        q += 1
    r += 1

json.dump({'R': R, 'width': round(GW), 'height': round(GH), 'image': 'img/map.jpg', 'hexes': hexes},
          open(os.path.join(OUT, 'server', 'mapdata.json'), 'w'), separators=(',', ':'))
print('immagine', img.size, 'esagoni', len(hexes), 'terra', sum(h['land'] and not h.get('foreign') for h in hexes),
      'estera', sum(bool(h.get('foreign')) for h in hexes))
