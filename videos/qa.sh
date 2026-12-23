#!/bin/bash
# Revisión de calidad de un video terminado antes de publicarlo.
# Uso: bash qa.sh video.mp4 [salida_hoja.jpg]
# Revisa: duración, resolución, volumen (LUFS y picos), silencios largos, cuadros negros,
# video congelado, y arma una hoja de 8 cuadros para mirarla.
set -e
V="$1"
H="${2:-${V%.*}-hoja.jpg}"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
res=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate -of csv=p=0 "$V")
aud=$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$V")
lufs=$(ffmpeg -i "$V" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
pico=$(ffmpeg -i "$V" -af volumedetect -f null - 2>&1 | grep max_volume | awk '{print $5}')
sil=$(ffmpeg -i "$V" -af silencedetect=noise=-45dB:d=1.5 -f null - 2>&1 | grep -c silence_start || true)
neg=$(ffmpeg -i "$V" -vf blackdetect=d=0.5:pix_th=0.08 -an -f null - 2>&1 | grep -c black_start || true)
cong=$(ffmpeg -i "$V" -vf freezedetect=n=0.001:d=2 -an -f null - 2>&1 | grep -c freeze_start || true)
echo "duración ${dur}s · ${res} · audio ${aud:-NINGUNO}"
echo "volumen ${lufs} LUFS (ideal -20 a -14) · pico ${pico} dB"
echo "silencios >1.5 s: ${sil} · cuadros negros: ${neg} · congelados >2 s: ${cong}"
[ -z "$aud" ] && echo "FALLA: no tiene audio"
awk -v l="$lufs" 'BEGIN{ if (l < -24 || l > -12) print "FALLA: volumen fuera de rango" }'
[ "$neg" -gt 0 ] && echo "AVISO: hay cuadros negros"
[ "$cong" -gt 0 ] && echo "AVISO: el video se congela en algún punto"
i=0
for p in 0.02 0.12 0.25 0.38 0.5 0.62 0.75 0.97; do
  t=$(awk -v d="$dur" -v p="$p" 'BEGIN{print d*p}')
  ffmpeg -loglevel error -y -ss "$t" -i "$V" -frames:v 1 -vf scale=240:-1 "$TMP/f$i.jpg"
  i=$((i + 1))
done
ffmpeg -loglevel error -y -i "$TMP/f0.jpg" -i "$TMP/f1.jpg" -i "$TMP/f2.jpg" -i "$TMP/f3.jpg" -i "$TMP/f4.jpg" -i "$TMP/f5.jpg" -i "$TMP/f6.jpg" -i "$TMP/f7.jpg" -filter_complex hstack=8 "$H"
bash "$(dirname "$0")/saltos.sh" "$V"
echo "hoja: $H"
