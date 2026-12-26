# Gente maya: cuerpo de MakeHuman (CC0) vestido y animado; sale un .bin con los cuadros ya deformados.
import json,os,sys,numpy as np
from math import sin,cos,pi
D='/home/user/sc/gente/mh/';np.random.seed(4)
# ---------- cuerpo ----------
V=[];T=[];F={};g=None
for l in open(D+'base.obj'):
    if l[:2]=='v ':V.append([float(x) for x in l.split()[1:4]])
    elif l[:3]=='vt ':T.append([float(x) for x in l.split()[1:3]])
    elif l[:2]=='g ':g=l.split()[1]
    elif l[:2]=='f ':F.setdefault(g,[]).append([tuple(int(y)-1 for y in x.split('/')[:2]) for x in l.split()[1:]])
V=np.array(V);T=np.array(T)
MUJER=bool(os.environ.get('MUJER'))  # MUJER=1: cuerpo de mujer (princesa, interprete)
for n,k in((('asian-female-young',1),('universal-female-young-averagemuscle-averageweight',1)) if MUJER else (('caucasian-male-young' if os.environ.get('EURO') else 'asian-male-young',1),('universal-male-young-averagemuscle-averageweight',1),('universal-male-young-maxmuscle-averageweight',.55))):
    for l in open(D+n+'.target'):
        p=l.split()
        if len(p)==4 and p[0].isdigit():V[int(p[0])]+=k*np.array([float(x) for x in p[1:]])
V/=10
if MUJER or os.environ.get('EURO'):V*=1.6283/np.ptp(V[:13380,1]);V+=[0,-.8188-V[:13380,1].min(),0 if MUJER else -.010]  # misma estatura que el hombre, para que la ropa caiga igual (al ponerla: escala .92)
R=json.load(open(D+'rig.json'));W0=json.load(open(D+'w.mhw'))['weights']
B=[];
def orden(k):
    B.append(k)
    for c in R['bones']:
        if R['bones'][c]['parent']==k:orden(c)
orden('root')
ix={b:i for i,b in enumerate(B)};pad=[ix.get(R['bones'][b]['parent'],-1) for b in B]
J=lambda b,x='head':V[R['joints'][R['bones'][b][x]]].mean(0)
H=np.array([J(b) for b in B])
W=np.zeros((len(V),len(B)))
for b,l in W0.items():
    if b in ix:
        for i,w in l:W[i,ix[b]]=w
s=W.sum(1);W[s==0,ix['root']]=1;W/=W.sum(1,keepdims=True)
print('altura',V[:13380,1].max()-V[:13380,1].min(),'suelo',V[:13380,1].min())
SUELO=V[:13380,1].min()
nrm=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def tri(fs):return [(f[0],f[i],f[i+1]) for f in fs for i in range(1,len(f)-1)]
def normales(P,I):
    n=np.zeros_like(P);c=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
    for k in range(3):np.add.at(n,I[:,k],c)
    return nrm(n)
cuerpoT=tri(F['body'])
par={};uv=[];src=[];IB=[]
for t in cuerpoT:
    r=[]
    for c in t:
        if c not in par:par[c]=len(src);src.append(c[0]);uv.append(T[c[1]])
        r.append(par[c])
    IB.append(r)
IB=np.array(IB);src=np.array(src);uv=np.array(uv);IBv=np.array([[c[0] for c in t] for t in cuerpoT])
NB=normales(V,IBv)
# ---------- ropa: piezas sacadas del mismo cuerpo, separadas de la piel ----------
class Pieza:
    def __init__(s):s.P=[];s.C=[];s.W=[];s.I=[];s.U=[];s.n=0
    def mete(s,P,C,W,I,U=None):
        s.U.append(np.full((len(P),2),.5) if U is None else U);s.P.append(P);s.C.append(np.broadcast_to(C,(len(P),3)));s.W.append(W);s.I.append(np.array(I)+s.n);s.n+=len(P)
def rig(b,n):w=np.zeros((n,len(B)));w[:,ix[b]]=1;return w
def recorte(z,grupo,cond,sep,color,tela=False):
    fs=[t for t in tri(F[grupo]) if all(cond(V[c[0]]) for c in t)]
    ids=sorted({c[0] for t in fs for c in t});m={v:i for i,v in enumerate(ids)};I=np.array([[m[c[0]] for c in t] for t in fs])
    P=V[ids];n=normales(P,I) if grupo!='body' else NB[ids];z.mete(P+n*sep,np.array([color(p) for p in P]),W[ids],I,np.stack([np.arctan2(P[:,0],P[:,2])*.16/.05,P[:,1]/.05],1) if tela else None)
def tubo(pts,r,k=6,cierra=False):
    pts=np.array(pts,float);n=len(pts);r=np.broadcast_to(r,(n,));d=nrm(np.gradient(pts,axis=0) if not cierra else np.roll(pts,-1,0)-np.roll(pts,1,0))
    u=nrm(np.cross(d,[.13,.31,.94]));v=np.cross(d,u);a=np.arange(k)*2*pi/k
    P=(pts[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*v[:,None])).reshape(-1,3)
    I=[]
    for i in range(n if cierra else n-1):
        for j in range(k):
            a0,a1,b0,b1=i*k+j,i*k+(j+1)%k,((i+1)%n)*k+j,((i+1)%n)*k+(j+1)%k;I+=[[a0,a1,b0],[a1,b1,b0]]
    return P,I
def pluma(o,d,lado,L,an):
    # hoja larga de dos caras con nervio, un poco doblada
    d=nrm(np.array(d,float));lado=nrm(np.cross(np.cross(d,lado),d));f=np.cross(d,lado);P=[];I=[]
    for i,(u,w) in enumerate(((0,.25),(.3,.8),(.62,1),(.85,.72),(1,.05))):
        c=o+d*L*u+f*(-.12*L*u*u)
        P+=[c-lado*an*w,c+f*an*.25*w,c+lado*an*w]
        if i:
            b=i*3
            for q in(0,1):I+=[[b-3+q,b-2+q,b+q],[b-2+q,b+1+q,b+q]]
    return np.array(P),I
ROJO=(.55,.05,.03);CREMA=(.80,.72,.56);JADE=(.02,.30,.18);NEGRO=(.012,.009,.008);MAD=(.24,.12,.055);AMAR=(.85,.52,.06);VERDE=(.006,.15,.075);AZUL=(.03,.25,.42);PIEDRA=(.09,.09,.10);CUERO=(.20,.085,.035);CLARO=(.82,.79,.72);TURQ=(.03,.36,.40);CACAO=(.16,.055,.022);BARRO=(.50,.17,.07)
cab=J('head');CAB=[ix['head'],ix['neck03'],ix['neck02']]+[ix[b] for b in B if 'jaw' in b or 'oris' in b]
def disco(z,c,n,r,col,b='head',k=12):
    n=nrm(np.array(n,float));u=nrm(np.cross(n,[.1,1,.05]));v=np.cross(n,u);P=np.array([c]+[c+r*(cos(a)*u+sin(a)*v) for a in np.arange(k)*2*pi/k]);z.mete(P,np.array(col),rig(b,k+1),[[0,1+i,1+(i+1)%k] for i in range(k)])

