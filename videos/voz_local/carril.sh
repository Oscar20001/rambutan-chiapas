# regraba lo que haya en rehacer.txt (una línea por id) hasta que exista fin_carril
cd /home/user/sc; while kill -0 $1 2>/dev/null; do sleep 5; done
while :; do id=$(head -1 rehacer.txt); if [ -n "$id" ]; then sed -i 1d rehacer.txt; bash regraba.sh $id; else [ -e fin_carril ] && exit; sleep 5; fi; done
