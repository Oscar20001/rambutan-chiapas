# Personajes de leyenda: el Sombrerón, el campesino, el esqueleto de la carreta y (con MUJER=1) la mujer de cabello largo.
# python3 -I hace3.py salida clip clip…   Usa el cuerpo y las herramientas de hace.py y hace2.py
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hace as h
from hace import *
from hace2 import bola,cono,loft,traje
NOCHE=(.0035,.0035,.006);PLATA=(.62,.62,.60);PAJA=(.62,.43,.17);PAJA2=(.44,.28,.10);MANTA=(.80,.77,.68);SEDA=(.80,.81,.80);HUE=(.74,.68,.52)
def limpia(nombres,tipo='remero'):
    # solo algunas partes de la ropa de siempre: 0 cabello, 11 a 18 ojos y cejas
    class P2(Pieza):
        k=-1
        def mete(s,*a):
            P2.k+=1
            if P2.k in nombres:super().mete(*a)
    p,t,h.Pieza,h.tocado=h.Pieza,h.tocado,P2,lambda *a:None;z=h.ropa(tipo);h.Pieza,h.tocado=p,t;z.__class__=Pieza;return z
def revol(z,perfil,col,k=40,b='head',R=np.eye(3),c=(0,0,0),onda=None):
    # superficie de revolución: perfil [(radio, alto)]
    A=np.arange(k)*2*pi/k;P=np.array([[sin(a)*r,y+(onda(a,r) if onda else 0),cos(a)*r] for r,y in perfil for a in A]);I=[]
    for i in range(len(perfil)-1):
        for j in range(k):q,e,f,g=i*k+j,i*k+(j+1)%k,(i+1)*k+j,(i+1)*k+(j+1)%k;I+=[[q,e,f],[e,g,f]]
    C=np.repeat(np.array([col(i) if callable(col) else col for i in range(len(perfil))]),k,0);z.mete(P@np.array(R).T+np.array(c),C,rig(b,len(P)),I)
def botas(z,col,alto=-.50,sep=.012,borde=True):
    for s in(1,-1):recorte(z,'body',lambda p:SUELO+.05<p[1]<alto and p[0]*s>0,sep,lambda p:np.array(col))
    for l in 'LR':
        q=1 if l=='L' else -1;T=V[[i for i in set(src) if V[i,1]<SUELO+.11 and V[i,0]*q>0]];z0,z1=T[:,2].min(),T[:,2].max();S=[]
        for u in np.linspace(0,1,9):
            zz=z0+(z1-z0)*u;t=T[abs(T[:,2]-zz)<.022];x0,x1=t[:,0].min(),t[:,0].max();y1=min(t[:,1].max(),SUELO+.095);S.append((((x0+x1)/2,(SUELO+y1)/2+.004,zz),max((x1-x0)/2+.013,.038),(y1-SUELO)/2+.012,.02))
        c0,c1=S[0],S[-1];S=[((c0[0][0],c0[0][1],z0-.020),c0[1]*.6,c0[2]*.7,.02)]+S+[((c1[0][0]*.97,SUELO+.026,z1+.022),.034,.022,.02),((c1[0][0]*.95,SUELO+.022,z1+.040),.012,.012,.01)];loft(z,S,lambda p:np.array(col),20,'foot.'+l)
        if borde:revol(z,[(.080,0),(.083,.03),(.080,.05)],col,20,'lowerleg01.'+l,c=(J('lowerleg01.'+l)[0]*.98,alto-.02,J('lowerleg01.'+l)[2]-.012))
def sombrero_charro(z):
    R=rot((1,0,0),.27);c=(0,.772,.012);o=lambda a,r:.055*max(0,(r-.20)/.22)**2+.012*cos(2*a)*max(0,r-.12)/.3
    revol(z,[(.114,-.022),(.150,-.014),(.24,-.012),(.33,.004),(.395,.032),(.402,.044),(.392,.046),(.33,.016),(.24,.002),(.142,.004),(.128,.03),(.122,.10),(.108,.19),(.082,.255),(.045,.285),(.001,.292)],lambda i:PLATA if i==5 else (.035,.034,.036) if i>9 else NOCHE,56,R=R,c=c,onda=o)
    revol(z,[(.135,.012),(.140,.022),(.134,.034)],PLATA,48,R=R,c=c)
    for a in np.arange(26)*2*pi/26:
        p=np.array([sin(a)*.30,.012+.055*(.1/.22)**2,cos(a)*.30])@R.T+c;disco(z,p,np.array([0,1.,0])@R.T,.011,PLATA,k=8)
