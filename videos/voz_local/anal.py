import sys,glob,numpy as np,soundfile as sf,os,re
d=sys.argv[1]
for f in sorted(glob.glob(d+'/*.wav'),key=os.path.basename):
    x,sr=sf.read(f); x=x if x.ndim==1 else x.mean(1)
    w=int(sr*0.02); n=len(x)//w
    e=np.array([np.sqrt(np.mean(x[i*w:(i+1)*w]**2))+1e-9 for i in range(n)])
    db=20*np.log10(e); pk=np.percentile(db,95)
    voiced=db>pk-30
    # internal gaps: runs of silence (<pk-35) of >=60ms between voiced
    idx=np.where(voiced)[0]; a,b=idx[0],idx[-1]
    sil=db[a:b]<pk-35; gaps=[];run=0
    for i,s in enumerate(sil):
        if s: run+=1
        else:
            if run>=4: gaps.append(round((a+i-run)*0.02,2))
            run=0
    tail=db[-3:].max()-pk
    # level drop: last voiced 0.5s vs median
    seg=db[a:b+1]; med=np.median(seg[seg>pk-30])
    end=np.median(seg[-25:][seg[-25:]>pk-40]) if len(seg)>25 else med
    print(os.path.basename(f), f"dur {len(x)/sr:.2f} tail {tail:+.0f}dB gaps {gaps[:6]} enddrop {end-med:+.1f}")
