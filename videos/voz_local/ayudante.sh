#!/bin/bash
# ayudante.sh: mientras haya menos de 3 videos en marcha, lanza ayuda.sh para el video principal que se arma
cd /home/user/sc
while :; do
  if ! pgrep -f "^bash ayuda.sh" >/dev/null && [ $(pgrep -fc "^bash /home/user/sc/render4.sh") -lt 3 ]; then
    pgrep -fa "^bash /home/user/sc/render4.sh" | awk '{print $4, $5}' | while read -r id comp; do
      pgrep -f "remotion render /home/user/sc/tramos_$id/paquete" >/dev/null && bash ayuda.sh $id $comp >> ayuda.log 2>&1 < /dev/null
    done
  fi
  sleep 30
done
