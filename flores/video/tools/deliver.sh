#!/usr/bin/env bash
# Entregables finales a partir de los masters ProRes y la mezcla.
#   out/flores_francisca_<formato>_master_60fps.mp4     H.264 alta calidad (tope 34 Mbps para caber en GitHub), 60 fps
#   out/flores_francisca_<formato>_whatsapp_30fps.mp4   H.264 30 fps (promedia pares de cuadros), ligero para WhatsApp
#   out/stems/{voz,musica,sfx,master}.wav
# Uso: video/tools/deliver.sh [916] [11]    (sin argumentos: los dos formatos)
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=out
mkdir -p "$OUT/stems"
FORMATS=("$@")
[ ${#FORMATS[@]} -gt 0 ] || FORMATS=(916 11)
for F in "${FORMATS[@]}"; do
  SRC="build/render/master_${F}_prores.mov"
  [ -f "$SRC" ] || { echo "falta $SRC"; continue; }
  NAME=$([ "$F" = 916 ] && echo 9x16 || echo 1x1)
  ffmpeg -v error -y -i "$SRC" -i video/audio/master.wav -map 0:v -map 1:a \
    -c:v libx264 -preset slow -crf 17 -maxrate 34M -bufsize 68M -profile:v high -pix_fmt yuv420p -r 60 \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
    -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest "$OUT/flores_francisca_${NAME}_master_60fps.mp4"
  ffmpeg -v error -y -i "$SRC" -i video/audio/master.wav -map 0:v -map 1:a \
    -vf "tmix=frames=2:weights='1 1',fps=30" \
    -c:v libx264 -preset medium -crf 21 -maxrate 7M -bufsize 14M -profile:v high -pix_fmt yuv420p \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 \
    -c:a aac -b:a 160k -ar 48000 -movflags +faststart -shortest "$OUT/flores_francisca_${NAME}_whatsapp_30fps.mp4"
done
cp video/audio/stems/vo.wav "$OUT/stems/voz.wav"
cp video/audio/stems/music.wav "$OUT/stems/musica.wav"
cp video/audio/stems/sfx.wav "$OUT/stems/sfx.wav"
cp video/audio/master.wav "$OUT/stems/master.wav"
cp dist/las-flores-de-francisca-demo.html "$OUT/pagina_las_flores_de_francisca.html"
ls -la "$OUT" "$OUT/stems"
for f in "$OUT"/*.mp4; do
  echo "== $f"; ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -show_entries format=duration,size -of compact "$f"
  ffmpeg -hide_banner -i "$f" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+I:|^\s+Peak:" | tr -s ' '
done
