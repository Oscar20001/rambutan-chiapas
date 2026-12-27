#!/bin/bash
# qaap.sh id: mide el video con apertura, confirma que decodifica sin errores y hace la hoja de los primeros segundos
S=/home/user/sc; id=$1; cd $S
bash ../rambutan-chiapas/videos/qa.sh ap_$id-cel.mp4 2>&1 | grep -v "^hoja" & 
n=$(ffprobe -v error -select_streams v -count_packets -show_entries stream=nb_read_packets -of csv=p=0 ap_$id.mp4 | tr -d ,)
a=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 aper/$id/ap.mp4 | tr -d ,); m=$(ffprobe -v error -select_streams v -show_entries stream=nb_frames -of csv=p=0 maestros/$id.mp4 | tr -d ,)
j=$(python3 -c "print($a/30)"); e=$(ffmpeg -v error -ss $(python3 -c "print($j-1)") -i ap_$id.mp4 -t 3 -f null - 2>&1 | wc -l)
# un cuadro del original debe quedar idéntico en el nuevo
# lo único que cambia son los cuadros clave, que llevan 44 bytes más de cabecera
h(){ ffmpeg -v error -i $1 -map 0:v -c copy -f framemd5 - | grep -v "^#" | awk '{print $NF}'; }; s=$(diff <(h maestros/$id.mp4) <(h ap_$id.mp4 | tail -n $m) | grep -c "^<"); z=$(ffprobe -v error -select_streams v -show_entries packet=flags -of csv=p=0 maestros/$id.mp4 | grep -c K)
ok=NO; [ "$s" = "$z" ] && ok=si
# si la cuenta rápida no cuadra, se comparan todos los cuadros ya decodificados
[ $ok = NO ] && { d(){ ffmpeg -v error -i $1 -map 0:v -f framemd5 - | grep -v "^#" | awk '{print $NF}'; }; cmp -s <(d maestros/$id.mp4) <(d ap_$id.mp4 | tail -n $m) && ok="si (los $m cuadros decodificados)"; }
echo "cuadros $n = $a + $m · errores en la unión: $e · imagen original intacta: $ok"
ffmpeg -y -v error -i ap_$id-cel.mp4 -t $(python3 -c "print($j+1.9)") -vf "fps=1.5,scale=250:-1,tile=7x2" -frames:v 1 ha_$id.jpg
wait