hd=V[[i for i in set(src) if V[i,1]>.70]]
def anillo(y,sep,k=26):
    z=hd[abs(hd[:,1]-y)<.022];c=np.array([0,y,z[:,2].mean()]);o=[]
    for a in np.arange(k)*2*pi/k:
        d=np.array([sin(a),0,cos(a)]);o.append(c+d*(max((z-c)@d)+sep))
    return np.array(o),c
def tocado(z,guerrero):
    A,c=anillo(.782,.012)
    for y,r,col in((-.014,.010,ROJO),(.004,.012,CREMA if not guerrero else JADE),(.022,.009,ROJO)):
        P,I=tubo(A+[0,y,0],r,6,True);z.mete(P,np.array(col),rig('head',len(P)),I)
    P,I=tubo([c+[0,.0,A[0][2]-c[2]+.004],c+[0,.0,A[0][2]-c[2]+.022]],[.026,.022],10);z.mete(P,np.array(JADE),rig('head',len(P)),I);disco(z,c+[0,0,A[0][2]-c[2]+.021],[0,0,1],.022,JADE);disco(z,c+[0,0,A[0][2]-c[2]+.0225],[0,0,1],.010,AMAR)
    def pon(o,d,L,an,cols):
        P,I=pluma(np.array(o),d,[1,0,0] if abs(d[0])<.9 else [0,1,0],L,an);z.mete(P,np.repeat(np.array(cols),3,0),rig('head',len(P)),I)
    if guerrero:
        for i,a in enumerate(np.linspace(-1.25,1.25,15)):pon(c+[sin(a)*.085,-.005+.03*cos(a),-.02],[sin(a),cos(a)*.95,-.30],.30+.10*cos(a),.021,[VERDE,VERDE,(.01,.20,.10),(.01,.19,.12),(.02,.22,.2)])
        for a in np.linspace(-1.2,1.2,11):pon(c+[sin(a)*.085,-.005+.03*cos(a),.03],[sin(a),cos(a),-.10],.125,.017,[ROJO,ROJO,AMAR,AMAR,CREMA])
    else:
        for a,L,col in((-.28,.17,ROJO),(0,.22,VERDE),(.28,.17,AZUL)):pon(c+[sin(a)*.05,.02,-.075],[sin(a),.92,-.42],L,.017,[col]*4+[CREMA])
def orejas(z):
    for s in(-1,1):
        q=hd[(hd[:,1]>.66)&(hd[:,1]<.72)] if False else V[[i for i in set(src) if .64<V[i,1]<.70]]
        o=q[np.argmax(q[:,0]*s)];P,I=tubo([o+[s*.0,-.004,0],o+[s*.014,-.004,.002]],[.019,.021],12);z.mete(P,np.array(JADE),rig('head',len(P)),I)
        n=len(P);z.mete(np.vstack([P[12:],P[12:].mean(0)]),np.array(CREMA),rig('head',13),[[i,(i+1)%12,12] for i in range(12)])
def dama(z):
    # cabello largo y suelto, huipil blanco con bordados y enagua hasta el tobillo
    recorte(z,'helper-hair',lambda p:p[1]>.12 and not(p[2]>.045 and p[1]<.79) and not(p[2]>-.005 and p[1]<.60),.004,lambda p:np.array(NEGRO)*(1+.8*np.random.rand()))
    recorte(z,'helper-skirt',lambda p:-.72<p[1]<.10,.021,lambda p:np.array(ROJO if p[1]<-.66 or p[1]>.03 else AMAR if p[1]<-.635 else TURQ if p[1]<-.58 else CLARO))
    def bor(p):
        y=p[1]
        if y>.455:return np.array(ROJO)
        if y>.425:return np.array(AMAR)
        if y>.385:return np.array(TURQ)
        return np.array(ROJO if abs(p[0])<.045 and int(y/.022)%2 else CLARO)
    recorte(z,'helper-tights',lambda p:.05<p[1]<.525 and abs(p[0])<.235 and not(p[1]>.49 and abs(p[0])<.055),.018,bor)