def corto(z):
    # cabello corto
    recorte(z,'body',lambda p:p[1]>.62 and p[1]>.708+.68*(p[2]-.020)*(p[2]>.020)-3*(.020-p[2])*(p[2]<.020),.007,lambda p:np.array(NEGRO)*(1+.8*np.random.rand()))
def charro():
    z=limpia(set());corto(z);traje(z,lambda p:np.array(NOCHE)*(1.0 if p[1]<.06 else 1.5),.017,0,-.62)
    # botonadura de plata en el pantalón y la chaqueta, cinturón ancho con hebilla y capa hasta la rodilla
    for s in 'LR':
        for u in np.linspace(.06,.94,11):
            a,b=J('upperleg01.'+s),J('lowerleg01.'+s);q=1 if s=='L' else -1;p=a+(b-a)*u;t=V[[i for i in set(src) if abs(V[i,1]-p[1])<.012 and V[i,0]*q>0 and V[i,1]<.02]]
            if len(t):e=t[np.argmax(t[:,0]*q)];disco(z,e+[q*.022,0,0],[q,0,.15],.0085,PLATA,'upperleg01.'+s,8)
    A=np.arange(36)*2*pi/36;P,I=tubo([[sin(a)*.176,.092,.010+cos(a)*.128] for a in A],.024,8,True);z.mete(P,np.array((.16,.12,.07)),rig('root',len(P)),I);disco(z,[0,.092,.166],[0,0,1],.036,(.80,.62,.22),'root',18)
    for y in(.18,.25,.32,.39):
        for s in(-1,1):
            t=V[[i for i in set(src) if abs(V[i,1]-y)<.012 and abs(V[i,0]-s*.035)<.02]];disco(z,[s*.032,y,t[:,2].max()+.022],[s*.1,0,1],.0085,PLATA,'spine02',8)
    # sin cara: un velo liso y negro bajo el sombrero; camisa blanca y corbata de moño roja
    bola(z,(0,.725,.028),(.110,.152,.158),lambda p:np.array((.0015,.0015,.0025)),lambda p:True,30,22);cono(z,[(0,.60,.0),(0,.54,-.002),(0,.47,-.004)],[.078,.074,.095],(.0015,.0015,.0025),16)
    recorte(z,'helper-tights',lambda p:.25<p[1]<.53 and p[2]>0 and abs(p[0])<.012+.16*(p[1]-.25),.024,lambda p:np.array((.70,.69,.66)))
    for s in(-1,1):loft(z,[((s*.008,.497,.128),.010,.016,.016),((s*.05,.500,.130),.022,.036,.036),((s*.085,.496,.122),.012,.028,.030)] if s<0 else [((.008,.497,.128),.010,.016,.016),((.05,.500,.130),.022,.036,.036),((.085,.496,.122),.012,.028,.030)],lambda p:np.array((.42,.015,.02)),12,'neck01')
    bola(z,(0,.497,.136),(.018,.020,.014),(lambda p:np.array((.30,.01,.015))),lambda p:True,12,10)
    botas(z,(.012,.010,.010));sombrero_charro(z)
    # capa
    n,m=26,14;P=[];Wt=[]
    for i in range(m):
        y=.50-i/(m-1)*1.02;v=i/(m-1)
        for j in range(n):
            a=pi+(j/(n-1)-.5)*(2.5-.35*v);r=.150+.13*sm(v*1.6)+.018*v*sin(j*1.35);P.append([sin(a)*r*1.32,y-.04*abs(j/(n-1)-.5),.0+cos(a)*r]);w=np.zeros(len(B));k=np.clip((y-.10)/.35,0,1);w[ix['spine01']]=k;w[ix['root']]=1-k;Wt.append(w)
    I=[t for i in range(m-1) for j in range(n-1) for q in [i*n+j] for t in([q,q+1,q+n],[q+1,q+n+1,q+n])];z.mete(np.array(P),np.array((.020,.018,.022)),np.array(Wt),I);return z
