#!/bin/bash
# apertura.sh id [foto]: pone la apertura (el final primero + rebobinado) delante del video ya hecho, sin tocar su imagen.
# con "foto" solo saca 6 cuadros de revisión. Sale: ap_<id>.mp4 y ap_<id>-cel.mp4
S=/home/user/sc; V=/home/user/rambutan-chiapas/videos; id=$1; P=$S/aper/paquete; T=$S/aper/$id; mkdir -p $T $P/public/apertura/$id $P/public/voz/ab_$id
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
SX=/home/user/.venvs/earshot/bin/python; O="--gl=swangle --browser-executable=$B --timeout=240000 --log=error"
python3 $S/suaviza.py $V/public/apertura/$id
cp $V/public/apertura/$id.json $P/public/apertura/; cp $V/public/apertura/$id/*.jpg $P/public/apertura/$id/; python3 $S/apfino.py $id $T/voz.wav $P/public/voz/ab_$id/tiempos.json
python3 $S/rotulo.py $P/public/apertura/$id.json $P/public/voz/ab_$id/tiempos.json
cd $V; echo "{\"id\":\"$id\"}" > $T/props.json
c=$(python3 -c "import json;print(round(json.load(open('$P/public/voz/ab_$id/tiempos.json'))['inicios'][1]*30))")
if [ "$2" = foto ]; then
  for f in 1 $((c/3)) $((c*2/3)) $((c-8)) $((c+14)); do echo $f; done | xargs -P2 -I{} npx remotion still $P Apertura $T/f_{}.jpg --frame={} --props=$T/props.json --image-format=jpeg --scale=0.4 $O
  ffmpeg -y -v error -pattern_type glob -i "$T/f_*.jpg" -vf "tile=5x1" -frames:v 1 $T/hoja.jpg; ls $T; exit; fi
M=${3:-$S/maestros/$id.mp4}
# cuatro maestros van en rango limitado (yuv420p): su apertura se saca igual, si no la unión cambia de color
[ "$(ffprobe -v error -select_streams v -show_entries stream=pix_fmt -of csv=p=0 $M | tr -d ,)" = yuv420p ] && O="$O --image-format=png --pixel-format=yuv420p"
CRF=$(python3 $S/pps.py $M)
[ -s $T/ap.mp4 ] || npx remotion render $P Apertura $T/ap.mp4 --props=$T/props.json --muted --concurrency=2 --crf=$CRF $O || { echo "FALLO $id render"; exit 1; }
case "$O" in *yuv420p*) ffmpeg -y -v error -i $T/ap.mp4 -c copy -bsf:v h264_metadata=sample_aspect_ratio=1/1:video_full_range_flag=0:video_format=5:colour_primaries=2:transfer_characteristics=2:matrix_coefficients=5:chroma_sample_loc_type=1:tick_rate=60:fixed_frame_rate_flag=0 $T/ap_m.mp4 && mv $T/ap_m.mp4 $T/ap.mp4;; esac
[ $(python3 $S/pps.py $T/ap.mp4 $M) = iguales ] || { echo "FALLO $id: formato distinto"; exit 1; }
d=$(ffprobe -v error -select_streams v -show_entries stream=duration -of csv=p=0 $T/ap.mp4 | tr -d ,)
# sonido de la apertura: voz limpia + efectos solo de la escena y del rebobinado
i1=$(python3 -c "import json;print(json.load(open('$P/public/voz/ab_$id/tiempos.json'))['inicios'][1])")
python3 - $i1 $d > $T/sfx.json <<'P'
import sys,json;a,d=map(float,sys.argv[1:]);print(json.dumps([["amb:suspenso",0,-20,round(a+.3,2)],["boom-hit-soft",0.15,-14],["reverse-whoosh-medium-strong",round(a+.05,2),-12],["props-tape",round(a+.1,2),-12],["reverse-whoosh-long-soft",round(d-.05,2),-12],["impact-medium-firm",round(d-.02,2),-15]]))
P
ffmpeg -y -v error -i $T/ap.mp4 -i $T/voz.wav -map 0:v -map 1:a -c:v copy -af apad -c:a aac -b:a 320k -t $d $T/base.mp4 && $SX -I sfx.py $T/sfx.json $T/base.mp4 $T/son.mp4 || { echo "FALLO $id sonido"; exit 1; }
# unión sin recomprimir la imagen; el audio se junta en PCM y se comprime una sola vez
ts=$(ffprobe -v error -select_streams v -show_entries stream=time_base -of csv=p=0 $M | tr -d , | cut -d/ -f2)
ffmpeg -y -v error -i $T/ap.mp4 -c copy -video_track_timescale $ts $T/ap_ts.mp4
printf "file '%s'\nfile '%s'\n" $T/ap_ts.mp4 $M > $T/lista.txt
ffmpeg -y -v error -i $T/son.mp4 -i $M -filter_complex "[0:a]aresample=48000,apad,atrim=0:$d,asetpts=N/SR/TB[a];[1:a]aresample=48000[b];[a][b]concat=n=2:v=0:a=1,alimiter=limit=0.85:level=false[o]" -map "[o]" -c:a aac -b:a 256k $T/audio.m4a &&
ffmpeg -y -v error -f concat -safe 0 -i $T/lista.txt -i $T/audio.m4a -map 0:v:0 -map 1:a -c copy -movflags +faststart $S/ap_$id.mp4 &&
ffmpeg -y -v error -i $S/ap_$id.mp4 -vf scale=720:-2 -c:v libx264 -preset veryfast -crf 26 -maxrate 2M -bufsize 4M -c:a aac -b:a 128k -movflags +faststart $S/ap_$id-cel.mp4 && echo "OK $id apertura $d"
