"""Recorta los originales (capturas de Instagram) a la flor: fuera interfaz, cubetas, calle y bordes.
No recolorea ni rellena. Salida: site/img/*.jpg + logo.png (circulo con alfa) + photos.json."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SRC, OUT = ROOT / "assets", ROOT / "site/img"
# id: (archivo, caja de recorte, nombre visible, grupo)
CROPS = {
    "rosas": ("01_rosas_jardin.jpg", (0, 90, 900, 1180), "Rosas de jardín", "temporada"),
    "crisantemos": ("02_crisantemos_magenta.jpg", (0, 90, 900, 1180), "Crisantemos", "temporada"),
    "girasoles": ("03_girasoles.jpg", (0, 330, 900, 1200), "Girasoles", "temporada"),
    "lilis": ("04_lilis_naranja.jpg", (0, 110, 900, 1180), "Lilis", "temporada"),
    "dalias": ("05_dalias.jpg", (60, 360, 880, 1100), "Dalias", "temporada"),
    "ramo_pastel": ("06_ramo_pastel_eucalipto.jpg", (0, 30, 880, 880), "Ramo pastel con eucalipto", "ramos"),
    "ramo_hortensia": ("07_ramo_hortensia_azul_claro.jpg", (95, 150, 875, 905), "Ramo con hortensia", "ramos"),
    "statice": ("08_flores_rosas_mercado.jpg", (0, 0, 900, 879), "Flores de temporada", "temporada"),
    "tulipanes": ("09_tulipanes.jpg", (0, 70, 900, 1010), "Tulipanes", "temporada"),
    "ramo_lila": ("10_ramo_papel_lila.jpg", (0, 0, 900, 1009), "Ramo en papel lila", "ramos"),
    "ramo_colorido": ("11_ramo_colorido_alstroemerias.jpg", (95, 190, 885, 968), "Ramo colorido", "ramos"),
}
OUT.mkdir(parents=True, exist_ok=True)
meta = {}
for k, (f, box, name, group) in CROPS.items():
    im = Image.open(SRC / f).convert("RGB").crop(box)
    im.save(OUT / f"{k}.jpg", quality=90, subsampling=0)
    meta[k] = {"file": f"{k}.jpg", "w": im.width, "h": im.height, "name": name, "group": group, "src": f}
# logo: el disco claro; se enmascara en circulo (no se redibuja ni recolorea)
lg = Image.open(SRC / "00_logo_las_flores_de_francisca.jpg").convert("RGB")
a = np.asarray(lg).astype(int)
disc = (np.abs(a - np.array([243, 228, 228])).sum(axis=2) < 40)
ys, xs = np.nonzero(disc)
x0, x1, y0, y1 = np.percentile(xs, 0.3), np.percentile(xs, 99.7), np.percentile(ys, 0.3), np.percentile(ys, 99.7)
cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, min(x1 - x0, y1 - y0) / 2
print("disco del logo", round(cx), round(cy), round(r))
meta["_logo_disc"] = {"cx": float(cx), "cy": float(cy), "r": float(r)}
S = 4
m = Image.new("L", (800 * S, 800 * S), 0)
rr = r - 3
ImageDraw.Draw(m).ellipse([(cx - rr) * S, (cy - rr) * S, (cx + rr) * S, (cy + rr) * S], fill=255)
m = m.resize((800, 800), Image.LANCZOS)
out = lg.convert("RGBA"); out.putalpha(m)
b = [int(cx - rr - 2), int(cy - rr - 2), int(cx + rr + 3), int(cy + rr + 3)]
out = out.crop(b); out.save(OUT / "logo.png")
meta["_logo"] = {"file": "logo.png", "w": out.width, "h": out.height}
(OUT / "photos.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))
# hoja de revision
H = 420; ims = [Image.open(OUT / f"{k}.jpg") for k in CROPS] + [Image.alpha_composite(Image.new("RGBA", out.size, (14, 26, 18, 255)), out).convert("RGB")]
ts = [i.resize((int(i.width * H / i.height), H)) for i in ims]
W = sum(t.width for t in ts[:6]) + 60
sheet = Image.new("RGB", (max(W, sum(t.width for t in ts[6:]) + 70), H * 2 + 10), "white"); x = 0
for i, t in enumerate(ts):
    if i == 6: x = 0
    sheet.paste(t, (x, (i // 6) * (H + 10))); x += t.width + 10
(ROOT / "build").mkdir(exist_ok=True); sheet.save(ROOT / "build/recortes.jpg", quality=88)