def campesino():
    z=limpia(set(range(11,19)));corto(z);traje(z,lambda p:np.array(MANTA)*(.92 if p[1]<.06 else 1),.016,0,-.56)
    recorte(z,'helper-skirt',lambda p:-.03<p[1]<.12,.006,lambda p:np.array(MANTA))
    A=np.arange(36)*2*pi/36;P,I=tubo([[sin(a)*.180,.080,.010+cos(a)*.132] for a in A],.017,8,True);z.mete(P,np.array(ROJO),rig('root',len(P)),I)
    P,I=tubo([[sin(a)*.082,.512-.030*cos(a),.010+cos(a)*.080] for a in A],.017,8,True);z.mete(P,np.array(ROJO),rig('neck01',len(P)),I);cono(z,[(0,.485,.095),(.012,.455,.112),(.004,.415,.120)],[.017,.022,.003],ROJO,8,'neck01')
    R=rot((1,0,0),-.05);revol(z,[(.108,-.012),(.16,-.016),(.235,-.012),(.262,.004),(.258,.012),(.16,.0),(.122,.004),(.116,.05),(.104,.092),(.06,.108),(.001,.106)],lambda i:PAJA if i%2 else tuple(.86*x for x in PAJA),48,R=R,c=(0,.795,.0),onda=lambda a,r:.020*cos(2*a)*max(0,r-.12)/.14);revol(z,[(.124,.010),(.127,.022),(.121,.032)],ROJO,40,R=R,c=(0,.795,0))
    for l in 'LR':
        f=J('foot.'+l);loft(z,[((f[0]*1.02,SUELO-.002,-.085),.030,.006,.006),((f[0]*1.08,SUELO-.002,.02),.040,.006,.006),((f[0]*1.18,SUELO-.002,.12),.046,.006,.006),((f[0]*1.18,SUELO-.002,.175),.026,.006,.006)],lambda p:np.array(CUERO),12,'foot.'+l)
        recorte(z,'body',lambda p:p[1]<SUELO+.085 and p[0]*f[0]>0 and (abs(p[2]-.055)<.013 or abs(p[1]-SUELO-.066)<.010),.004,lambda p:np.array(CUERO))
    return z
def calaca():
    # esqueleto con túnica y capucha: el cráneo tapa la cara
    z=limpia(set());tela=lambda p:np.array((.050,.036,.028))*(1+.25*sin(p[1]*46+p[0]*31))
    recorte(z,'helper-skirt',lambda p:-.80<p[1]<.12,.024,tela);recorte(z,'helper-tights',lambda p:.02<p[1]<.55 and abs(p[0])<.56,.030,tela)
    def craneo(p):
        p=p.copy()
        if p[1]<-.10 and p[2]>-.2:p[0]*=.80;p[2]*=.98
        if p[1]<-.55:p[0]*=.80
        return p
    M0=z.mete;ce=np.array([0,.735,0.])
    z.mete=lambda P,*a:M0((np.asarray(P)-ce)*[1.16,1.16,1.17]+ce+[0,-.004,.012],*a)
    c=np.array([0,.735,.005]);bola(z,c,(.098,.118,.128),lambda p:np.array(HUE)*(1-.25*(p[1]<.69)),lambda p:p[1]>.655,40,28,craneo)
    loft(z,[((0,.668,.062),.050,.022,.022),((0,.664,.096),.044,.024,.022),((0,.664,.126),.028,.022,.020),((0,.664,.137),.012,.016,.014)],lambda p:np.array(HUE)*.95,18)
    loft(z,[((0,.612,.030),.054,.012,.014),((0,.605,.072),.048,.013,.016),((0,.602,.108),.032,.013,.018),((0,.602,.122),.014,.010,.014)],lambda p:np.array(HUE)*.9,18)
    for s in(-1,1):
        loft(z,[((s*.040,.736,.116),.028,.024,.026),((s*.040,.736,.131),.027,.023,.024),((s*.040,.736,.1325),.0245,.020,.021)],lambda p:np.array((.008,.006,.005)),18)
        cono(z,[(s*.012,.772,.133),(s*.040,.770,.137),(s*.070,.756,.112)],[.006,.009,.006],HUE);cono(z,[(s*.074,.712,.082),(s*.066,.700,.104),(s*.036,.694,.124)],[.010,.011,.007],HUE);cono(z,[(s*.062,.672,.030),(s*.058,.640,.022),(s*.052,.612,.030)],[.012,.012,.013],HUE)
        cono(z,[(s*.006,.712,.137),(s*.011,.690,.141)],[.004,.009],(.008,.006,.005),7)
    for i in range(-4,5):
        a=i*.27;x,zz=sin(a)*.040,.092+cos(a)*.048
        for y0,y1 in((.652,.632),(.612,.630)):cono(z,[(x,y0,zz),(x*1.02,y1,zz+.002)],[.0052,.0040],(.80,.75,.60),6)
    # capucha abierta por delante
    z.mete=lambda P,*a:M0((np.asarray(P)-ce)*[1.12,1.08,1.12]+ce,*a)
    P=[];I=[];n,m=30,12
    for i in range(m):
        v=i/(m-1);y=.94-v*.44;r=.165*np.sqrt(max(0,1-((y-.745)/.205)**2)) if y>.745 else .165+.05*(.745-y)/.25
        for j in range(n):a=.62+(2*pi-1.24)*j/(n-1);P.append([sin(a)*r*.94,y,-.012+cos(a)*r*1.10+(.05 if j in(0,n-1) else 0)*(1-v)])
    for i in range(m-1):
        for j in range(n-1):q=i*n+j;I+=[[q,q+1,q+n],[q+1,q+n+1,q+n]]
    P=np.array(P);z.mete(P,np.array([tela(p) for p in P]),rig('head',len(P)),I);del z.mete;return z
