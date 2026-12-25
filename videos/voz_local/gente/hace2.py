# Guerreros águila y jaguar (trajes completos con casco) y movimientos con macuahuitl. Usa el cuerpo y las herramientas de hace.py
# python3 -I hace2.py salida clip clip…
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hace as h
from hace import *
AMA=(.86,.42,.07);PARDO=(.13,.06,.025);HUESO=(.86,.82,.70);PICO=(.90,.50,.04);BLAN=(.88,.86,.80);ENC=(.45,.05,.05)
MEDIO=sorted({c[0] for f in F['helper-tights'] for c in f})
def fino(P,I,Wt):
    # parte cada triángulo en cuatro para que quepan las manchas
    m={};P=list(P);Wt=list(Wt)
    def med(a,b):
        k=(min(a,b),max(a,b))
        if k not in m:m[k]=len(P);P.append((P[a]+P[b])/2);Wt.append((Wt[a]+Wt[b])/2)
        return m[k]
    J_=[]
    for a,b,c in I:x,y,z=med(a,b),med(b,c),med(c,a);J_+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
    return np.array(P),np.array(J_),np.array(Wt)
TOPE=.590 if os.environ.get('EURO') else .545
def traje(z,color,sep=.017,veces=1,hasta=-.60,manos=.70):
    fs=[t for t in tri(F['helper-tights']) if all(V[c[0]][1]<TOPE and V[c[0]][1]>hasta and abs(V[c[0]][0])<manos and not(V[c[0]][1]>TOPE-.045 and abs(V[c[0]][0])<.055) for c in t)]
    ids=sorted({c[0] for t in fs for c in t});m={v:i for i,v in enumerate(ids)};I=np.array([[m[c[0]] for c in t] for t in fs]);P=V[ids];Wt=W[ids];P=P+normales(P,I)*sep
    for _ in range(veces):P,I,Wt=fino(P,I,Wt)
    z.mete(P,np.array([color(p) for p in P]),Wt,I)
rs=np.random.RandomState(8);SEM_=[]
# centros de las rosetas repartidos sobre la superficie del traje (y del casco)
_o=np.array([[sin(v)*sin(u)*.128,.700+cos(v)*.188,-.004+sin(v)*cos(u)*.144] for u,v in zip(rs.uniform(0,2*pi,3000),rs.uniform(.05,2.2,3000))])*1.15
for c in rs.permutation(np.vstack([V[MEDIO]*1.0,(V[MEDIO]+V[np.roll(MEDIO,1)])/2,_o])):
    if all((c-d)@(c-d)>.036**2 for d in SEM_):SEM_.append(c)
SEM_=np.array(SEM_)
def manchas(p,k=1.):
    # rosetas: anillo negro con centro ocre
    d=np.sqrt(((SEM_-p)**2).sum(1)).min()
    return np.array((.62,.25,.04) if d<.0075*k else NEGRO if d<.0175*k else AMA)
def plumaje(p):
    # hileras de plumas: punta clara y base parda
    fila=p[1]/.050+.32*abs(sin(np.arctan2(p[0]-(.1 if p[0]>0 else -.1),p[2])*5+int(np.floor(p[1]/.050))*1.6));u=fila%1
    return np.array(BLAN if u<.24 else (.42,.25,.12) if u<.42 else PARDO)
def bola(z,c,r,color,cond=lambda p:True,nu=30,nv=20,deform=None):
    c=np.array(c,float);P=np.array([[sin(v)*sin(u),cos(v),sin(v)*cos(u)] for v in np.linspace(.001,pi-.001,nv) for u in np.linspace(0,2*pi,nu,endpoint=False)])*np.array(r)
    if deform is not None:P=np.array([deform(p) for p in P])
    P=P+c;I=[]
    for i in range(nv-1):
        for j in range(nu):
            a,b,d,e=i*nu+j,i*nu+(j+1)%nu,(i+1)*nu+j,(i+1)*nu+(j+1)%nu
            for t in([a,d,b],[b,d,e]):
                if all(cond(P[q]) for q in t):I.append(t)
    z.mete(P,np.array([color(p) for p in P]),rig('head',len(P)),I)