CEJA=None  # color de las cejas; None = negras
def ropa(tipo):
    z=Pieza();gu=tipo=='guerrero'
    if tipo=='dama':dama(z)
    if tipo!='dama':recorte(z,'helper-hair',lambda p:p[1]>(.40 if gu else .47) and not(p[2]>.045 and p[1]<.80) and not(p[2]>-.005 and p[1]<.60),.004,lambda p:np.array(NEGRO)*(1+.8*np.random.rand()))
    banda=lambda y0,y1,c1,c2:(lambda p:np.array(c1 if (p[1]-y0)/(y1-y0)>.72 else c2))
    recorte(z,'helper-tights',lambda p:-.085<p[1]<.115 and abs(p[0])<.24,.010,banda(-.085,.115,ROJO,CREMA))
    # faldón de atrás y de adelante (solo de pie)
    if gu:
        recorte(z,'helper-tights',lambda p:.06<p[1]<.535 and abs(p[0])<.172 and not(p[1]>.50 and abs(p[0])<.06),.020,
            lambda p:np.array(CREMA)*.95 if .10<p[1]<.50 else np.array(ROJO),True)
    # collar de cuentas sobre los hombros
    q=np.array([i for i in set(src) if .38<V[i,1]<.57 and np.hypot(V[i,0],V[i,2]-.005)<.21 and W[i,CAB].sum()<.15]);Q=V[q]
    for k,(rr,col) in enumerate(((.078,JADE),(.094,AMAR if gu else CREMA),(.110,JADE),(.127,ROJO if gu else JADE),(.144,JADE))[:5 if gu else 3]):
        A=[];Wd=[]
        for a in np.arange(40)*2*pi/40:
            x,zz=sin(a)*rr*1.12,.004+cos(a)*rr;d=np.hypot(Q[:,0]-x,Q[:,2]-zz);w=np.exp(-(d/.012)**2)*(Q[:,1]>.40)+1e-12;w*=1/(1+np.exp(-(Q[:,1]-np.max(Q[d<max(.018,d.min()+.004),1])+.03)*200));w/=w.sum()
            A.append([x,w@Q[:,1]+(.040 if gu else .008),zz]);Wd.append(w@W[q])
        P,I=tubo(np.array(A),.0085,6,True);C=np.repeat(np.array([col if i%4 else CREMA for i in range(40)]),6,0);z.mete(P,C,np.repeat(np.array(Wd),6,0),I)
    if tipo=='jugador':
        # yugo: cinturón grueso de madera y cuero para pegarle a la pelota, y rodilleras
        A=np.arange(36)*2*pi/36;h0=V[[i for i in set(src) if abs(V[i,1]-.03)<.05 and abs(V[i,0])<.24]];cz=h0[:,2].mean()
        for y,r,sep,col in((.03,.042,.014,CUERO),(.074,.012,.032,CREMA),(-.014,.012,.032,CREMA)):
            P,I=tubo([[sin(a)*(h0[:,0].max()+sep),y,cz+cos(a)*((h0[:,2].max()-h0[:,2].min())/2+sep)] for a in A],r,10,True);z.mete(P,np.array(col),rig('root',len(P)),I)
        recorte(z,'helper-skirt',lambda p:-.22<p[1]<.02,.004,lambda p:np.array(ROJO if p[1]<-.17 else CREMA))
        for s in 'LR':
            c=J(f'lowerleg01.{s}');recorte(z,'body',lambda p:abs(p[1]-c[1])<.065 and p[0]*c[0]>0,.016,lambda p:np.array(CUERO))
    if tipo=='sabio':
        # túnica blanca con orilla azul y falda larga
        recorte(z,'helper-tights',lambda p:.02<p[1]<.535 and abs(p[0])<.185 and not(p[1]>.50 and abs(p[0])<.06),.014,lambda p:np.array(CLARO) if .07<p[1]<.49 else np.array(AZUL))
        recorte(z,'helper-skirt',lambda p:-.62<p[1]<.10,.010,lambda p:np.array(AZUL if p[1]<-.55 else ROJO if p[1]<-.525 else CLARO))
    if gu:
        # taparrabo largo con fleco, adelante y atras
        recorte(z,'helper-skirt',lambda p:-.235<p[1]<.10,.004,lambda p:np.array(ROJO if p[1]<-.17 else CREMA if p[1]>-.13 else AZUL))
        for sg in(1,-1):
            zz=np.linspace(.115,-.42,12);P=np.array([[x,y,(.158 if sg>0 else -.128)+sg*.012*(x*x<.002)] for y in zz for x in(-.085,-.03,.03,.085)]);I=[]
            for i in range(11):
                for j in range(3):a=i*4+j;I+=[[a,a+4,a+1],[a+1,a+4,a+5]]
            C=np.array([ROJO if y<-.36 or .02<(y%.14)<.05 else (AMAR if .05<=(y%.14)<.065 else CREMA) for y in zz for _ in range(4)]);z.mete(P,C,rig('root',len(P)),I)
    for s in 'LR':
        for b,c,u0,u1,col in((f'lowerarm02.{s}',f'wrist.{s}',.35,.92,ROJO),(f'upperarm02.{s}',f'lowerarm01.{s}',.12,.34,JADE),(f'lowerleg02.{s}',f'foot.{s}',.45,.85,ROJO)):
            a,d=J(b),J(c)-J(b);L2=d@d
            recorte(z,'body',lambda p:u0<(p-a)@d/L2<u1 and np.linalg.norm(p-a-d*((p-a)@d/L2))<.085 and p[0]*a[0]>0,.006,lambda p:np.array(col))
    for s in 'lr':
        ids=sorted({c[0] for f in F[f'helper-{s}-eye'] for c in f});c=V[ids].mean(0)
        recorte(z,f'helper-{s}-eye',lambda p:True,-.0004,lambda p:np.array((.60,.56,.50)))
        e=V[ids];fr=c*0+c;fr[2]=e[:,2].max()+.0004;disco(z,fr,[0,0,1],.0062,(.05,.02,.01));disco(z,fr+[0,0,.0003],[0,0,1],.0032,(.004,.003,.003))
        sg=1 if s=='l' else -1;cr=V[[i for i in set(src) if .70<V[i,1]<.78 and V[i,2]>.05]];pp=[]
        for x,y in((.012,c[1]+.0195),(.022,c[1]+.0245),(.034,c[1]+.0255),(.045,c[1]+.0200)):
            q=cr[np.argsort((cr[:,0]-sg*x)**2+(cr[:,1]-y)**2)[:4]];pp.append([sg*x,y,q[:,2].mean()+.0008])
        P,I=tubo(pp,[.0016,.0026,.0024,.0008],5);z.mete(P,np.array(CEJA or NEGRO),rig('head',len(P)),I)
    orejas(z);tocado(z,gu)
    return z
# ---------- esqueleto ----------
def rot(eje,a):
    x,y,z=nrm(np.array(eje,float));c,s=cos(a),sin(a);K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)*c+s*K+(1-c)*np.outer((x,y,z),(x,y,z))
marco=lambda a,b:np.stack([nrm(a),nrm(np.cross(np.cross(a,b),a)),nrm(np.cross(a,b))],1)
class Pose:
    def __init__(s,raiz=(0,0,0),giro=np.eye(3)):s.G={'root':giro};s.raiz=np.array(raiz,float)
    def fk(s):
        G=np.zeros((len(B),3,3));P=np.zeros((len(B),3))
        for i,b in enumerate(B):
            p=pad[i];G[i]=s.G.get(b,G[p] if p>=0 else np.eye(3));P[i]=H[0]+s.raiz if p<0 else P[p]+G[p]@(H[i]-H[p])
        s.g,s.p=G,P;return s
    def en(s,b):return s.p[ix[b]]
    def columna(s,R1,R2,Rc):
        # cadera→pecho repartido, cabeza aparte
        g=s.G['root']
        for k,u in(('spine05',.15),('spine04',.35),('spine03',.6),('spine02',.8),('spine01',1)):s.G[k]=mezcla(g,R1,u) if u<1 else R1
        s.G['neck01']=mezcla(R1,Rc,.4);s.G['head']=Rc;s.G['neck03']=mezcla(R1,Rc,.8);s.fk()
    def pierna(s,l,meta,polo,pie=None):
        a,m,f='upperleg01.'+l,'lowerleg01.'+l,'foot.'+l;s.fk();h=s.en(a);u0,l0=H[ix[m]]-H[ix[a]],H[ix[f]]-H[ix[m]]
        k,t=dos(h,np.array(meta,float),np.linalg.norm(u0),np.linalg.norm(l0),np.array(polo,float))
        z0=np.array([0,0,1.]);pl=np.array(polo,float)
        s.G[a]=marco(k-h,pl)@marco(u0,z0).T;s.G[m]=marco(t-k,pl)@marco(l0,z0).T;s.G[f]=pie if pie is not None else s.G['root'];s.fk()
    def brazo(s,l,agarre,polo,barra,dedos=1.0,recto=None):
        a,m,w='upperarm01.'+l,'lowerarm01.'+l,'wrist.'+l;s.fk();h=s.en(a);u0,l0=H[ix[m]]-H[ix[a]],H[ix[w]]-H[ix[m]]
        nud=H[ix['finger5-1.'+l]]-H[ix['finger2-1.'+l]];ded=H[ix['finger3-1.'+l]]-H[ix[w]];palma=np.cross(nud,ded)*(1 if l=='L' else -1);palma=nrm(palma)
        if (H[ix['finger3-3.'+l]]-H[ix['finger3-1.'+l]]-.0*ded)@palma<0:palma=-palma
        centro=H[ix['finger3-1.'+l]]-H[ix[w]]+palma*.026-nrm(ded)*.004
        agarre=np.array(agarre,float);wr=agarre.copy();n0=np.cross(u0,l0);barra=np.array(barra,float)
        for _ in range(4):
            k,t=dos(h,wr,np.linalg.norm(u0),np.linalg.norm(l0),np.array(polo,float));fd=t-k
            f=nrm(fd-barra*(fd@barra)/(barra@barra)) if abs(nrm(fd)@nrm(barra))<.97 else nrm(np.cross(barra,polo))
            Rm=marco(barra,f)@marco(nud,ded).T if (barra is not None) else None
            wr=agarre-Rm@centro
        n=np.cross(k-h,t-k);n=n if np.linalg.norm(n)>1e-6 else np.cross(k-h,polo)
        s.G[a]=marco(k-h,np.cross(n,k-h))@marco(u0,np.cross(n0,u0)).T;s.G[m]=marco(t-k,np.cross(n,t-k))@marco(l0,np.cross(n0,l0)).T;s.G[w]=Rm
        ej=nrm(np.cross(ded,palma))
        for d in range(1,6):
            acc=0
            for j in(1,2,3):
                acc+=(.95 if d>1 else .42)*dedos*(1 if j<3 else .7)
                e=ej if d>1 else nrm(ded+.6*palma)*(1 if np.cross(ded,palma)@nud*0==0 else 1)
                s.G[f'finger{d}-{j}.{l}']=Rm@rot(e,acc if d>1 else 0)
        s.fk();return t