def larga(color=SEDA,orilla=None):
    # vestido blanco hasta el suelo y cabello suelto hasta la cadera
    z=limpia(set(range(12,21)),'dama')
    tono=lambda p:np.array(orilla if orilla and (p[1]<-.70 or p[1]>.45) else color)*(1-.10*(sin(np.arctan2(p[0],p[2]-.01)*15)>.55)*(p[1]<.05))
    recorte(z,'helper-skirt',lambda p:-.79<p[1]<.10,.020,tono);recorte(z,'helper-tights',lambda p:.04<p[1]<.525 and abs(p[0])<.50 and not(p[1]>.49 and abs(p[0])<.055),.016,tono)
    recorte(z,'helper-hair',lambda p:p[1]>.55 and not(p[2]>.045 and p[1]<.79) and not(p[2]>-.005 and p[1]<.62),.008,lambda p:np.array(NEGRO)*(1+.8*np.random.rand()))
    recorte(z,'body',lambda p:p[1]>.62 and p[1]>.708+.68*(p[2]-.020)*(p[2]>.020)-3*(.020-p[2])*(p[2]<.020),.010,lambda p:np.array(NEGRO)*(1+.8*np.random.rand()))
    rs=np.random.RandomState(3)
    for q in range(150):
        a=pi+(rs.rand()-.5)*3.7;e=rs.rand();x0,z0=sin(a)*(.095+.012*e),-.012+cos(a)*(.100+.014*e);L=.76+.16*rs.rand();P=[]
        for u in np.linspace(0,1,11):
            y=.74-u*L;an=1+.55*sm(u*1.5);zz=min(z0,z0*1.0)-.030*sm(u*2.2)-(.030*sm((u-.75)*4));P.append([x0*an+.012*sin(u*7+q),y,min(zz,-.105-.02*e) if u>.25 and abs(x0)<.085 else zz-.01])
        P=[[x0*.22,.872,-.012+(z0+.012)*.22],[x0*.72,.848,-.012+(z0+.012)*.74],[x0*.98,.795,-.012+(z0+.012)*1.0]]+P;X,I=tubo(P,np.interp(np.linspace(0,1,14),[0,.1,.8,1],[.006,.012,.010,.001]),5);w=np.zeros((len(X),len(B)));k=sm((X[:,1]-.42)/.22);j=sm((X[:,1]-.05)/.30);w[:,ix['head']]=k;w[:,ix['spine01']]=(1-k)*j;w[:,ix['spine04']]=(1-k)*(1-j);z.mete(X,np.array(NEGRO)*(.8+1.6*rs.rand()),w,I)
    return z