def cono(z,pts,r,col,k=6,b='head'):
    P,I=tubo(pts,r,k);z.mete(P,np.array(col),rig(b,len(P)),I)
def ojo(z,o,n,r,iris):
    disco(z,np.array(o),n,r,NEGRO);disco(z,np.array(o)+nrm(np.array(n,float))*.002,n,r*.78,iris);disco(z,np.array(o)+nrm(np.array(n,float))*.004,n,r*.38,NEGRO)
def loft(z,anillos,color,k=14,b='head'):
    # superficie por secciones: (centro, medio ancho, alto arriba, alto abajo)
    P=[];I=[]
    for c,w,a,d in anillos:
        for t in np.arange(k)*2*pi/k:s=sin(t);P.append([c[0]+cos(t)*w,c[1]+(s*a if s>0 else s*d),c[2]])
    for i in range(len(anillos)-1):
        for j in range(k):q,e,f,g=i*k+j,i*k+(j+1)%k,(i+1)*k+j,(i+1)*k+(j+1)%k;I+=[[q,e,f],[e,g,f]]
    P=np.array(P);n0=len(P);P=np.vstack([P,P[-k:].mean(0)]);I+=[[n0-k+j,n0-k+(j+1)%k,n0] for j in range(k)]
    z.mete(P,np.array([color(p) for p in P]),rig(b,len(P)),I)
CARA=lambda p:not(p[2]>.018 and p[1]<.772 and abs(p[0])<.092 and p[1]>.592)
def casco_aguila(z):
    tono=lambda p:np.array(BLAN if p[1]>.70 or (int(p[1]/.022)+int(abs(p[0])/.03))%2 else (.45,.28,.14))
    bola(z,(0,.700,-.004),(.124,.185,.142),tono,lambda p:CARA(p) and p[1]>.575)
    # pico abierto: la parte de arriba sale de la frente y se curva; la de abajo queda bajo la barbilla
    loft(z,[((0,.812,.070),.066,.048,.020),((0,.812,.120),.050,.042,.020),((0,.808,.165),.036,.036,.022),((0,.796,.205),.024,.030,.030),((0,.774,.228),.013,.024,.034),((0,.748,.236),.005,.012,.022)],lambda p:np.array(PICO if p[2]>.100 else BLAN))
    loft(z,[((0,.592,.050),.066,.012,.022),((0,.582,.100),.050,.010,.020),((0,.578,.145),.030,.008,.016),((0,.582,.178),.007,.004,.006)],lambda p:np.array(PICO))
    for s in(-1,1):ojo(z,(s*.066,.836,.088),(s*.80,.25,.62),.020,(.95,.62,.02));cono(z,[(s*.040,.866,.112),(s*.066,.868,.086),(s*.092,.856,.050)],[.004,.009,.004],PARDO)
    for i,y in enumerate(np.linspace(0,1,9)):
        a=-.35+2.1*y;o=np.array([0,.700+.180*cos(a),-.004-.138*sin(a)]);
        for q,L in((-.5,.13),(0,.19),(.5,.13)):
            P,I=pluma(o,[q,cos(a)*.9+.35,-sin(a)-.35],[1,0,0],L*(1.15-.35*y),.018);C=[PARDO,PARDO,(.45,.28,.14),BLAN,BLAN];z.mete(P,np.repeat(np.array(C),3,0),rig('head',len(P)),I)
