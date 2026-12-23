# tapa.py id: dB de la voz sobre los efectos, palabra por palabra (bien: mediana >8 y ninguna <0)
import sys,json,subprocess,numpy as np
V='/home/user/rambutan-chiapas/videos/public/voz/'
def lee(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
for id in sys.argv[1:]:
    v=lee(f'{V}{id}/toma.mp3'); m=lee(f'/home/user/sc/v4_{id}.mp4'); n=min(len(v),len(m)); 
    L=[(np.dot(v[max(0,k):n-1000][:200000],m[max(0,-k):][:len(v[max(0,k):n-1000][:200000])]),k) for k in range(-600,601,4)]
    k=max(L)[1]; v=v[max(0,k):n]; m=m[max(0,-k):n]; n=min(len(v),len(m)); v=v[:n]; m=m[:n]; g=np.dot(v,m)/np.dot(v,v); r=m-g*v
    H=lambda x:np.fft.irfft(np.fft.rfft(x)*((np.fft.rfftfreq(len(x),1/16000)>300)&(np.fft.rfftfreq(len(x),1/16000)<5000)),len(x))
    v,r=H(g*v),H(r); P=json.load(open(f'{V}{id}/tiempos.json'))['palabras']; D=[]
    for a,b in zip(P,P[1:]):
        i,j=int(a['t']*16000),int(min(b['t'],a['t']+.6)*16000)
        if j-i>1500 and j<n: D.append((round(float(10*np.log10((v[i:j]**2).mean()/((r[i:j]**2).mean()+1e-9))),1),a['w'],a['t']))
    D.sort(); print(id,'desfase',k,'mediana',D[len(D)//2][0],'peores',D[:5])