def mezcla(A,Bm,u):
    M=A.T@Bm;a=np.arccos(np.clip((np.trace(M)-1)/2,-1,1))
    if a<1e-5:return A
    e=np.array([M[2,1]-M[1,2],M[0,2]-M[2,0],M[1,0]-M[0,1]]);return A@rot(e,a*u)
def dos(h,t,a,b,polo):
    d=t-h;L=np.linalg.norm(d);M=(a+b)*.995
    if L>M:t=h+d*M/L;d=t-h;L=M
    d=d/L;x=(a*a-b*b+L*L)/(2*L);y=np.sqrt(max(a*a-x*x,0));q=polo-d*(polo@d);return h+d*x+nrm(q)*y,t
RX=lambda a:rot((1,0,0),a);RY=lambda a:rot((0,1,0),a);RZ=lambda a:rot((0,0,1),a)
def piel(P,X,w):
    M=np.concatenate([P.g,(P.p-np.einsum('bij,bj->bi',P.g,H))[:,:,None]],2).reshape(len(B),12);m=(w@M).reshape(-1,3,4)
    return np.einsum('nij,nj->ni',m[:,:,:3],X)+m[:,:,3]
sm=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
def interp(t,K):
    # K: [(t,vec)] cíclico, suave (Catmull-Rom)
    n=len(K);ts=[k[0] for k in K];v=[np.array(k[1],float) for k in K];t%=1
    i=max([j for j in range(n) if ts[j]<=t] or [n-1]);t0=ts[i];t1=ts[(i+1)%n]+(1 if i==n-1 else 0);t=t+1 if t<t0 else t;u=(t-t0)/(t1-t0)
    p0,p1,p2,p3=v[i-1],v[i],v[(i+1)%n],v[(i+2)%n];return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u**3)
# ---------- utilería que cambia en cada cuadro ----------
def varilla(a,b,r0,r1,col,k=6,n=2):
    P,I=tubo([a+(b-a)*i/(n-1) for i in range(n)],np.linspace(r0,r1,n),k);return P,np.broadcast_to(col,(len(P),3)),np.array(I)
def junta(L):
    P=[];C=[];I=[];n=0
    for p,c,i in L:P.append(p);C.append(c);I.append(np.array(i)+n);n+=len(p)
    return np.vstack(P),np.vstack(C),np.vstack(I)
def remo(T_,B_,cara):
    d=nrm(B_-T_);z=varilla(T_-d*.05,B_+d*.42,.014,.015,MAD,7)
    puño=varilla(T_-d*.05-nrm(cara)*.0+np.cross(d,cara)*.05,T_-d*.05-np.cross(d,cara)*.05,.015,.015,MAD,6)
    o=B_+d*.38;l=nrm(np.cross(d,cara));f=np.cross(l,d);P=[];I=[]
    for u,w in((0,.018),(.10,.075),(.28,.095),(.42,.085),(.50,.035)):
        for q,e in((-1,0),(0,.012),(1,0),(0,-.012)):P.append(o+d*u+l*w*q+f*e)
    for i in range(4):
        for j in range(4):a,b=i*4+j,i*4+(j+1)%4;I+=[[a,b,a+4],[b,b+4,a+4]]
    C=np.tile(np.array(MAD)*1.5,(20,1));C[12:]=ROJO
    return junta([z,puño,(np.array(P),C,I)])
def arco(M,S,dirf,arriba,flecha):
    # M mano del arco, S mano de la cuerda (o reposo), dirf hacia el blanco
    tens=np.clip(((M-S)@dirf-.17)/.5,0,1);pts=[]
    for u in np.linspace(-1,1,17):pts.append(M+arriba*u*(.68-.09*tens)-dirf*((.13+.17*tens)*u*u-.02*(1-u*u)))
    P,I=tubo(pts,np.array([.006+.010*(1-abs(u)**2) for u in np.linspace(-1,1,17)]),6);L=[(P,np.broadcast_to(MAD,(len(P),3)),I)]
    z,I=tubo(pts[7:10],.017,6);L.append((z,np.broadcast_to(ROJO,(len(z),3)),I))
    c=S if tens>0.001 else (pts[0]+pts[-1])/2
    L+=[varilla(pts[0],c,.0025,.0025,CREMA,4),varilla(pts[-1],c,.0025,.0025,CREMA,4)]
    k=1. if flecha else 0.
    a,b=c,c+nrm(M+arriba*.02-c)*.82;L.append(varilla(a,a+(b-a)*k,.005*k,.005*k,(.5,.36,.16),5));L.append(varilla(a+(b-a)*k,a+(b-a)*1.07*k if k else a,.016*k,.0005,PIEDRA,4))
    l=nrm(np.cross(dirf,arriba))
    for e in(l,arriba,-l):
        o=a+(b-a)*.04;P=np.array([o,o+e*.028*k,o+(b-a)*.13*k+e*.024*k,o+(b-a)*.17*k]);L.append((P,np.broadcast_to(ROJO if e is l else CREMA,(4,3)),[[0,1,2],[0,2,3]]))
    return junta(L)