def casco_jaguar(z):
    pel=lambda p:np.array(BLAN) if p[2]>.135 and p[1]<.812 else manchas(p*1.15,1.0)
    bola(z,(0,.700,-.004),(.128,.188,.144),lambda p:manchas(p*1.15,1.0),lambda p:CARA(p) and p[1]>.575,40,28)
    loft(z,[((0,.822,.050),.086,.056,.030),((0,.822,.090),.078,.052,.030),((0,.816,.125),.062,.040,.030),((0,.810,.160),.052,.030,.026),((0,.806,.185),.044,.026,.022),((0,.806,.200),.026,.016,.014)],pel,22)
    loft(z,[((0,.812,.196),.020,.012,.012),((0,.816,.210),.014,.008,.010)],lambda p:np.array((.25,.05,.05)),10)
    loft(z,[((0,.592,.040),.082,.010,.024),((0,.582,.095),.066,.010,.022),((0,.578,.140),.046,.010,.018),((0,.580,.162),.022,.006,.010)],lambda p:np.array(BLAN if p[1]>.574 else AMA),16)
    for s in(-1,1):
        ojo(z,(s*.050,.852,.112),(s*.45,.45,.77),.017,(.55,.70,.06))
        cono(z,[(s*.034,.792,.180),(s*.034,.768,.186),(s*.032,.745,.180)],[.0085,.0065,.001],HUESO);cono(z,[(s*.034,.586,.138),(s*.035,.608,.143),(s*.034,.628,.138)],[.007,.005,.001],HUESO)
        for x,zz in((.017,.193),(.045,.158),(.052,.135),(.056,.112)):cono(z,[(s*x,.790,zz),(s*x,.774,zz)],[.0055,.001],HUESO,5)
        for x,zz in((.012,.152),(.048,.114),(.058,.088)):cono(z,[(s*x,.585,zz),(s*x,.602,zz)],[.005,.001],HUESO,5)
        bola(z,(s*.078,.886,.000),(.032,.036,.014),lambda p:np.array(ENC if p[2]>.007 and abs(p[0]-s*.078)<.018 else NEGRO if p[2]<-.002 else AMA),nu=14,nv=9)
        for q in(-.3,0,.3):cono(z,[(s*.040,.806,.182),(s*.10,.806+q*.05,.186),(s*.15,.800+q*.12,.170)],[.0016,.0012,.0004],BLAN,4)
    # mechón de plumas verdes atrás
    for a in np.linspace(-1.1,1.1,11):
        P,I=pluma(np.array([sin(a)*.06,.868,-.060]),[sin(a),cos(a)*.95+.2,-.45],[1,0,0],.26+.08*cos(a),.019);z.mete(P,np.repeat(np.array([VERDE,VERDE,(.01,.20,.10),(.01,.19,.12),AMAR]),3,0),rig('head',len(P)),I)
def alas(z):
    # plumas largas en brazos y pantorrillas, y garras amarillas bajo la rodilla
    for s in 'LR':
        q=1 if s=='L' else -1
        for b,c,n,L in((f'upperarm01.{s}',f'lowerarm01.{s}',6,.17),(f'lowerarm01.{s}',f'wrist.{s}',7,.15)):
            A,Bn=J(b),J(c)
            for u in np.linspace(.12,.88,n):
                o=A+(Bn-A)*u;d=nrm(np.array([q*.25,-.9,-.55]));P,I=pluma(o+d*.045,d,nrm(Bn-A),L,.021);z.mete(P,np.repeat(np.array([PARDO,PARDO,(.42,.25,.12),BLAN,BLAN]),3,0),rig(b,len(P)),I)
        k=J(f'lowerleg01.{s}')
        for x in(-.026,0,.026):cono(z,[k+[x,-.050,.060],k+[x*1.3,-.080,.088],k+[x*1.5,-.115,.082]],[.012,.009,.001],PICO,6,f'lowerleg01.{s}')
def puesta(tipo):
    if tipo=='cautivo':
        t,h.tocado=h.tocado,lambda *a:None;z=h.ropa('remero');h.tocado=t;return z
    if tipo not in('aguila','jaguar'):return h.ropa(tipo)
    t,h.tocado=h.tocado,lambda *a:None
    z=h.ropa('remero');h.tocado=t
    if tipo=='aguila':traje(z,plumaje);casco_aguila(z);alas(z)
    else:traje(z,manchas);casco_jaguar(z)
    # taparrabo delante y atrás, y cinturón
    for sg in(1,-1):
        zz=np.linspace(.115,-.36,11);P=np.array([[x,y,(.172 if sg>0 else -.142)] for y in zz for x in(-.075,-.026,.026,.075)]);I=[]
        for i in range(10):
            for j in range(3):a=i*4+j;I+=[[a,a+4,a+1],[a+1,a+4,a+5]]
        C=np.array([ROJO if y<-.30 else TURQ if .02<(y%.12)<.045 else CREMA for y in zz for _ in range(4)]);z.mete(P,C,rig('root',len(P)),I)
    A=np.arange(36)*2*pi/36
    for y,r,col in((.085,.020,ROJO),(.110,.009,AMAR),(.060,.009,AMAR)):P,I=tubo([[sin(a)*.172,y,.012+cos(a)*.128] for a in A],r,8,True);z.mete(P,np.array(col),rig('root',len(P)),I)
    return z
