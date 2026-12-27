# apfino.py id voz.wav tiempos.json: junta la voz de la apertura (0.35 s entre las dos frases) y corrige los tiempos
import sys,json,subprocess,numpy as np
id,wav,out=sys.argv[1:];V='/home/user/rambutan-chiapas/videos/public/voz/ab_'+id;R=48000
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',V+'/toma.mp3','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,np.float32)
t=json.load(open(V+'/tiempos.json'));i1=t['inicios'][1];h=R//100
e=20*np.log10(np.sqrt(np.convolve(x**2,np.ones(h)/h,'same')[::h])+1e-9);tope=e.max()
def ini(a,b,u=-38): return next((k/100 for k in range(int(a*100),int(b*100)) if e[k]>tope+u),b)
def fin(a,b,u=-38): return next((k/100 for k in range(min(int(b*100),len(e)-1),int(a*100),-1) if e[k]>tope+u),a)
u0=[p['t'] for p in t['palabras'] if p['t']<i1-.02][-1]
f0=fin(u0,i1-.04)+.1; s1=ini(i1-.15,i1+.4)-.05; f1=fin(i1+.8,len(x)/R)+.15; s0=max(0,ini(0,1)-.05)
g=.25; d=(f0-s0)+g-s1
def tr(a,b):
    y=x[int(a*R):int(b*R)].copy();n=int(.02*R);y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);return y
y=np.concatenate([tr(s0,f0),np.zeros(int(g*R),np.float32),tr(s1,f1)])
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(R),'-ac','1','-i','-',wav],input=y.tobytes(),check=True)
P=[{**p,'t':round(max(0,p['t']-s0) if p['t']<i1-.02 else p['t']+d,2)} for p in t['palabras']]
json.dump({'inicios':[0,round(f0-s0+.08,2)],'fin':round(len(y)/R,2),'palabras':P},open(out,'w'))
print(id,'frase',round(f0-s0,2),'total',round(len(y)/R,2),'pausa original',round(s1-f0,2))
