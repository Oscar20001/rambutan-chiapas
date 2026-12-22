#!/bin/bash
# espera voces terminadas que no he leído; muestra solo frases <1.00, rótulos sin palabra y duración. $1 = vueltas de 8 s
cd /home/user/sc; declare -A I=([cielo1]=74 [cielo2]=75 [cielo3]=76 [cielo4]=83 [cielo5]=84 [cielo6]=85 [cielo7]=86); for n in 45 46 47 48 49 50; do I[cortoTacana$n]=$((n+32)); done; for n in 51 52 53 54 55 56 57 58; do I[cortoTacana$n]=$((n+36)); done
for v in $(seq ${1:-30}); do
  h=0; for d in vc_cielo? vc_cortoTacana4[5-9] vc_cortoTacana5?; do id=${d#vc_}; [ -e $d/porrevisar ] && [ ! -e $d/leido -o $d/porrevisar -nt $d/leido ] && { h=1; touch $d/leido; bash voces.sh $id | grep -v "^1.00" ; python3 rotulos.py $id ${I[$id]}; }; done
  [ $h = 1 ] && break; sleep 8
done
grep -h FALLO regraba*.log; grep -h FAIL tercera.log | tail -2; pgrep -af "locutor.py" | grep -o "guiones/[a-zA-Z0-9]*"; free -m | awk 'NR==2{print "libre",$7}'; date -u +%T