def macana(a,d,cara,L=.86,ancho=.042):
    # macuahuitl: tabla de madera con filos de obsidiana en los dos cantos
    d=nrm(d);l=nrm(cara-d*(cara@d));f=np.cross(d,l);z=[varilla(a-d*.14,a+d*.16,.015,.016,MAD,8)];P=[];I=[];b=a+d*.14
    sec=((0,.45,.013),(.05,1,.013),(L-.20,1.12,.013),(L-.14,.95,.010))
    for u,w,e in sec:
        for q,t in((-1,1),(1,1),(1,-1),(-1,-1)):P.append(b+d*u+l*ancho*w*q+f*e*t)
    for i in range(3):
        for j in range(4):x,y=i*4+j,i*4+(j+1)%4;I+=[[x,y,x+4],[y,y+4,x+4]]
    I+=[[12,13,14],[12,14,15]];C=np.array([np.array(MAD)*(1.7 if i<8 else 1.5) for i in range(16)]);z.append((np.array(P),C,I))
    for q in(-1,1):
        for i in range(7):
            u=.07+i*(L-.27)/7;o=b+d*u+l*q*ancho*1.02;P_=np.array([o,o+d*.066,o+d*.058+l*q*.024,o+d*.010+l*q*.026,o+d*.033+f*.006+l*q*.008,o+d*.033-f*.006+l*q*.008]);z.append((P_,np.broadcast_to((.030,.034,.045),(6,3)),[[0,1,4],[1,2,4],[2,3,4],[3,0,4],[1,0,5],[2,1,5],[3,2,5],[0,3,5]]))
    for k in(.0,.045):z.append(varilla(a-d*(.13-k),a-d*(.115-k),.021,.021,ROJO,8))
    return junta(z)
def pasos(P,u,ab=.0):
    f=u*2*pi
def ataca(u):
    # golpe de macuahuitl de arriba hacia el frente, con paso adelante y escudo al pecho
    k=lambda K:interp(u,K);g=float(k([(0,(0,)),(.30,(-.55,)),(.46,(.50,)),(.62,(.40,)),(.85,(.0,))])[0]);inc=float(k([(0,(.08,)),(.30,(-.06,)),(.46,(.34,)),(.62,(.28,)),(.85,(.10,))])[0]);av=float(k([(0,(0.,)),(.30,(-.05,)),(.46,(.14,)),(.62,(.12,)),(.85,(.02,))])[0])
    P=Pose((0,-SUELO-.07-.03*max(av,0)/.14,av),RY(.25*g-.25));P.columna(RY(g)@RX(inc),None,RY(-.05)@RX(.06))
    P.pierna('L',[.12,.073,.30],[.2,.15,1],RY(.10));P.pierna('R',[-.15,.085,-.26],[-.45,.1,1],RY(-.55)@RX(.12 if av>0.05 else 0))
    c=P.en('upperarm01.R');M=k([(0,(-.10,.10,.34)),(.30,(-.16,.40,-.08)),(.40,(-.02,.42,.30)),(.46,(.10,.02,.50)),(.62,(.20,-.18,.42)),(.85,(-.02,.02,.36))]);d=nrm(k([(0,(-.10,1.,.35)),(.30,(-.10,.45,-.95)),(.40,(-.05,1.,.45)),(.46,(.25,-.05,1.)),(.62,(.55,-.50,.75)),(.85,(.10,.85,.60))]))
    P.brazo('R',c+M,(-1,-.35,-.35),-d,1);E=np.array([.20,1.12,.36+av]);P.brazo('L',E,(1,-.7,-.2),(0,0,1.),1)
    return P,junta([macana(c+M,d,np.cross(d,[1,0,0.])),escudo(E+np.array([.03,.0,.095]),np.array([.25,.05,.95]),np.array([0,1.,0]),.25)])
