#!/bin/bash
# espera.sh: espera (máx 50 s) a que salga un ap_<id>.ok nuevo; enseña los terminados sin subir y las voces
cd /home/user/sc; touch vistos.txt
for i in $(seq 10); do n=""; for f in ap_*.ok; do id=${f#ap_}; id=${id%.ok}; grep -qx $id vistos.txt || { grep -q saltos $f && grep -q "original intacta" $f && n="$n $id"; }; done; [ -n "$n" ] && break; sleep 5; done
for id in $n; do echo "== $id"; cat ap_$id.ok; done
grep -h FALLO loteA.log loteB2.log loteC.log; tr '\r' '\n' < voces_lote.log | grep -a "^VOZ\|FALLO\|Error" | tail -2 | cut -c1-160; echo "$(date +%H:%M) voces $(grep -ac '^VOZ' voces_lote.log) libre $(df --output=avail -m . | tail -1)MB mem $(free -m | awk 'NR==2{print $7}') carga $(cut -d' ' -f1 /proc/loadavg)"
