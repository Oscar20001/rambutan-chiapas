# suaviza.py carpeta: empareja la luz de los cuadros del rebobinado para que no parpadee (cansa la vista y puede dañar a personas fotosensibles)
import sys,os,glob
import numpy as np
from PIL import Image
d=sys.argv[1]
if os.path.exists(d+'/suave'): sys.exit()
f=sorted(glob.glob(d+'/[0-9][0-9].jpg'));I=[Image.open(x).convert('RGB') for x in f]
m=np.array([np.asarray(i.resize((54,96)).convert('L')).mean() for i in I]);n=len(m)
# la meta va en línea suave: del promedio general al brillo del primer cuadro del video (el último de la lista)
g=float(np.median(m));k=np.linspace(0,1,n);meta=np.where(k<.75,g,g+(m[-1]-g)*(k-.75)/.25)
for i,im,x,t in zip(range(n),I,m,meta):
    q=np.log(np.clip(t/255,.02,.98))/np.log(np.clip(x/255,.02,.98))   # gamma: conserva negros y blancos
    im.point([int(255*(v/255)**q+.5) for v in range(256)]*3).save(f[i],quality=93)
open(d+'/suave','w').close()
r=[np.asarray(Image.open(x).resize((54,96)).convert('L')).mean() for x in f]
print('salto mayor antes',round(np.abs(np.diff(m)).max()),'ahora',round(np.abs(np.diff(r)).max()))
