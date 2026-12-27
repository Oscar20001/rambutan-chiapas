import json,glob,os,re
for f in sorted(glob.glob('public/voz/*/tiempos.json'),key=os.path.getmtime):
    d=json.load(open(f)); p=d.get('palabras') or []; ini=d.get('inicios',[])
    for i in range(1,len(p)-1):
        gap=p[i+1]['t']-p[i]['t']; ant=p[i]['t']-p[i-1]['t']
        # palabra apretada (muy corta para sus letras) seguida de hueco largo
        if gap>1.6 and ant<0.022*len(p[i-1]['w'])+0.02 and len(p[i-1]['w'])>3:
            print(f.split('/')[2], [ (x['t'],x['w']) for x in p[max(0,i-3):i+2]])