def vigila(u):
    # firme, con la macana al hombro y el escudo al frente
    f=u*2*pi;b=sin(f);P=Pose((.012*b,-SUELO-.012,0),RY(.10));P.columna(RY(.04)@RX(-.02+.018*b),None,RY(.35*sin(f))@RX(.02*cos(f)))
    P.pierna('L',[.15,.073,.09],[.25,.2,1],RY(.35));P.pierna('R',[-.14,.073,-.06],[-.3,.2,1],RY(-.4))
    M=np.array([-.27,1.13+.006*b,.24]);d=nrm(np.array([-.18,1,-.22+.02*b]));P.brazo('R',M,(-1,-.8,-.4),-d,1);E=np.array([.25,1.05+.006*b,.25]);P.brazo('L',E,(1,-.7,-.4),(0,0,1.),1)
    return P,junta([macana(M,d,np.array([1.,0,0])),escudo(E+np.array([.05,0,.095]),np.array([.40,.02,.90]),np.array([0,1.,0]))])
def avanza(u):
    # marcha con macana y escudo
    P,_=marcha(u);f=u*2*pi;M=np.array([-.28,1.08,.26+.05*sin(f)]);d=nrm(np.array([-.10,1,.28]));P.brazo('R',M,(-1,-.7,-.4),-d,1)
    E=np.array([.28,1.08+.012*cos(2*f),.22-.04*sin(f)]);P.brazo('L',E,(1,-.7,-.4),np.array([0,0,1.]),1)
    return P,junta([macana(M,d,np.array([1.,0,0])),escudo(E+np.array([.085,.0,.075]),np.array([.75,.02,.65]),np.array([0,1.,0]))])
def toca(u):
    # golpea con dos baquetas un huéhuetl, el tambor alto de madera y cuero
    f=u*2*pi;P=Pose((0,-SUELO-.03+.012*cos(2*f),0),RY(.05*sin(f)));P.columna(RY(.10*sin(f))@RX(.10),None,RY(.20*sin(f))@RX(.12+.05*cos(2*f)))
    P.pierna('L',[.16,.073,.06],[.25,.2,1],RY(.35));P.pierna('R',[-.16,.073,-.04],[-.3,.2,1],RY(-.35));L=[]
    for l,s_,fa in(('L',1,0),('R',-1,pi)):
        g=max(0,sin(f+fa));M=np.array([s_*.20,1.02+.30*g,.34-.05*g]);P.brazo(l,M,(s_,-.6,-.4),nrm(np.array([-s_*.35,-.30+1.1*g,.9])),1);d=nrm(np.array([-s_*.35,-.30+1.1*g,.9]));L.append(varilla(M-d*.06,M+d*.27,.010,.012,MAD,7));L.append(varilla(M+d*.25,M+d*.31,.026,.022,CREMA,8,3))
    z=np.array([0,0,.62]);k=26
    for y0,y1,r0,r1,col in((.0,.86,.235,.245,MAD),(.10,.16,.255,.255,ROJO),(.70,.76,.262,.262,ROJO),(.76,.86,.258,.258,CREMA),(.40,.46,.252,.252,AMAR)):
        L.append(varilla(z+[0,y0,0],z+[0,y1,0],r0,r1,np.array(col)*(1.5 if col is MAD else 1),k))
    L.append((np.array([z+[0,.862,0]]+[z+[sin(a)*.25,.862,cos(a)*.25] for a in np.arange(k)*2*pi/k]),np.broadcast_to((.78,.68,.50),(k+1,3)),[[0,1+i,1+(i+1)%k] for i in range(k)]))
    return P,junta(L)
def sopla(u):
    # toca un caracol marino con las dos manos, con la cara hacia arriba
    f=u*2*pi;P=Pose((0,-SUELO-.012,0),RY(.10));P.columna(RY(.05)@RX(-.10+.02*sin(f)),None,RY(.05)@RX(-.30+.04*sin(f)))
    P.pierna('L',[.14,.073,.07],[.25,.2,1],RY(.35));P.pierna('R',[-.13,.073,-.06],[-.3,.2,1],RY(-.4))
    h=P.en('head');b=h+np.array([0,-.005,.128]);d=nrm(np.array([.0,.42+.05*sin(f),1.]));c=b+d*.17
    P.brazo('R',c+np.array([-.075,-.01,.0]),(-1,-.5,-.1),d,.6);P.brazo('L',c+np.array([.075,-.01,.03]),(1,-.5,-.1),d,.6)
    a=np.linspace(0,1,15);r=np.interp(a,[0,.12,.45,.72,.9,1],[.010,.020,.052,.085,.055,.012]);r=r*(1+.10*np.cos(a*38));pts=[b+d*(.02+.34*x) for x in a];X,I=tubo(pts,r,16);C=np.array([(.86,.74,.60) if int(i/16)%3 else (.72,.45,.33) for i in range(len(X))]);w,I2=tubo([c+d*.03+np.array([0,.055,0]),c+d*.09+np.array([0,.095,0])],[.055,.004],8)
    return P,junta([(X,C,I),(w,np.broadcast_to((.90,.62,.52),(len(w),3)),I2)])