def lanza(a,d,L=2.1):
    d=nrm(d);z=[varilla(a-d*L*.45,a+d*L*.5,.013,.012,MAD,7)];p=a+d*L*.5
    l=nrm(np.cross(d,[.2,.1,1]));f=np.cross(d,l);P=[p-d*.03-l*.012,p+l*0+d*.06-l*.036,p+d*.24,p+d*.06+l*.036,p-d*.03+l*.012,p+d*.07+f*.012,p+d*.07-f*.012]
    z.append((np.array(P),np.broadcast_to(PIEDRA,(7,3)),[[0,1,5],[1,2,5],[2,3,5],[3,4,5],[4,0,5],[1,0,6],[2,1,6],[3,2,6],[4,3,6],[0,4,6]]))
    for k in(0,.02,.04):z.append(varilla(p-d*(.03+k),p-d*(.045+k),.019,.019,ROJO if k!=.02 else CREMA,7))
    for a_ in np.arange(6)*pi/3:
        P,I=pluma(p-d*.07,-d+.55*(cos(a_)*l+sin(a_)*f),l+f*.3,.13,.012);z.append((P,np.broadcast_to(ROJO if a_%2<1 else AMAR,(15,3)),I))
    return junta(z)
def escudo(c,n,arr,r=.27):
    n=nrm(n);u=nrm(np.cross(arr,n));v=np.cross(n,u);k=28;P=[c+n*.03];C=[JADE];I=[]
    for j,(q,col,h) in enumerate(((.22,JADE,.03),(.26,CREMA,.028),(.52,CREMA,.022),(.56,ROJO,.02),(.86,ROJO,.006),(.9,AMAR,.004),(1,MAD,0),(1,MAD,-.02))):
        for i in range(k):
            a=i*2*pi/k;co=np.array(col) if not(col==CREMA and i%7<3) else np.array(AZUL);co=np.array(AMAR) if q in(.86,) and i%4<2 else co
            P.append(c+n*h+r*q*(cos(a)*u+sin(a)*v));C.append(co)
            if j:x,y=1+(j-1)*k+i,1+(j-1)*k+(i+1)%k;I+=[[x,x+k,y],[y,x+k,y+k]]
            else:I.append([0,1+i,1+(i+1)%k])
    L=[(np.array(P),np.array(C),I)]
    b=len(P)
    for i in range(20):
        a=pi+.15+(pi-.3)*i/19;q=cos(a)*u+sin(a)*v;X,Y=pluma(c+q*r*.96-n*.012,q*.5+np.array([0,-1,0]),u,.17,.024);L.append((X,np.repeat(np.array([VERDE,VERDE,VERDE,AMAR,CREMA]),3,0),Y))
    P0=c-n*.02;L.append((np.array([P0]+[P0+r*(cos(a)*u+sin(a)*v) for a in np.arange(k)*2*pi/k]),np.broadcast_to(MAD,(k+1,3)),[[0,1+(i+1)%k,1+i] for i in range(k)]))
    return junta(L)
# ---------- movimientos ----------
YH=H[ix['upperleg01.L']][1]
def rema(u):
    # de rodillas, remo por el lado izquierdo (+x); y=0 es el piso de la canoa
    f=u*2*pi;hinc=.30+.17*cos(f-.5);tor=.30*sin(f+1.1)
    P=Pose((0,-SUELO*0-H[0][1]+.40,0),RX(.10+.05*cos(f-.5)));ch=RY(-tor)@RX(hinc);P.columna(ch,None,RY(-tor*.2)@RX(.10+.06*cos(f)))
    for l,s in(('L',1),('R',-1)):
        a=P.en('upperleg01.'+l);k=np.array([s*.16,.07,.42]);P.pierna(l,[s*.13,.08,.02],[s*.12,.5,1],RX(1.15))
    y=.62
    B_=interp(u,[(0,(.40,.54,.66)),(.12,(.41,.42,.60)),(.30,(.42,.40,.33)),(.45,(.43,.48,.12)),(.60,(.46,.70,.20)),(.80,(.45,.76,.48))])
    T_=interp(u,[(0,(.18,1.06,.34)),(.12,(.20,1.00,.42)),(.30,(.22,.90,.52)),(.45,(.22,.86,.50)),(.60,(.08,.98,.38)),(.80,(.04,1.10,.30))])
    d=nrm(B_-T_);P.brazo('L',B_,(.7,-.5,-.6),d,1);P.brazo('R',T_,(-1,-.1,-.3),d,1)
    return P,remo(T_,B_,np.array([0,0,1.])-d*d[2])
def flecha(u):
    # de lado: el hombro izquierdo apunta a +z; suelta en u=.55
    tira=sm((u-.18)/.30) if u<.55 else 0;sube=sm(u/.18)*(1-sm((u-.68)/.2));carga=sm((u-.80)/.1)*(1-sm((u-.94)/.06))
    g=RY(-1.15);P=Pose((0,-SUELO-.035,0),g);pit=.28*sube
    ch=RY(-1.25-.12*tira)@RZ(0)@RX(.03);ch=rot((1,0,0),-pit*.55)@ch;P.columna(ch,None,RY(-.12*sube-.5*(1-sube))@RX(-pit*.6+.12*(1-sube)))
    P.pierna('L',[.02,.07,.27],[.35,0,1],RY(-.45));P.pierna('R',[-.10,.07,-.27],[-1,0,.35],RY(-1.35))
    q=P.en('upperarm01.L');dirf=nrm(np.array([0,sin(pit),cos(pit)]));baj=nrm(np.array([-.15,-.75,.55]));dirb=nrm(dirf*sube+baj*(1-sube))
    M=q+dirb*(.60-.03*(1-sube));arr=nrm(np.cross(np.cross(dirf,[.10,1,0]),dirf));arrb=nrm(arr*sube+nrm(np.array([-.2,.75,.55]))*(1-sube));arrb=nrm(arrb-dirb*0)
    df=nrm(np.cross(np.cross(arrb,dirb),arrb))
    desc=M-df*.17;ancla=M-dirf*.60+np.array([-.012,-.02,0]);cad=np.array([-.24,.95,.02]);aljaba=P.en('upperarm01.R')+np.array([-.10,.24,-.10])
    if u<.18:S=cad*0+desc*1
    elif u<.55:S=desc+(ancla-desc)*tira
    else:
        a=ancla+np.array([-.05,.0,-.10]);x=sm((u-.55)/.07);S=ancla+(a-ancla)*x;x=sm((u-.68)/.13);S=S+(aljaba-S)*x;x=sm((u-.86)/.14);S=S+(desc-S)*x
    P.brazo('L',M,(1,-.5,0),-arrb,1);P.brazo('R',S,(-1,.15+.3*tira,-.6),-arrb,.75)
    con=.02<u<.55 or u>.985 or u<=.02;enc=desc if (u>=.55 and u<.97) else S
    return P,arco(M,enc,df,arrb,con)
