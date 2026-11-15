"""Musica original en codigo: 120 BPM, Re mayor, compas de 2.0 s. Sin muestras: todo es sintesis.

  0.0   golpe grave; guitarra en arpegio + bajo en pizzicato
  2.0   + celesta; subida hacia 3.0
  3.0   lift: bombo suave (tambien en cada estampado), cuerdas
  6.0   + melodia de celesta
  8.0   + ostinato en pizzicato y shaker
  10.0  + cuerdas una octava arriba
  14.0  respiro: solo guitarra y cuerdas
  16.0  golpe grave + acorde final con cola hasta 18.5
Salida: video/audio/stems/music_raw.wav (48 kHz estereo, sin ducking; la mezcla ajusta niveles).
"""
import json
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
T = json.loads((ROOT / "video/timeline/timeline.json").read_text())["T"]
SR, DUR = 48000, 18.5
N = int(DUR * SR)
rng = np.random.default_rng(7)
DRY = np.zeros((2, N)); WET = np.zeros((2, N))


def add(x, t0, gain=1.0, pan=0.0, wet=0.25):
    i = int(round(t0 * SR)); a, b = max(0, i), min(N, i + len(x))
    if b <= a:
        return
    seg = x[a - i:b - i] * gain
    g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.4142
    DRY[:, a:b] += g[:, None] * seg; WET[:, a:b] += g[:, None] * seg * wet


tt = lambda d: np.arange(int(d * SR)) / SR
sos = lambda kind, f, o=2: signal.butter(o, f, kind, fs=SR, output="sos")
flt = lambda x, kind, f, o=2: signal.sosfilt(sos(kind, f, o), x)
NOTE = {n: i for i, n in enumerate(["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"])}
hz = lambda s: 440 * 2 ** ((NOTE[s[:-1]] + 12 * (int(s[-1]) + 1) - 69) / 12)


def pluck(f, d, a=1.0, d0=2.0, d1=0.8, hmax=18, click=0.25):
    t = tt(d); y = np.zeros_like(t)
    for k in range(1, hmax + 1):
        if f * k > 9000:
            break
        y += np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t + 0.3 * k) * np.exp(-t * (d0 + d1 * k)) / k ** a
    y += flt(rng.standard_normal(len(t)), "band", [800, 5000]) * np.exp(-t / 0.004) * click
    y[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
    return y * np.clip((d - t) / 0.03, 0, 1)


guitar = lambda f, d=1.6: pluck(f, d, 1.15, 1.6, 0.55, 16, 0.2)
pizz = lambda f, d=0.5: pluck(f, d, 1.3, 7.0, 2.6, 8, 0.35)


def celesta(f, d=1.6):
    t = tt(d)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + 0.45 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 11) + 0.2 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t * 5)
    y[: 96] *= np.linspace(0, 1, 96)
    return y * np.clip((d - t) / 0.05, 0, 1)


def strings(fs, d, att=0.35, rel=0.5, cut=1700):
    t = tt(d); y = np.zeros_like(t)
    for f in fs:
        for det in (-0.006, 0.0, 0.007):
            ph = 2 * np.pi * f * (1 + det) * t + 0.004 * 2 * np.pi * f * np.sin(2 * np.pi * 5.2 * t) / (2 * np.pi * 5.2) * 6 + rng.random() * 6
            for k in range(1, 9):
                y += np.sin(k * ph) / k
    y = flt(y, "low", cut) / (len(fs) * 3)
    return y * np.clip(t / att, 0, 1) * np.clip((d - t) / rel, 0, 1)


def kick(g=1.0):
    t = tt(0.26)
    return (np.sin(2 * np.pi * np.cumsum(44 + 70 * np.exp(-t / 0.03)) / SR) * np.exp(-t / 0.085) + flt(rng.standard_normal(len(t)), "low", 1800) * np.exp(-t / 0.004) * 0.25) * g


