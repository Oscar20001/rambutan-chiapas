#!/bin/bash
# saltos.sh video...: cambios bruscos de luz en un solo cuadro (fallo de iluminación). Las transiciones suben poco a poco y no cuentan.
for f; do ffmpeg -v error -i "$f" -vf "crop=iw:ih*0.35:0:ih*0.6,scale=32:-1,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - | grep YAVG | cut -d= -f2 | awk -v f="$(basename $f)" 'NR>1{d=$1-p; if(d>60||d<-60){printf "SALTO %s en %.2f s: luz %d -> %d\n", f, (NR-1)/30, p, $1; n++}} {p=$1} END{print f": saltos de luz " n+0}'; done