def marcha(u):
    f=u*2*pi;P=Pose((0,-SUELO-.03+.018*cos(2*f),0),RY(.10*sin(f))@RX(.03));P.columna(RY(-.16*sin(f))@RX(.07),None,RX(.0))
    for l,s in(('L',1),('R',-1)):
        c=(u+(0 if s>0 else .5))%1
        if c<.6:z=.36-.72*c/.6;y=.0;p=.0 if c<.42 else (c-.42)/.18*.55;p=-.28*(1-c/.08) if c<.08 else p
        else:x=(c-.6)/.4;z=-.36+.72*sm(x);y=.13*sin(pi*x);p=.55*(1-x)**1.0-.28*x
        P.pierna(l,[s*.085,.072+y+max(p,0)*.10,z],[s*.12,.2,1],RX(p)@RY(s*.08))
    M=np.array([-.30,1.12,.24+.03*sin(f)]);d=nrm(np.array([-.04,1,.10]));P.brazo('R',M,(-1,-.6,-.6),-d,1)
    E=np.array([.30,1.06+.012*cos(2*f),.20-.04*sin(f)]);P.brazo('L',E,(1,-.7,-.4),np.array([0,0,1.]),1)
    return P,junta([lanza(M,d),escudo(E+np.array([.05,.0,.02]),np.array([.9,.02,.42]),np.array([0,1.,0]))])
def guardia(u):
    f=u*2*pi;b=sin(f);P=Pose((.012*sin(f),-SUELO-.012,0),RY(.12));P.columna(RY(.05)@RX(.015*b),None,RY(.28*sin(f))@RX(.03*cos(f)))
    P.pierna('L',[.13,.073,.09],[.25,.2,1],RY(.35));P.pierna('R',[-.12,.073,-.06],[-.3,.2,1],RY(-.4))
    M=np.array([-.34,1.18+.004*b,.20]);P.brazo('R',M,(-1,-.7,-.5),(0,-1,0),1);E=np.array([.27,1.05+.006*b,.22]);P.brazo('L',E,(1,-.7,-.4),(0,0,1.),1)
    return P,junta([lanza(M,np.array([0,1.,.02])),escudo(E+np.array([.03,0,.05]),np.array([.5,.02,.86]),np.array([0,1.,0]))])
def nada(u):
    # crol: cuerpo acostado hacia +z, y=0 es el agua
    f=u*2*pi;ro=.45*sin(f);g=RZ(-ro*.6)@RX(1.42);P=Pose((0,-H[0][1]-.10,0),g);P.columna(RZ(-ro)@RX(1.36),None,RZ(-ro*.5)@RY(.5*max(0,sin(f)))@RX(.95))
    for l,s in(('L',1),('R',-1)):
        a=P.en('upperleg01.'+l);P.pierna(l,a+np.array([s*.03,.02+.12*sin(3*f+(0 if s>0 else pi)),-.85]),[0,-1,-.2],g@RX(.9))
        c=u+(0 if s>0 else .5);h=P.en('upperarm01.'+l);q=interp(c,[(0,(.02,-.05,.62)),(.18,(.05,-.32,.42)),(.36,(.02,-.45,.02)),(.52,(.10,-.10,-.42)),(.66,(.24,.26,-.20)),(.82,(.18,.30,.30))])
        P.brazo(l,h+np.array([q[0]*s,q[1],q[2]]),(s*.8,1 if c%1>.5 else .3,0),np.array([s*1.,0,0.05]),.12)
    return P,None
def bulto(c,g,w=.21,h=.30,d=.15):
    # carga envuelta en petate sobre un armazón de palos (cacaxtle), amarrada con mecate
    k,N=20,11;P=[];C=[];I=[]
    for j in range(N):
        y=-1+2*j/(N-1);r=(1-abs(y)**4)**.25 if abs(y)<1 else .0
        for i in range(k):
            a=i*2*pi/k;x,z=cos(a),sin(a);e=(abs(x)**3+abs(z)**3)**(-1/3);am=.93 if j in(3,7) else 1
            P.append(c+g@np.array([w*x*e*r*am,h*y,d*z*e*r*am]));C.append(MAD if j in(3,7) else np.array(CREMA)*(.80 if (i+j)%2 else .62)*np.array([1,.86,.60]))
            if j:a0,b0=(j-1)*k+i,(j-1)*k+(i+1)%k;I+=[[a0,a0+k,b0],[b0,a0+k,b0+k]]
    z=[(np.array(P),np.array(C),I)]
    for s in(-1,1):z.append(varilla(c+g@np.array([s*.17,-.48,.17]),c+g@np.array([s*.17,.42,.17]),.014,.012,MAD,7))
    for y in(-.40,.0,.36):z.append(varilla(c+g@np.array([-.2,y,.18]),c+g@np.array([.2,y,.18]),.011,.011,MAD,6))
    return z
def carga(u):
    # cargador: el bulto va a la espalda y cuelga de la frente con el mecapal
    f=u*2*pi;P=Pose((0,-SUELO-.045+.016*cos(2*f),0),RY(.09*sin(f))@RX(.12));P.columna(RY(-.08*sin(f))@RX(.34),None,RX(.16))
    for l,s in(('L',1),('R',-1)):
        c=(u+(0 if s>0 else .5))%1
        if c<.6:z=.30-.60*c/.6;y=.0;p=.0 if c<.42 else (c-.42)/.18*.5;p=-.25*(1-c/.08) if c<.08 else p
        else:x=(c-.6)/.4;z=-.30+.60*sm(x);y=.11*sin(pi*x);p=.5*(1-x)-.25*x
        P.pierna(l,[s*.09,.072+y+max(p,0)*.10,z],[s*.12,.2,1],RX(p)@RY(s*.08))
    n=P.en('neck01');g=RY(-.04*sin(f))@RX(.30);c=n+g@np.array([0,-.24,-.36]);h=P.en('head');z=bulto(c,g);fr=h+np.array([0,.115,.115])
    for s in(1,-1):
        si=h+np.array([s*.088,.10,.02]);ab=c+g@np.array([s*.17,.20,.17]);z+=[varilla(fr+np.array([s*.035,0,0]),si,.011,.011,ROJO,6),varilla(si,ab,.010,.009,CREMA,6)]
        m=h+np.array([s*.135,.03,.03]);P.brazo('L' if s>0 else 'R',m,(s*1,-1,.5),(0,.5,-1.),1)
    z.append(varilla(fr-np.array([.036,0,0]),fr+np.array([.036,0,0]),.012,.012,ROJO,6))
    return P,junta(z)