def cautivo(u):
    # prisionero de pie, con las muñecas atadas al frente y la cabeza un poco baja
    f=u*2*pi;b=sin(f);P=Pose((.010*b,-SUELO-.012,0),RY(.04*b));P.columna(RY(-.03)@RX(.07+.015*b),None,RY(.16*b)@RX(.20+.03*cos(f)))
    P.pierna('L',[.12,.073,.05],[.2,.2,1],RY(.25));P.pierna('R',[-.12,.073,-.04],[-.2,.2,1],RY(-.25))
    c=np.array([0,1.0+.005*b,.27]);P.brazo('R',c+np.array([-.042,0,0]),(-1,-.7,-.3),(.25,-.25,1.),.3);P.brazo('L',c+np.array([.042,0,.0]),(1,-.7,-.3),(-.25,-.25,1.),.3)
    a=np.arange(16)*2*pi/16;L=[];ms=[]
    for l in 'RL':
        w,m=P.en('wrist.'+l),P.en('lowerarm01.'+l);d=nrm(w-m);e1=nrm(np.cross(d,[0,1,0.]));e2=np.cross(d,e1);ms.append(w-d*.02)
        for k in(-.045,-.028,-.011):X,I=tubo([w+d*k+(e1*sin(q)+e2*cos(q))*.037 for q in a],.0085,6,True);L.append((X,np.broadcast_to((.74,.60,.36),(len(X),3)),I))
    q=np.linspace(0,1,9)[:,None];X,I=tubo(list(ms[0]*(1-q)+ms[1]*q+np.array([0,-.10,.03])*np.sin(q*pi)),.0085,6);L.append((X,np.broadcast_to((.74,.60,.36),(len(X),3)),I))
    return P,junta(L)
def calma(u):
    # señor de pie, con una mano al pecho y la otra a la cintura
    f=u*2*pi;b=sin(f);P=Pose((.008*b,-SUELO-.012,0),RY(.05));P.columna(RY(.03*b)@RX(-.03+.015*b),None,RY(.22*b)@RX(.03*cos(f)))
    P.pierna('L',[.13,.073,.06],[.25,.2,1],RY(.3));P.pierna('R',[-.12,.073,-.04],[-.25,.2,1],RY(-.3))
    P.brazo('R',np.array([-.05,1.20+.006*b,.215]),(-1,-.6,-.2),(1.,.25,.1),.7);P.brazo('L',np.array([.23,.99,.17]),(1,-.4,-.5),(-.6,-.1,.8),.5)
    return P,[]
CL=dict(cautivo=(cautivo,10,'cautivo'),cueva=(calma,14,'cautivo'),cuevaO=(h.observa,24,'cautivo'),calma=(calma,10,'sabio'),aguilaV=(vigila,10,'aguila'),aguilaA=(ataca,25,'aguila'),aguilaM=(avanza,16,'aguila'),jaguarV=(vigila,10,'jaguar'),jaguarA=(ataca,25,'jaguar'),jaguarM=(avanza,16,'jaguar'),heroeA=(ataca,25,'guerrero'),heroeV=(vigila,10,'guerrero'),toca=(toca,16,'guerrero'),sopla=(sopla,8,'guerrero'))
if __name__=='__main__':h.CLIPS=CL;h.ropa_=h.ropa;exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hace.py')).read().split("if __name__=='__main__':\n")[1].replace('\n    ','\n').lstrip().replace('ropa(k) for k','puesta(k) for k').replace('CLIPS[','CL['))
