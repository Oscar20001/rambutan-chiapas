#!/bin/bash
# limpia.sh id...: borra solo los archivos intermedios que yo generé de un video ya subido y cambiado
cd /home/user/sc || exit 1
for id; do grep -qx "$id" vistos.txt || { echo "no subido: $id"; continue; }; rm -f "/home/user/sc/ap_$id.mp4" "/home/user/sc/ap_$id-cel.mp4" "/home/user/sc/maestros/$id.mp4" "/home/user/sc/aper/$id/ap.mp4" "/home/user/sc/aper/$id/base.mp4" "/home/user/sc/aper/$id/son.mp4" "/home/user/sc/aper/$id/ap_ts.mp4"; done