TR=dict(charro=charro,campesino=campesino,calaca=calaca,larga=larga,buena=lambda:larga(CLARO,TURQ),presumida=lambda:larga((.50,.035,.05),AMAR))
def puesta(t):return TR[t]() if t in TR else h.ropa(t)
def espera(u):
    # firme, con las manos en el cinturón y la cabeza baja: solo se ve el sombrero
    f=u*2*pi;b=sin(f);P=Pose((.008*b,-SUELO-.004,0),RY(.0));P.columna(RX(-.03+.012*b),None,RY(.10*sin(f))@RX(.16+.02*cos(f)))
    P.pierna('L',[.17,.085,.05],[.25,.2,1],RY(.30));P.pierna('R',[-.16,.085,-.02],[-.3,.2,1],RY(-.30))
    for l,s in(('L',1),('R',-1)):P.brazo(l,np.array([s*.165,1.0+.004*b,.150]),(s,-.25,-.55),(-s*.75,-.55,.35),.6)
    return P,None
def ofrece(u):
    # estira la mano abierta con monedas de oro
    f=u*2*pi;b=sin(f);P=Pose((.006*b,-SUELO-.010,0),RY(.10));P.columna(RY(.08)@RX(.08+.012*b),None,RY(-.05)@RX(.20+.02*cos(f)))
    P.pierna('L',[.15,.085,.12],[.25,.2,1],RY(.25));P.pierna('R',[-.15,.085,-.08],[-.3,.2,1],RY(-.35))
    M=np.array([-.10,1.13+.010*b,.56]);P.brazo('R',M,(-1,-.9,-.2),(-1,0,-.15),.10);P.brazo('L',np.array([.175,1.0,.145]),(1,-.25,-.55),(-.75,-.55,.35),.6);L=[]
    w=P.en('wrist.R');k=P.en('finger3-1.R')
    for i in range(13):
        a=i*2.4;r=.012*np.sqrt(i);c=k+np.array([cos(a)*r,.030+.006*(12-i)*.55,sin(a)*r-.01]);d=nrm(np.array([.35*sin(i*3.1),1,.35*cos(i*1.7)]));L.append(varilla(c-d*.0022,c+d*.0022,.0155,.0155,(.95,.62,.10),12));L.append((np.array([c+d*.0023]+[c+d*.0023+nrm(np.cross(d,[1,.1,0]))*.0155*cos(t)+np.cross(d,nrm(np.cross(d,[1,.1,0])))*.0155*sin(t) for t in np.arange(12)*pi/6]),np.broadcast_to((1.,.72,.16),(13,3)),[[0,1+q,1+(q+1)%12] for q in range(12)]))
    return P,junta(L)
def anda(u,lento=.8,farol=False):
    f=u*2*pi;P=Pose((0,-SUELO-.022+.014*cos(2*f),0),RY(.08*sin(f))@RX(.02));P.columna(RY(-.12*sin(f))@RX(.05),None,RX(.06 if farol else .16))
    for l,s in(('L',1),('R',-1)):
        c=(u+(0 if s>0 else .5))%1;A=.36*lento
        if c<.6:z=A-2*A*c/.6;y=.0;p=.0 if c<.42 else (c-.42)/.18*.5;p=-.24*(1-c/.08) if c<.08 else p
        else:x=(c-.6)/.4;z=-A+2*A*sm(x);y=.10*sin(pi*x);p=.5*(1-x)-.24*x
        P.pierna(l,[s*.095,(.076 if farol else .086)+y+max(p,0)*.10,z],[s*.12,.2,1],RX(p)@RY(s*.08))
    if not farol:
        for l,s in(('L',1),('R',-1)):P.brazo(l,P.en('upperarm01.'+l)+np.array([s*.09,-.50,.02-s*.17*sin(f+pi/2)*lento]),(s*.6,-.2,-1),(0,.12,1.),.6)
        return P,None
    M=np.array([-.24,1.20+.008*cos(2*f),.42]);P.brazo('R',M,(-1,-.7,-.3),(1,0,.1),1);P.brazo('L',P.en('upperarm01.L')+np.array([.08,-.50,.02-.15*sin(f+pi/2)]),(.6,-.2,-1),(0,.12,1.),.6)
    o=M+np.array([0,-.10,.012*sin(f)]);L=[varilla(M+np.array([0,.01,0]),o,.004,.004,NEGRO,6)]
    for y0,y1,r0,r1,col in((0,-.035,.020,.055,NEGRO),(-.195,-.215,.060,.060,NEGRO)):L.append(varilla(o+[0,y0,0],o+[0,y1,0],r0,r1,col,12))
    L.append(varilla(o+[0,-.045,0],o+[0,-.19,0],.040,.044,(1.,.72,.28),14))
    for a in np.arange(4)*pi/2+.4:q=np.array([cos(a),0,sin(a)])*.052;L.append(varilla(o+q+[0,-.03,0],o+q+[0,-.2,0],.0035,.0035,NEGRO,5))
    return P,junta(L)
