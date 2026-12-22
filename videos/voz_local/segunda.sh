#!/bin/bash
# espera a que acaben las voces, repite la voz de la parte 13 y luego hace de segundo render
S=/home/user/sc
while [ ! -f $S/hechos/VOCES ]; do sleep 5; done
sed '/^obrero &/d; /^wait$/d; /DOBLE_FIN/d; /VOCES_LISTAS/d; /^touch/d' $S/doble2.sh > $S/segunda_def.sh
. $S/segunda_def.sh
obrero
echo SEGUNDA_FIN