def pelota(u):
    # golpe de cadera: baja, gira y pega con el lado izquierdo hacia +z en u=.50
    baja=sm((u-.12)/.26)*(1-sm((u-.58)/.32));go=sm((u-.40)/.10)*(1-sm((u-.58)/.30));b=sin(u*2*pi)
    g=rot((1,0,0),-.30*go)@RY(-.35-1.15*go);P=Pose((0,-SUELO-.09-.17*baja,-.05+.20*go),g)
    P.columna(rot((1,0,0),-.42*go+.10*baja)@RY(-.30-.75*go)@RX(.20*(1-go)),None,RY(-.10-.25*go)@RX(-.05))
    P.pierna('L',[.17,.072,.27],[.7,0,1],RY(.25));P.pierna('R',[-.19,.072,-.27],[-1,0,.6],RY(-.9))
    a,c=P.en('upperarm01.L'),P.en('upperarm01.R')
    P.brazo('L',a+np.array([.30,.05+.22*go+.02*b,.30-.16*go]),(1,-1,-.3),(0,.3,1.),.45);P.brazo('R',c+np.array([-.36,-.02+.20*go,.14-.22*go]),(-1,-1,-.3),(0,.3,1.),.45)
    return P,None
def observa(u):
    # señala el cielo y sigue el astro con la mirada
    f=u*2*pi;P=Pose((.010*sin(f),-SUELO-.012,0),RY(-.10));P.columna(RY(-.12)@RX(-.10+.015*cos(f)),None,RY(-.22+.10*sin(f))@RX(-.52+.03*cos(f)))
    P.pierna('L',[.12,.073,.06],[.25,.2,1],RY(.3));P.pierna('R',[-.12,.073,-.05],[-.3,.2,1],RY(-.35))
    c=P.en('upperarm01.R');M=c+nrm(np.array([-.22+.06*sin(f),.78+.03*cos(f),.60]))*.545;P.brazo('R',M,(-1,-.4,-.3),(1,0,.2),.30)
    P.brazo('L',P.en('upperarm01.L')+np.array([.10,-.50,.10]),(1,-.2,-.6),(0,.2,1.),.30)
    return P,None
def escriba(u):
    # sentado con las piernas cruzadas, pinta un códice sobre una losa baja
    f=u*2*pi;P=Pose((0,-H[0][1]+.135,-.02),RX(.10));P.columna(RY(-.10)@RX(.40+.015*sin(f)),None,RY(-.10+.05*sin(f))@RX(.62))
    P.pierna('L',[-.17,.085,.27],[1,.45,.9],RZ(-1.1)@RX(.9));P.pierna('R',[.17,.075,.33],[-1,.45,.9],RZ(1.1)@RX(.9))
    m=np.array([-.10+.10*sin(f),.40+.012*sin(3*f),.50+.03*cos(2*f)]);d=nrm(np.array([-.25,1,-.35]));P.brazo('R',m,(-1,-.5,-.3),-d,.8)
    P.brazo('L',np.array([.27,.345,.47]),(1,-.4,-.3),(1,0,.3),.35)
    z=[varilla(m-d*.095,m+d*.16,.004,.007,MAD,6),varilla(m-d*.125,m-d*.09,.0012,.006,NEGRO,6)]
    c=np.array([0,.14,.56]);L=[c+np.array([x*.40,y*.14,k*.19]) for x in(-1,1) for y in(-1,1) for k in(-1,1)]
    z.append((np.array(L),np.broadcast_to((.46,.42,.35),(8,3)),[[0,1,3],[0,3,2],[4,6,7],[4,7,5],[2,3,7],[2,7,6],[0,4,5],[0,5,1],[1,5,7],[1,7,3],[0,2,6],[0,6,4]]))
    for i in range(7):
        x=-.35+i*.1;a,b=.283+.012*(i%2),.283+.012*((i+1)%2);z.append((np.array([[x,a,.41],[x+.1,b,.41],[x+.1,b,.71],[x,a,.71]]),np.broadcast_to(CLARO,(4,3)),[[0,1,2],[0,2,3]]))
        for j in range(4):
            y0=.43+j*.068;h=max(a,b)+.004;z.append((np.array([[x+.02,h,y0],[x+.08,h,y0],[x+.08,h,y0+.045],[x+.02,h,y0+.045]]),np.broadcast_to((ROJO,AZUL,NEGRO,JADE)[(i*3+j)%4],(4,3)),[[0,1,2],[0,2,3]]))
    return P,junta(z)
def vaso(c,eje,r=.062,h=.17,col=BARRO,lleno=None):
    e=nrm(np.array(eje,float));z=[]
    for a0,a1,k in((-.5,-.32,col),(-.32,-.22,NEGRO),(-.22,.22,CREMA),(.22,.32,NEGRO),(.32,.5,col)):z.append(varilla(c+e*h*a0,c+e*h*a1,r,r,k,16))
    P=varilla(c+e*h*(-.5),c+e*h*(-.499),.001,r,col,16);z.append(P)
    z.append(varilla(c+e*h*.5,c+e*h*(.499 if lleno is None else .40),r,.0005,NEGRO if lleno is None else lleno,16));return z
def vierte(u):
    # echa el chocolate de un vaso alto a otro en el suelo, para sacarle espuma
    f=u*2*pi;P=Pose((0,-SUELO-.012,0),RX(.03));P.columna(RX(.10+.01*sin(f)),None,RX(.50))
    P.pierna('L',[.12,.073,.05],[.25,.2,1],RY(.25));P.pierna('R',[-.12,.073,-.04],[-.3,.2,1],RY(-.3))
    c=np.array([0,1.30+.018*sin(f),.40]);e=nrm(np.array([0,-.36,.93]));z=vaso(c,e)
    for l,s in(('L',1),('R',-1)):P.brazo(l,c+np.array([s*.085,0,-.01]),(s,-.6,-.2),np.array([0,-.36,.93])*1.0,.55)
    boca=c+e*.085+np.array([0,-.052,0]);fin=np.array([0,.40,.62]);pts=[]
    for i in range(15):
        k=i/14;pts.append([.004*sin(9*k+3*f),boca[1]+(fin[1]-boca[1])*k**1.35,boca[2]+(fin[2]-boca[2])*(1-(1-k)**1.9)])
    q,I=tubo(pts,[.017-.007*(i/14)+.002*sin(i*2.1-6*f) for i in range(15)],8);z.append((q,np.broadcast_to((.25,.10,.045),(len(q),3)),I))
    z+=vaso(np.array([0,.27,.62]),(0,1,0),.115,.34,BARRO,(.42,.22,.12))
    for i in range(26):
        a=i*2.4;r=.10*((i+.5)/26)**.5;p=np.array([r*cos(a),.425+.012*sin(f*2+i),.62+r*sin(a)]);h=.016+.008*((i*7)%5)/5;z.append((np.array([p+[h,0,0],p+[0,0,h],p-[h,0,0],p-[0,0,h],p+[0,h,0]]),np.broadcast_to((.55,.33,.19),(5,3)),[[0,4,1],[1,4,2],[2,4,3],[3,4,0]]))
    z.append(varilla(np.array([0,0,.62]),np.array([0,.10,.62]),.20,.17,(.42,.38,.31),14));z.append(varilla(np.array([0,.0999,.62]),np.array([0,.10,.62]),.17,.0005,(.46,.42,.35),14))
    return P,junta(z)
