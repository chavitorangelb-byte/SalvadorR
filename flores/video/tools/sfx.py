"""Efectos de sonido sintetizados en codigo (biblioteca propia, sin muestras) y su colocacion.
Un cue por cada movimiento visible; los tiempos salen de los eventos de la linea de tiempo (timeline.json).
Salidas: video/audio/stems/sfx_raw.wav y video/timeline/sfx_cues.json
"""
import json
import subprocess
from pathlib import Path
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
EV = json.loads((ROOT / "video/timeline/timeline.json").read_text())["events"]
SR = 48000
N = int(18.5 * SR)
OUT = np.zeros((2, N))
cues = []
tt = lambda d: np.arange(int(d * SR)) / SR
flt = lambda x, kind, f, o=2: signal.sosfilt(signal.butter(o, f, kind, fs=SR, output="sos"), x)
R = lambda seed: np.random.default_rng(seed)
hann = lambda n, p=1.0: np.sin(np.pi * np.arange(n) / n) ** p


def put(name, x, t0, db=0.0, pan=0.0):
    i = int(round(t0 * SR)); a, b = max(0, i), min(N, i + len(x))
    if b <= a:
        return
    seg = x[a - i:b - i] * 10 ** (db / 20)
    if isinstance(pan, list):
        p = np.linspace(pan[0], pan[1], len(x))[a - i:b - i]
    else:
        p = np.full(b - a, pan)
    OUT[0, a:b] += seg * np.cos((p + 1) * np.pi / 4) * 1.4142
    OUT[1, a:b] += seg * np.sin((p + 1) * np.pi / 4) * 1.4142
    cues.append({"t": round(t0, 3), "sfx": name, "dur": round(len(x) / SR, 3), "db": db})


# ---------- biblioteca ----------
def whoosh(d, f0, f1, seed, q=0.7, p=1.4):
    n = R(seed).standard_normal(int(d * SR)); k = np.linspace(0, 1, len(n))
    a = flt(n, "band", [f0 * (1 - q * 0.5), f0 * (1 + q)]); b = flt(n, "band", [f1 * (1 - q * 0.5), min(f1 * (1 + q), 20000)])
    return (a * (1 - k) + b * k) * hann(len(n), p)


def ting(f, d=0.5, seed=0, bright=1.0):
    t = tt(d); g = R(seed); y = np.zeros_like(t)
    for m, a in zip([1, 2.76, 5.4, 8.93], [1, 0.5 * bright, 0.28 * bright, 0.14 * bright]):
        if f * m < 18000:
            y += a * np.sin(2 * np.pi * f * m * t + g.random() * 6) * np.exp(-t * (7 + 5 * m) / (d / 0.5))
    y += flt(g.standard_normal(len(t)), "high", 5000) * np.exp(-t / 0.003) * 0.3
    return y


def thump(f0=120, f1=42, d=0.3, seed=0):
    t = tt(d)
    return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t / 0.035)) / SR) * np.exp(-t / (d * 0.3)) + flt(R(seed).standard_normal(len(t)), "low", 900) * np.exp(-t / 0.006) * 0.5


def tick(seed=0, f=2400):
    t = tt(0.04)
    return flt(R(seed).standard_normal(len(t)), "high", 3500) * np.exp(-t / 0.003) * 0.6 + np.sin(2 * np.pi * f * t) * np.exp(-t / 0.006) * 0.5


def silk(d, seed):
    n = flt(R(seed).standard_normal(int(d * SR)), "band", [3200, 11000]); t = tt(d)[: len(n)]
    return n * hann(len(n), 1.2) * (0.7 + 0.3 * np.sin(2 * np.pi * 9 * t))


def shimmer(seed):
    g = R(seed); y = np.zeros(int(0.9 * SR))
    for i in range(7):
        x = ting(2400 + 3600 * g.random(), 0.5, seed + i, 0.6) * (0.5 + 0.5 * g.random()); j = int(i * 0.045 * SR + g.random() * 0.02 * SR)
        y[j:j + len(x)] += x[: len(y) - j]
    return y


def sub(big):
    t = tt(1.1 if big else 0.8)
    return np.sin(2 * np.pi * np.cumsum(40 + 60 * np.exp(-t / 0.04)) / SR) * np.exp(-t / (0.3 if big else 0.2)) + flt(R(5).standard_normal(len(t)), "band", [60, 700]) * np.exp(-t / 0.06) * 0.6


def snip():
    y = np.zeros(int(0.16 * SR))
    for j, f in ((0.0, 5200), (0.055, 6400)):
        x = flt(R(int(f)).standard_normal(int(0.05 * SR)), "band", [f * 0.6, f * 1.6]) * np.exp(-tt(0.05) / 0.007)
        y[int(j * SR): int(j * SR) + len(x)] += x
    return y + np.pad(ting(3100, 0.14, 3, 1.4) * 0.5, (int(0.06 * SR), 0))[: len(y)]


