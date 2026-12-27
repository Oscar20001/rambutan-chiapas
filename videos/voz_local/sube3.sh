#!/bin/bash
# sube3.sh id...: sube ap_<id>.mp4 con su enlace de firmas.txt y enseña la dirección y los posts que hay que cambiar
cd /home/user/sc
for id; do grep "^$id " firmas.txt | tail -1 | { read _ k d s; bash sube.sh $PWD/ap_$id.mp4 ${k}_$id-final-primero.mp4 $d $s | grep -q " 200$" && { echo $id >> vistos.txt; echo "https://media.zernio.com/temp/${k}_$id-final-primero.mp4"; grep "^$id " ids.txt; } || echo "FALLO subida $id"; }; done
