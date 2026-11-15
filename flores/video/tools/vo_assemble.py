"""Coloca la toma de voz (ElevenLabs, voz Hope) en la linea de tiempo de 18.5 s.

Las frases se cortan por silencios de la envolvente de energia (no hubo transcripcion automatica),
y cada una se coloca en su hora de video sin cambiar velocidad ni tono. Los inicios de palabra dentro
de cada frase son estimados con los valles de energia: sirven para que el texto caiga con la voz.

Salidas: video/audio/stems/vo_raw.wav (48 kHz mono) y video/timeline/vo_words.json (tiempos de VIDEO)
"""
import json
import subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SR, DUR = 48000, 18.5
TAKE = ROOT / "video/audio/vo/vo_take1_hope.mp3"
# (id, texto, [tramos de la toma: (inicio, fin)], inicio en VIDEO de cada tramo, palabras: (texto, inicio en la TOMA))
PHRASES = [
    ("L1", "Tu ramo, como tú lo quieres.", [(0.11, 2.03)], [0.50],
     [("Tu", 0.11), ("ramo,", 0.25), ("como", 0.84), ("tú", 1.23), ("lo", 1.53), ("quieres.", 1.73)]),
    ("L2", "Ramos, tulipanes y girasoles.", [(2.63, 4.99)], [3.00],
     [("Ramos,", 2.63), ("tulipanes", 3.40), ("y", 4.10), ("girasoles.", 4.20)]),
    ("L3", "Flores de temporada, para ti.", [(5.37, 7.06)], [6.00],
     [("Flores", 5.37), ("de", 5.83), ("temporada,", 6.00), ("para", 6.66), ("ti.", 6.89)]),
    ("L4", "Y todo el color de tu puesto.", [(7.46, 9.19)], [8.20],
     [("Y", 7.46), ("todo", 7.61), ("el", 7.90), ("color", 8.12), ("de", 8.47), ("tu", 8.60), ("puesto.", 8.74)]),
    ("L5", "Imagina todo esto en tu propia página.", [(9.66, 12.10)], [10.10],
     [("Imagina", 9.66), ("todo", 10.10), ("esto", 10.39), ("en", 10.57), ("tu", 10.75), ("propia", 10.93), ("página.", 11.43)]),
    ("L6", "Pide por WhatsApp.", [(12.46, 13.34)], [12.70],
     [("Pide", 12.46), ("por", 12.69), ("WhatsApp.", 12.85)]),
    ("L7", "Las Flores de Francisca. Narvarte.", [(13.60, 15.06), (15.32, 15.94)], [13.80, 15.38],
     [("Las", 13.60), ("Flores", 13.76), ("de", 14.18), ("Francisca.", 14.30), ("Narvarte.", 15.32)]),
    ("L8", "Tu página, desde mil pesos.", [(16.28, 18.26)], [16.30],
     [("Tu", 16.28), ("página,", 16.43), ("desde", 17.05), ("mil", 17.45), ("pesos.", 17.75)]),
]
PRE, POST, FADE = 0.03, 0.09, 0.012


def main():
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(TAKE), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    src = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
    out = np.zeros(int(DUR * SR))
    meta = []
    for pid, text, segs, starts, words in PHRASES:
        for (a, b), t in zip(segs, starts):
            i0, i1 = int((a - PRE) * SR), min(len(src), int((b + POST) * SR))
            x = src[i0:i1].copy()
            n = int(FADE * SR)
            x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
            j = int((t - PRE) * SR)
            x = x[: len(out) - j]
            out[j:j + len(x)] += x

        def vid(ts):   # hora de la toma -> hora de video
            for (a, b), t in zip(segs, starts):
                if a - 0.05 <= ts <= b + 0.05:
                    return round(t + ts - a, 3)
            raise ValueError(ts)
        ws = [{"w": w, "t0": vid(ts)} for w, ts in words]
        end = round(starts[-1] + segs[-1][1] - segs[-1][0], 3)
        for k, w in enumerate(ws):
            w["t1"] = ws[k + 1]["t0"] if k + 1 < len(ws) else end
        for (a, b), t in zip(segs, starts):   # la ultima palabra de un tramo acaba con el tramo
            for w in ws:
                if w["t0"] < t + (b - a) < w["t1"]:
                    w["t1"] = round(t + b - a, 3)
        meta.append({"id": pid, "text": text, "t0": starts[0], "t1": end, "words": ws})
        print(f"{pid} {starts[0]:6.2f} -> {end:6.2f}  {text}")
    for a, b in zip(meta, meta[1:]):
        assert b["t0"] - a["t1"] > 0.1, (a["id"], b["id"])
    assert meta[-1]["t1"] < DUR - 0.15
    (ROOT / "video/audio/stems").mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "pcm_s24le",
                    str(ROOT / "video/audio/stems/vo_raw.wav")], input=out.astype(np.float32).tobytes(), check=True)
    (ROOT / "video/timeline/vo_words.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1))


main()
