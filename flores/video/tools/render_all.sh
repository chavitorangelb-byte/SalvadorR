#!/usr/bin/env bash
# Render completo en 4 tramos paralelos y empalme sin recodificar.
# Uso: video/tools/render_all.sh 916|11   ->  build/render/master_<formato>_prores.mov
set -euo pipefail
cd "$(dirname "$0")/../.."
F=${1:-916}; N=1110; W=4; D=build/render; mkdir -p $D
pids=()
for i in $(seq 0 $((W-1))); do
  a=$((i*N/W)); b=$(((i+1)*N/W-1))
  node video/render.mjs --format $F --from $a --to $b --subs 8 --out $D/seg_${F}_$i.mov > $D/seg_${F}_$i.log 2>&1 &
  pids+=($!)
done
for p in "${pids[@]}"; do wait $p; done
: > $D/list_$F.txt; for i in $(seq 0 $((W-1))); do echo "file 'seg_${F}_$i.mov'" >> $D/list_$F.txt; done
ffmpeg -v error -y -f concat -safe 0 -i $D/list_$F.txt -c copy $D/master_${F}_prores.mov
ffprobe -v error -count_frames -select_streams v -show_entries stream=nb_read_frames,width,height -of compact $D/master_${F}_prores.mov
tail -n 2 $D/seg_${F}_*.log