def busca(u):
    # perdido: gira para un lado y para otro, una mano en la frente
    f=u*2*pi;P=Pose((.015*sin(f),-SUELO-.012,0),RY(.35*sin(f)));P.columna(RY(.55*sin(f))@RX(.05),None,RY(.95*sin(f+.25))@RX(.02))
    P.pierna('L',[.13,.076,.08],[.25,.2,1],RY(.25));P.pierna('R',[-.13,.076,-.05],[-.3,.2,1],RY(-.3))
    h_=P.en('head')+P.g[ix['head']]@np.array([-.105,.095,.11]);P.brazo('R',h_,(-1,.1,-.2),P.g[ix['head']]@np.array([1.,.1,.35]),.25);P.brazo('L',P.en('upperarm01.L')+np.array([.16,-.44,.14]),(1,-.3,-.7),(.2,0,1.),.2);return P,None
def quieta(u):
    # de pie, con los brazos sueltos; se mece apenas
    f=u*2*pi;b=sin(f);P=Pose((.014*b,-SUELO-.004,0),RY(.05*b));P.columna(RZ(.03*b)@RX(-.01),None,RY(.10*b)@RZ(.07*b)@RX(.04))
    P.pierna('L',[.09,.073,.02],[.1,.2,1],RY(.12));P.pierna('R',[-.09,.073,-.02],[-.1,.2,1],RY(-.12))
    for l,s in(('L',1),('R',-1)):P.brazo(l,P.en('upperarm01.'+l)+np.array([s*.10,-.525,.03+.01*b*s]),(s*.5,-.2,-1),(0,.1,1.),.35)
    return P,None
def peina(u):
    # se peina con las espinas del cactus, la cabeza ladeada
    f=u*2*pi;P=Pose((.008*sin(f),-SUELO-.004,0),RY(0));P.columna(RZ(-.03),None,RZ(-.20)@RY(-.18)@RX(.05))
    P.pierna('L',[.09,.073,.02],[.1,.2,1],RY(.12));P.pierna('R',[-.09,.073,-.02],[-.1,.2,1],RY(-.12))
    g=(1-cos(f))/2;hd_=P.en('head');M=hd_+np.array([-.165-.02*g,.085-.40*g,.03+.05*sin(f)]);P.brazo('R',M,(-1,-.5,-.35),(0,1.,.25),.9)
    P.brazo('L',hd_+np.array([.09,-.33,.17]),(1,-.8,-.1),(-1,.3,.3),.5);L=[varilla(M+np.array([.0,-.075,0]),M+np.array([.0,.085,.0]),.010,.012,(.10,.30,.10),9)]
    for i in range(8):q=M+np.array([0,-.065+i*.02,0]);L.append(varilla(q,q+np.array([.062,.004*sin(i*2),0]),.0026,.0004,(.86,.80,.60),5))
    return P,junta(L)
