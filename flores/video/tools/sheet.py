"""Hoja de contactos a partir de PNG sueltos. Uso: python3 video/tools/sheet.py <carpeta> <salida.jpg> [columnas] [alto]"""
import sys, glob, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
th = int(sys.argv[4]) if len(sys.argv) > 4 else 480
fs = sorted(glob.glob(os.path.join(d, "*.png")))
ims = [Image.open(f).convert("RGB") for f in fs]
tw = int(ims[0].width * th / ims[0].height)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (tw + 6) + 6, rows * (th + 6) + 6), (40, 40, 40))
dr = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(fs, ims)):
    x, y = 6 + (i % cols) * (tw + 6), 6 + (i // cols) * (th + 6)
    sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y))
    fr = int(os.path.basename(f).split("_f")[1].split(".")[0])
    dr.rectangle([x, y, x + 78, y + 16], fill=(0, 0, 0)); dr.text((x + 3, y + 2), f"{fr / 60:5.2f}s f{fr}", fill=(255, 255, 255))
sheet.save(out, quality=88)
print(out, sheet.size)