def huye(u):
    # corre y se sacude las avispas con las manos
    f=u*2*pi;P=Pose((0,-SUELO-.05+.045*cos(2*f),0),RY(.14*sin(f))@RX(.16));P.columna(RY(-.22*sin(f))@RX(.30),None,RY(.35*sin(f))@RX(.28))
    for l,s in(('L',1),('R',-1)):
        c=(u+(0 if s>0 else .5))%1
        if c<.42:z=.34-.80*c/.42;y=.0;p=.0 if c<.22 else (c-.22)/.20*.75
        else:x=(c-.42)/.58;z=-.46+.80*sm(x);y=.30*sin(pi*x)*(1-.35*x);p=.95*(1-x)**1.2-.12*x
        P.pierna(l,[s*.085,.072+y+max(p,0)*.10,z],[s*.12,.2,1],RX(p)@RY(s*.06))
        h=P.en('head');v=f*2+(0 if s>0 else pi);P.brazo(l,h+np.array([s*(.17+.05*cos(v)),.13+.09*sin(v),.13]),(s,.1,-.2),(s*.3,.4,1.),.25)
    return P,None
def princesa(u):
    # dormida boca arriba, la cabeza hacia -z y las manos sobre el vientre
    f=u*2*pi;g=RX(-pi/2);P=Pose((0,-H[0][1]+.085,0),g);P.columna(g@RX(-.05-.012*sin(f)),None,g@RZ(.16)@RX(.10))
    r=P.en('root')
    for l,s in(('L',1),('R',-1)):
        a=P.en('upperleg01.'+l);P.pierna(l,a+np.array([-s*.035,-.02,.86]),[s*.2,1,0],g@RX(.75))
        P.brazo(l,r+np.array([s*.045,.165+.006*sin(f)-(0 if s>0 else .02),-.13-(0 if s>0 else .03)]),(s*1.,-.25,.1),np.array([s*.5,0,1.]),.18)
    return P,None
def arrodilla(u):
    # una rodilla en tierra, la cabeza inclinada y la antorcha en la mano derecha
    f=u*2*pi;b=sin(f);P=Pose((0,-H[0][1]+.50,0),RX(.05));P.columna(RX(.17+.015*b),None,RY(.10)@RX(.58+.02*b))
    P.pierna('L',[.15,.075,.40],[.25,.5,1],RY(.15));P.pierna('R',[-.13,.10,-.42],[-.15,-1,.55],RX(1.25))
    k=P.en('lowerleg01.L');P.brazo('L',k+np.array([.0,.075,.0]),(1,.1,-.2),(1,0,.25),.35)
    M=np.array([-.36,.92+.004*b,.30]);d=nrm(np.array([-.05,1,.10]));P.brazo('R',M,(-1,-.7,-.5),-d,1)
    z=[varilla(M-d*.42,M+d*.40,.017,.024,MAD,9)]
    for i in range(5):z.append(varilla(M+d*(.36+i*.035),M+d*(.375+i*.035),.036,.040,(CUERO,MAD)[i%2],10))
    return P,junta(z)
def interprete(u):
    # habla y va señalando a uno y a otro lado
    f=u*2*pi;P=Pose((.008*sin(f),-SUELO-.012,0),RY(.10*sin(f)));P.columna(RY(.20*sin(f))@RX(.02),None,RY(.55*sin(f))@RX(.03*cos(2*f)))
    P.pierna('L',[.10,.073,.05],[.2,.2,1],RY(.2));P.pierna('R',[-.10,.073,-.03],[-.2,.2,1],RY(-.25))
    for l,s in(('L',1),('R',-1)):
        w=.5+.5*sin(f)*s;h=P.en('upperarm01.'+l);P.brazo(l,h+np.array([s*(.06+.22*w),-.30+.13*w+.02*sin(3*f),.26+.10*w]),(s,-1,-.4),np.array([s*.4,0,1.]),.22)
    return P,None
CLIPS=dict(princesa=(princesa,12,'dama'),arrodilla=(arrodilla,16,'guerrero'),interprete=(interprete,36,'dama'),rema=(rema,32,'remero'),flecha=(flecha,54,'guerrero'),marcha=(marcha,32,'guerrero'),guardia=(guardia,24,'guerrero'),nada=(nada,24,'remero'),carga=(carga,32,'remero'),pelota=(pelota,40,'jugador'),observa=(observa,24,'sabio'),escriba=(escriba,32,'sabio'),vierte=(vierte,24,'sabio'),huye=(huye,24,'guerrero'))
PRIMEROS=['rema','flecha','marcha','guardia','nada','carga']  # van en gente.bin; los demás, en gente2.bin
if __name__=='__main__':
    sal=sys.argv[1];meta=dict(escala=1e-4,cuerpo={},ropa={},clips={});bl=[];off=0
    def pon(a):
        global off
        a=np.ascontiguousarray(a);b=a.tobytes();b+=b'\0'*(-len(b)%4);o=off;bl.append(b);off+=len(b);return [o,int(a.size)]
    Wc=W;solo=sys.argv[2:] or PRIMEROS;ropas={k:ropa(k) for k in sorted({CLIPS[c][2] for c in solo})}
    meta['cuerpo']=dict(n=len(src),uv=pon((np.clip(uv,0,1)*65535).astype('u2')),i=pon(IB.astype('u4').ravel()))
    for k,z in ropas.items():
        z.X=np.vstack(z.P);z.Co=np.vstack(z.C);z.Wt=np.vstack(z.W);z.Ix=np.vstack(z.I);z.Ut=np.vstack(z.U)
    for k in solo:
        fn,N,tr=CLIPS[k];z=ropas[tr];pc=[];nc=[];pr=[];nr=[]
        for q in range(N):
            P,ut=fn(q/N);X=piel(P,V[:13380],W[:13380]);n=normales(X,IBv);pc.append(X[src]);nc.append(n[src])
            Y=piel(P,z.X,z.Wt);I=z.Ix;C=z.Co
            if ut:Y=np.vstack([Y,ut[0]]);I=np.vstack([I,np.array(ut[2])+len(z.X)]);C=np.vstack([C,ut[1]])
            pr.append(Y);nr.append(normales(Y,I))
        e=lambda a:np.clip(np.round(np.array(a)*1e4),-32767,32767).astype('i2');m=lambda a:np.round(np.array(a)*127).astype('i1')
        print(k,N,'cuerpo',len(src),'ropa',pr[0].shape[0],'tri',len(I),'max',np.abs(pr).max().round(2))
        meta['clips'][k]=dict(N=N,traje=tr,p=pon(e(pc)),n=pon(m(nc)),nr=len(C),rp=pon(e(pr)),rn=pon(m(nr)),ru=pon(np.vstack([z.Ut,np.full((len(C)-len(z.X),2),.5)]).astype('f4')),rc=pon((np.clip(C,0,1)*255).astype('u1')),ri=pon(I.astype('u4').ravel()))
    open(sal+'.bin','wb').write(b''.join(bl));json.dump(meta,open(sal+'.json','w'));print('MB',off/1e6)