def cura(u):
    # de rodillas, moja un paño y lo pone en la frente de un enfermo acostado
    f=u*2*pi;P=Pose((0,-H[0][1]+.50,0),RX(.10));P.columna(RX(.34+.03*sin(f)),None,RY(.05)@RX(.60));P.pierna('L',[.10,.09,-.36],[.15,-1,.55],RX(1.25));P.pierna('R',[-.10,.09,-.36],[-.15,-1,.55],RX(1.25))
    M=np.array([-.09+.04*sin(f),.56+.012*cos(f),.58]);P.brazo('R',M,(-1,-.3,-.2),(1,0,.2),.25);P.brazo('L',np.array([.20,.52,.50]),(1,-.3,-.2),(-1,0,.3),.25)
    return P,junta([(np.array([[x,.49+.010*cos(x*30),z] for x in(-.17,-.10,-.03,.02) for z in(.54,.60,.66)]),np.broadcast_to(CLARO,(12,3)),[t for i in range(3) for j in range(2) for q in [i*3+j] for t in([q,q+1,q+3],[q+1,q+4,q+3])])])
def presume(u):
    # manos en la cintura y la barbilla en alto
    f=u*2*pi;b=sin(f);P=Pose((.01*b,-SUELO-.004,0),RY(.20*b));P.columna(RY(.12*b)@RX(-.07),None,RY(.42*b)@RX(-.18));P.pierna('L',[.11,.073,.05],[.2,.2,1],RY(.25));P.pierna('R',[-.09,.073,-.02],[-.1,.2,1],RY(-.12))
    for l,s in(('L',1),('R',-1)):P.brazo(l,np.array([s*.185,1.0,.075]),(s,-.05,-.55),(-s*.6,-.55,.45),.6)
    return P,None
def guia(u):
    # camina jalando la carreta con una cuerda al hombro
    P,_=anda(u,.6);f=u*2*pi;c=P.en('upperarm01.R');M=np.array([-.13,1.24+.006*cos(2*f),.19]);P.brazo('R',M,(-1,-.8,-.1),(.3,-.4,-1.),1);P.brazo('L',np.array([.10,1.10+.006*cos(2*f),.25]),(1,-.8,-.1),(.3,-.4,-1.),1)
    q=np.linspace(0,1,10)[:,None];r=lambda a,b,k:list(np.array(a)*(1-q)+np.array(b)*q+np.array([0,-k,0])*np.sin(q*pi));X,I=tubo(r([.10,1.10,.25],[-.13,1.24,.19],.01)+r([-.15,1.27,.10],[-.22,.92,-1.5],.05),.011,7);return P,junta([(X,np.broadcast_to((.52,.40,.22),(len(X),3)),I)])
def monta(u):
    # a caballo: la silla queda a 0.80 m en este archivo
    f=u*2*pi;b=sin(2*f);P=Pose((0,.90+.014*b,0),RY(0));P.columna(RX(.03+.02*b),None,RX(.10-.02*b))
    for l,s in(('L',1),('R',-1)):P.pierna(l,[s*.35,.20,.16],[s*.55,.25,1],RY(s*.25)@RX(-.10));P.brazo(l,np.array([s*.07,1.12+.010*b,.36]),(s,-.7,-.4),(-s*.4,-.1,1.),.95)
    return P,None
def brinda(u):
    # celebra con una jícara en alto
    f=u*2*pi;b=sin(f);P=Pose((.02*b,-SUELO-.012,0),RY(.10*b));P.columna(RY(.06*b)@RX(-.03),None,RY(-.12*b)@RX(-.08+.03*b))
    P.pierna('L',[.12,.078,.04],[.2,.2,1],RY(.22));P.pierna('R',[-.12,.078,-.04],[-.25,.2,1],RY(-.25))
    M=np.array([-.24,1.47+.05*b,.30]);P.brazo('R',M,(-1,-.6,-.1),(1,.1,.2),.8);P.brazo('L',np.array([.27,1.04+.02*b,.20]),(1,-.3,-.7),(-.5,.2,.9),.4)
    A=np.arange(14)*2*pi/14;X=[];I=[]
    for r,y in((.012,-.035),(.040,-.022),(.056,.006),(.058,.034),(.050,.034),(.046,.012)):X+=[M+np.array([sin(a)*r-.0+.055,y+.01,cos(a)*r]) for a in A]
    for i in range(5):
        for j in range(14):q,e,g,h_=i*14+j,i*14+(j+1)%14,(i+1)*14+j,(i+1)*14+(j+1)%14;I+=[[q,e,g],[e,h_,g]]
    return P,junta([(np.array(X),np.broadcast_to((.40,.20,.08),(len(X),3)),I)])
