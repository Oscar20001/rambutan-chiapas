# capa de lluvia (fondo negro, para mezclar en 'screen'): 3 planos de gotas inclinadas, 90 cuadros en ciclo
import numpy as np, subprocess
from PIL import Image, ImageDraw, ImageFilter
W,H,N=1080,1920,90; r=np.random.default_rng(4)
planos=[(260,34,1,70,3),(150,70,2,105,4),(46,150,3,150,6)]  # cuántas, largo, grosor, luz, vueltas por ciclo
g=[[(r.uniform(-200,W+200),r.uniform(0,1),r.uniform(.7,1.2)) for _ in range(n)] for n,*_ in planos]
p=subprocess.Popen("ffmpeg -y -v error -f rawvideo -pix_fmt gray -s 1080x1920 -r 30 -i - -c:v libx264 -crf 14 -preset fast -pix_fmt yuv420p lluvia.mp4".split(),stdin=subprocess.PIPE)
for f in range(N):
    im=Image.new('L',(W,H)); d=ImageDraw.Draw(im)
    for (n,l,a,luz,v),gs in zip(planos,g):
        for x,y,k in gs:
            yy=((y+f/N*v)%1)*(H+300)-150; L=l*k; xx=x-(yy/H)*150
            d.line((xx,yy,xx-L*.08,yy+L),fill=int(luz*k*.8),width=a)
    p.stdin.write(im.filter(ImageFilter.GaussianBlur(.8)).tobytes())
p.stdin.close();p.wait()