# ---------- colocacion: tipo de evento -> sonido ----------
for k, e in enumerate(EV):
    t, ty, pan, n = e["t"], e["type"], e.get("pan", 0.0), e.get("n", 0)
    if ty == "sub_hit": put(ty, sub(e.get("big", False)), t, -2 if e.get("big") else -5)
    elif ty == "ribbon_whoosh": put(ty, whoosh(0.5, 900, 5200, 11), t, -6, pan)
    elif ty == "snip": put(ty, snip(), t, -7)
    elif ty == "panel_in": put(ty, whoosh(0.34, 500, 2400, 20 + k, p=1.8), t, -11, pan)
    elif ty == "glass_set": put(ty, ting(1150 + 90 * (k % 5), 0.35, k), t, -15, pan if not isinstance(pan, list) else 0)
    elif ty == "silk": put(ty, silk(e.get("dur", 0.6), 40 + k), t, -19, 0.2 * np.sin(k))
    elif ty == "cinch": put(ty, whoosh(0.36, 2400, 600, 51, p=0.8), t, -13)
    elif ty == "knot": put(ty, thump(180, 90, 0.12, 2), t, -12); put("knot_ting", ting(2100, 0.3, 9), t + 0.01, -17)
    elif ty == "suck": put(ty, whoosh(0.42, 3800, 420, 61, p=0.7), t, -11)
    elif ty == "ring_form": put(ty, ting(880, 0.8, 71 + k, 0.5), t, -15)
    elif ty == "shimmer": put(ty, shimmer(80 + k), t, -17, 0.2)
    elif ty == "text_out": put(ty, whoosh(0.22, 2600, 900, 90 + k, p=1.0), t, -21)
    elif ty == "lift": put(ty, thump(150, 46, 0.5, 4), t, -6); put("lift_air", whoosh(0.6, 700, 6000, 95), t, -13)
    elif ty == "glass_morph": put(ty, whoosh(0.5, 1300, 3600, 100 + k, q=0.3), t, -15); put("glass_morph_ting", ting(660, 0.6, 101, 0.4), t + 0.1, -18)
    elif ty == "click": put(ty, tick(k, 1900), t, -16)
    elif ty == "stamp_whoosh": put(ty, whoosh(0.26, 2600, 500, 110 + n, p=0.6), t, -13, pan)
    elif ty == "stamp": put(ty, thump(170 - 12 * n, 52, 0.3, n), t, -7, pan * 0.5)
    elif ty == "glass_ring": put(ty, ting([1320, 1480, 1760, 1980][n % 4], 0.7, 120 + n), t, -14, pan)
    elif ty == "tick": put(ty, tick(k), t, -20, pan)
    elif ty == "swipe": put(ty, whoosh(e.get("dur", 0.4), 1800, 700, 130 + k, q=0.5, p=0.9), t, -18, pan)
    elif ty == "whip": put(ty, whoosh(0.56, 260, 3400, 140 + k, q=0.9, p=1.2), t - 0.04, -7, pan); put("whip_low", whoosh(0.5, 90, 300, 141 + k, p=1.0), t, -10)
    elif ty == "air": put(ty, whoosh(e.get("dur", 0.8), 600, 1500, 150 + k, q=0.4, p=1.0), t, -24)
    elif ty == "pop": put(ty, thump(320, 150, 0.09, k), t, -14, pan); put("pop_ting", ting(1500 + 220 * n, 0.3, 160 + n), t, -17, pan)
    elif ty == "chip": put(ty, ting(1760 + 330 * n, 0.4, 170 + n), t, -14, pan); put("chip_air", whoosh(0.2, 800, 2600, 171 + n), t - 0.05, -18, pan)
    elif ty == "chip_out": put(ty, whoosh(0.22, 2400, 700, 180 + k), t, -19, pan)
    elif ty == "tap": put(ty, thump(210, 120, 0.07, k) * 0.7 + np.pad(tick(k), (0, int(0.07 * SR) - int(0.04 * SR))), t, -13)
    elif ty == "glass_bloom": put(ty, whoosh(0.5, 500, 4200, 190, q=0.5), t, -11); put("glass_bloom_ting", ting(990, 0.9, 191, 0.7), t + 0.12, -13)
    elif ty == "pulse": put(ty, thump(140, 70, 0.16, k), t, -11); put("pulse_ting", ting(1980, 0.3, 200 + k), t, -18)
    elif ty == "word": put(ty, silk(0.12, 210 + k) if e.get("script") else tick(k, 1500), t, -26 if e.get("script") else -25)
    else: raise SystemExit("evento sin sonido: " + ty)

x = OUT / (np.abs(OUT).max() / 0.85)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", str(ROOT / "video/audio/stems/sfx_raw.wav")],
               input=x.T.astype(np.float32).tobytes(), check=True)
cues.sort(key=lambda c: c["t"])
(ROOT / "video/timeline/sfx_cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=1))
print("cues de SFX:", len(cues), "· tipos:", len({c["sfx"] for c in cues}))