def sub_hit(d=1.3):
    t = tt(d)
    y = np.sin(2 * np.pi * np.cumsum(38 + 40 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.38)
    return y + flt(rng.standard_normal(len(t)), "low", 240) * np.exp(-t / 0.09) * 0.5


def shaker():
    t = tt(0.07)
    return flt(rng.standard_normal(len(t)), "high", 6000) * np.exp(-t / 0.014)


CH = {"D": ["D3", "A3", "D4", "F#4", "A4", "D5"], "Bm": ["B2", "F#3", "B3", "D4", "F#4", "B4"], "G": ["G2", "D3", "G3", "B3", "D4", "G4"], "A": ["A2", "E3", "A3", "C#4", "E4", "A4"]}
BASS = {"D": "D2", "Bm": "B1", "G": "G1", "A": "A1"}
PROG = ["D", "Bm", "G", "A", "D", "Bm", "G", "A"]
ARP = [1, 3, 4, 2, 5, 3, 4, 2]
MEL = {3: ["E5", None, "C#5", "E5", "A5", None, "E5", None], 4: ["F#5", None, "A5", None, "D6", "A5", "F#5", None], 5: ["F#5", "B5", None, "D6", None, "B5", "F#5", None],
       6: ["G5", None, "B5", "D6", None, "B5", "G5", "B5"], 7: ["A5", None, None, None, "E5", None, None, None]}

for bar, ch in enumerate(PROG):
    b0 = bar * 2.0; notes = CH[ch]; breath = bar == 7
    for i in range(8):           # guitarra: corcheas
        t = b0 + i * 0.25
        if t < 0.5:
            continue
        add(guitar(hz(notes[ARP[i]])), t, 0.34 * (0.85 + 0.3 * (i % 2 == 0)), pan=-0.35 + 0.1 * np.sin(i), wet=0.3)
    for i in range(4):           # bajo en pizzicato, a tiempo
        t = b0 + i * 0.5
        if t < 0.5 or breath:
            continue
        add(pizz(hz(BASS[ch]) * (1 if i % 2 == 0 else 1.5), 0.6), t, 0.62, wet=0.1)
    if 3.0 <= b0 + 1.99:         # cuerdas
        t0 = max(b0, 3.0)
        add(strings([hz(n) for n in notes[1:4]], b0 + 2.0 - t0 + 0.35, cut=1500), t0, 0.5 if not breath else 0.42, pan=0.15, wet=0.5)
        if bar >= 5 and not breath:
            add(strings([hz(n) * 2 for n in notes[3:5]], 2.35, cut=2600), b0, 0.2, pan=-0.2, wet=0.6)
    if bar in MEL:               # celesta
        for i, n in enumerate(MEL[bar]):
            if n:
                add(celesta(hz(n)), b0 + i * 0.25, 0.2, pan=0.4, wet=0.6)
    if bar >= 4 and not breath:  # ostinato en pizzicato y shaker
        for i in range(8):
            add(pizz(hz(notes[[3, 4, 5, 4][i % 4]]) * 2, 0.3), b0 + i * 0.25, 0.13, pan=0.5, wet=0.35)
            add(shaker(), b0 + i * 0.25, 0.05 * (1.4 if i % 2 else 0.8), pan=-0.5, wet=0.1)
# celesta de 2.0 a 3.0 (el logo) y subida al lift
for i, n in enumerate(["F#5", "B5", "D6", "F#6"]):
    add(celesta(hz(n)), 2.25 + i * 0.125, 0.16, pan=0.3, wet=0.7)
t = tt(0.9); add(flt(rng.standard_normal(len(t)), "band", [1500, 9000]) * (t / 0.9) ** 3, 2.1, 0.12, wet=0.5)
# bombo: en cada tiempo de 3.0 a 13.5 y en cada estampado
ks = sorted(set([round(3.0 + 0.5 * i, 3) for i in range(22)] + [round(x, 3) for x in T["stamps"]]))
for k in ks:
    add(kick(1.0 if (k * 2) % 2 == 0 else 0.8), k, 0.55, wet=0.04)
add(sub_hit(), 0.0, 0.8, wet=0.1)
# final: golpe grave y acorde de Re con cola
add(sub_hit(1.8), 16.0, 0.95, wet=0.15)
add(strings([hz(n) for n in ["D3", "A3", "D4", "F#4"]], 2.5, att=0.05, rel=1.6, cut=1800), 16.0, 0.5, wet=0.6)
for i, n in enumerate(["D4", "A4", "D5", "F#5", "A5", "D6"]):
    add(guitar(hz(n), 2.4), 16.0 + i * 0.045, 0.3, pan=-0.3, wet=0.4)
    add(celesta(hz(n) * 2, 2.2), 16.5 + i * 0.09, 0.12, pan=0.4, wet=0.7)
# reverb: ruido con caida exponencial
ir_t = tt(1.7); ir = np.stack([rng.standard_normal(len(ir_t)), rng.standard_normal(len(ir_t))]) * np.exp(-ir_t / 0.42) * np.clip(ir_t / 0.01, 0, 1)
ir = signal.sosfilt(sos("low", 5200), signal.sosfilt(sos("high", 260), ir)); ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
wet = np.stack([signal.fftconvolve(WET[c], ir[c])[:N] for c in range(2)])
mix = DRY + wet * 0.55
fade = np.clip((DUR - np.arange(N) / SR) / 0.5, 0, 1); mix *= fade
mix /= np.abs(mix).max() / 0.8
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", str(ROOT / "video/audio/stems/music_raw.wav")],
               input=mix.T.astype(np.float32).tobytes(), check=True)
print("musica lista", round(float(np.sqrt((mix ** 2).mean())), 4))