def pizca(u):
    # corta café: la mano derecha va a la rama, toma granos y los echa al canasto que cuelga de la cintura
    k=lambda K:interp(u,K);f=u*2*pi;m=k([(0,(-.40,1.30,.30)),(.12,(-.43,1.32,.30)),(.24,(-.37,1.27,.30)),(.34,(-.40,1.31,.31)),(.52,(-.07,1.08,.37)),(.62,(-.06,1.04,.36)),(.80,(-.30,1.22,.36))]);g=float(k([(0,(1,)),(.34,(1,)),(.55,(0,)),(.64,(0,)),(.85,(.8,))])[0])
    P=Pose((-.015*g,-SUELO-.004,0),RY(-.10*g));P.columna(RY(-.12*g)@RX(.03+.05*(1-g)),None,RY(-.42*g)@RX(.02+.34*(1-g)));P.pierna('L',[.10,.073,.05],[.2,.2,1],RY(.2));P.pierna('R',[-.10,.073,-.02],[-.2,.2,1],RY(-.15))
    P.brazo('R',m,(-1,-.7,-.3),(-.35*g+.5*(1-g),.75*g-.35,.7),.35+.4*(1-abs(2*g-1)));c=np.array([.0,.955,.265]);P.brazo('L',c+np.array([.150,.055,.02]),(1,-.4,-.4),(-.3,-.2,.9),.7)
    # canasto tejido: aros y varas, con los granos rojos adentro
    a=np.arange(28)*2*pi/28;L=[];PA=(.46,.28,.11)
    for q,y in enumerate(np.linspace(-.085,.075,8)):
        r=.100+.045*((y+.085)/.16)**.7;X,I=tubo([[c[0]+sin(t)*r*(1+.03*((j+q)%2)),c[1]+y,c[2]+cos(t)*r*.80*(1+.03*((j+q)%2))] for j,t in enumerate(a)],.0115,6,True);L.append((X,np.broadcast_to(np.array(PA)*(.8+.25*(q%2)),(len(X),3)),np.array(I)))
    X,I=tubo([[c[0]+sin(t)*.150,c[1]+.085,c[2]+cos(t)*.120] for t in a],.013,7,True);L.append((X,np.broadcast_to(np.array(PA)*1.15,(len(X),3)),np.array(I)))
    rs=np.random.RandomState(4)
    for q in range(70):
        t=rs.rand()*2*pi;r=rs.rand()**.5;o=c+np.array([sin(t)*r*.125,.050+.030*(1-r*r)+.006*rs.rand(),cos(t)*r*.098]);L.append(varilla(o-[0,.010,0],o+[0,.010,0],.0125,.0085,np.array((.42,.020,.022))*(.7+.6*rs.rand()),6))
    # dos granos en la punta de los dedos cuando regresa de la rama
    for d in((0,.0,.10),(.016,-.012,.095)):
        o=m+np.array(d)*[1,1,.8] if .10<u<.60 else c+np.array([d[0],.03,0]);L.append(varilla(o-[0,.010,0],o+[0,.010,0],.0120,.0090,np.array((.48,.020,.022)),7))
    return P,junta(L)
CL=dict(charroJ=(monta,12,'charro'),peonF=(brinda,14,'campesino'),charroV=(espera,12,'charro'),charroM=(anda,28,'charro'),charroO=(ofrece,12,'charro'),peonM=(lambda u:anda(u,.8,True),28,'campesino'),peonP=(busca,24,'campesino'),guia=(guia,28,'calaca'),
  pizca=(pizca,30,'larga'),sola=(quieta,16,'larga'),peina=(peina,28,'larga'),cura=(cura,14,'buena'),presume=(presume,20,'presumida'))
if __name__=='__main__':exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hace.py')).read().split("if __name__=='__main__':\n")[1].replace('\n    ','\n').lstrip().replace('ropa(k) for k','puesta(k) for k').replace('CLIPS[','CL['))
