# avisa si un rótulo espera una palabra que la voz no dice
import re,json,sys
B='/home/user/rambutan-chiapas/videos/src/'
s=open(B+'Tacana.tsx').read();root=open(B+'Root.tsx').read()
n=lambda x:''.join(re.findall(r'\w+',x.lower()))
for g,i in re.findall(r'\[((?:rambutan|cortoTacana|cielo|mexico|volcan|maya)\d+), (\d+)\]',root):
    i=int(i);a=s.find(f'// índice {i} ·')
    if a<0 or g=='rambutan1': continue
    b=s.find('// índice %d ·'%(i+1),a);t=s[a:b if b>0 else a+6000]
    L=json.load(open(B+f'guiones/{g}.json'))['lineas']
    for l,w in re.findall(r"l: (\d+), w: '([^']+)'",t):
        if n(w) not in [n(x) for x in re.sub(r'\[.*?\]','',L[int(l)]).split()]: print('ROTULO SIN PALABRA',g,l,w,'|',L[int(l)][:100])
