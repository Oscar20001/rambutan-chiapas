# Piratas y defensores de los siglos XVI y XVII. EURO=1 python3 -I hace4.py salida clip clip…   Usa las herramientas de hace.py, hace2.py y hace3.py
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import hace as h
from hace import *
from hace2 import bola,cono,loft,traje,fino,ataca as golpe
from hace3 import limpia,revol,botas,anda
LINO=(.70,.63,.49);CAFE=(.10,.052,.024);CAFE2=(.20,.115,.055);BOTA=(.045,.026,.016);GRANA=(.40,.018,.022);AZULM=(.035,.07,.16);ORO=(.78,.52,.13);ACERO=(.55,.56,.57);PELO=(.045,.026,.014);RUBIO=(.62,.40,.15);NEG=(.014,.013,.015);HUE=(.80,.76,.66)
def corte(z,grupo,cond,sep,color):
    # como recorte, pero con la tela subdividida antes de cortar: orillas limpias
    fs=tri(F[grupo]);ids=sorted({c[0] for t in fs for c in t});m={v:i for i,v in enumerate(ids)};I=np.array([[m[c[0]] for c in t] for t in fs]);P=V[ids]
    P,I,w=fino(P,I,W[ids]);I=np.array(I);ok=np.array([cond(p) for p in P]);I=I[ok[I].all(1)];u=np.unique(I);k=np.zeros(len(P),int);k[u]=np.arange(len(u));I=k[I];P=P[u];P=P+normales(P,I)*sep
    z.mete(P,np.array([color(p) for p in P]),w[u],I)
def pelo(z,col,largo=None,sep=.009,alto=.812):
    recorte(z,'body',lambda p:p[1]>.62 and p[1]>.708+.68*(p[2]-.020)*(p[2]>.020)-3*(.020-p[2])*(p[2]<.020),sep,lambda p:np.array(col)*(.8+.5*np.random.rand()))
    if not largo:return
    rs=np.random.RandomState(5)
    for q in range(120):
        a=pi+(rs.rand()-.5)*4.0;e=rs.rand();x0,z0=sin(a)*(.092+.014*e),-.010+cos(a)*(.098+.016*e);L=largo*(.8+.35*rs.rand());f=rs.rand()*6
        P=[[x0*.3,alto,-.012+(z0+.012)*.3],[x0*.8,alto-.020,z0*.8]]+[[x0*(1+.42*sm(u*1.3))+.013*sin(u*10+f),alto-.055-u*L,z0*(1+.12*u)-.020*u+.010*cos(u*10+f)] for u in np.linspace(0,1,9)]
        X,I=tubo(P,np.interp(np.linspace(0,1,11),[0,.15,.8,1],[.005,.011,.010,.002]),5);w=np.zeros((len(X),len(B)));k=sm((X[:,1]-.46)/.16);w[:,ix['head']]=k;w[:,ix['spine01']]=1-k;z.mete(X,np.array(col)*(.75+.6*rs.rand()),w,I)
def barba(z,col,lleno=True):
    if lleno:recorte(z,'body',lambda p:.592<p[1]<.668 and p[2]>.012 and not(p[1]>.652 and abs(p[0])<.030),.010,lambda p:np.array(col)*(.75+.5*np.random.rand()))
    # el bigote va justo debajo de la nariz, pegado a la piel de cada cara (se mide desde los ojos)
    ojo=V[sorted({c[0] for f in F['helper-l-eye'] for c in f})].mean(0)[1];cr=V[[i for i in set(src) if V[i,2]>.085 and abs(V[i,1]-ojo+.05)<.03]]
    piel=lambda x,y:cr[np.argsort((cr[:,0]-x)**2+(cr[:,1]-y)**2)[:5],2].max()
    for s in(1,-1):loft(z,[((s*x,ojo-d,piel(s*x,ojo-d)+.002),a,b,.006) for x,d,a,b in((.002,.0475,.005,.0050),(.013,.0485,.006,.0060),(.025,.0510,.006,.0055),(.034,.0560,.005,.0040),(.040,.0620,.002,.0020))],lambda p:np.array(col)*(.8+.4*np.random.rand()),10)
def zapato(z,cb):
    # calzado liso: envolvente convexa del pie por rebanadas, para que no se marquen los dedos
    from scipy.spatial import ConvexHull
    todo=np.array(sorted(set(src)))
    for l,q in(('L',1),('R',-1)):
        T=V[[i for i in todo if V[i,1]<-.755 and V[i,0]*q>0]];h=ConvexHull(T);C=T[h.vertices].mean(0);N=h.equations;a=np.arange(28)*2*pi/28;filas=[]
        for k in np.linspace(-.5*pi+.02,.5*pi-.02,15):
            for t in a:
                d=np.array((cos(k)*cos(t),sin(k),cos(k)*sin(t)));m=N[:,:3]@d;r=min((-(N[i,3]+N[i,:3]@C)/m[i]) for i in np.where(m>1e-6)[0]);filas.append(C+d*(r+.017))
        I=[]
        for i in range(14):
            for j in range(28):
                p0,p1=i*28+j,i*28+(j+1)%28;I+=[[p0,p0+28,p1],[p1,p0+28,p1+28]]
        X=np.array(filas);X[:,1]=np.maximum(X[:,1],SUELO-.012);w=np.zeros((len(X),len(B)));w[:,ix['foot.'+l]]=1
        z.mete(X,np.array([np.array(cb)*(.45 if p[1]<SUELO+.012 else .8) for p in X]),w,np.array(I))
def cuerpo(z,camisa,calzon,rodilla=-.42,botin=-.36,cb=BOTA):
    traje(z,lambda p:np.array(camisa(p) if callable(camisa) else camisa) if p[1]>.075 else np.array(calzon)*(1+.12*sin(p[1]*60+p[0]*20)),.024,0,rodilla,.70)
    botas(z,cb,botin,.020);zapato(z,cb)
    for l,s in(('L',1),('R',-1)):
        c=(J('lowerleg01.'+l)[0]*.99,botin-.045,J('lowerleg01.'+l)[2]-.010);revol(z,[(.072,.0),(.094,.045),(.100,.085),(.092,.086),(.080,.05)],tuple(1.9*x for x in cb),22,'lowerleg01.'+l,c=c)
def cuello(z,col,alto=.050,r=.072,vuelta=.045):
    # cuello doblado de camisa o de casaca
    revol(z,[(r+.006,-.045),(r-.002,.0),(r-.004,alto),(r+.003,alto+.006),(r+.012,alto-.004),(r+vuelta*.7,alto-.030),(r+vuelta,alto-.058)],col,44,'neck01',c=(0,.545,.008),onda=lambda a,q:-.030*max(0,cos(a))**3-.012*abs(sin(a))**2)
def faja(z,col,y=.095,cae=True):
    A=np.arange(40)*2*pi/40
    for d,r in((0,.022),(.032,.020)):
        P,I=tubo([[sin(a)*.182,y+d+.006*sin(3*a),.010+cos(a)*.136] for a in A],r,8,True);z.mete(P,np.array(col)*(1-.2*(d>0)),rig('root',len(P)),I)
    if cae:cono(z,[(.115,y,.120),(.135,y-.08,.132),(.140,y-.20,.128),(.150,y-.30,.122)],[.020,.026,.030,.034],col,8,'root')
def chaleco(z,col,baja=.075):
    corte(z,'helper-tights',lambda p:baja<p[1]<.572 and abs(p[0])<.168 and not(p[2]>0 and abs(p[0])<.035+.10*max(0,p[1]-.25)),.036,lambda p:np.array(col)*(1+.15*sin(p[1]*70)))
def casaca(z,col,vuelta,oro=True):
    # casaca larga abierta al frente, con vueltas en los puños y botones dorados
    ab=lambda p:not(p[2]>0 and abs(p[0])<.038+.05*max(0,.10-p[1]))
    corte(z,'helper-tights',lambda p:.06<p[1]<.585 and abs(p[0])<.60 and ab(p) and not(p[1]>.55 and abs(p[0])<.062),.042,lambda p:np.array(vuelta if abs(p[0])>.50 or(p[2]>0 and abs(p[0])<.062) else col))
    corte(z,'helper-skirt',lambda p:-.36<p[1]<.12 and ab(p),.042,lambda p:np.array(vuelta if p[1]<-.335 or(p[2]>0 and abs(p[0])<.085) else col)*(1-.18*(sin(np.arctan2(p[0],p[2])*13)>.4)))
    if oro:
        for y in np.linspace(.10,.44,8):
            t=V[[i for i in set(src) if abs(V[i,1]-y)<.014 and abs(V[i,0]-.05)<.02]];disco(z,[.052,y,t[:,2].max()+.050],[.1,0,1],.0095,ORO,'spine02' if y>.2 else 'root',9)
def panuelo(z,col):
    recorte(z,'body',lambda p:p[1]>.748-.55*max(0,-p[2]),.020,lambda p:np.array(col)*(1.25 if (int((p[0]+1)*34)+int((p[2]+1)*34)+int(p[1]*34))%4==0 else 1))
    A=np.arange(36)*2*pi/36;P,I=tubo([[sin(a)*.092,.757-.035*(1-cos(a))/2,.004+cos(a)*.112] for a in A],.011,7,True);z.mete(P,np.array(col)*.8,rig('head',len(P)),I)
    cono(z,[(0,.722,-.118),(.02,.700,-.140),(.03,.640,-.150)],[.018,.022,.005],col,8);cono(z,[(0,.722,-.118),(-.03,.705,-.138),(-.05,.660,-.140)],[.018,.020,.005],col,8)
def sombrero(z,col,r=.235,tres=False,pluma=None,cinta=None,R=rot((1,0,0),-.06)):
    c=(0,.800,.004);on=(lambda a,q:.105*max(0,(q-.125)/.10)**1.1*(1-cos(3*a))/2) if tres else (lambda a,q:.085*max(0,(q-.13)/.10)**1.3*max(0,sin(a+.3))**2+.008*cos(2*a))
    revol(z,[(.112,-.018),(.150,-.018),(r*.85,-.012),(r,-.004),(r-.002,.004),(r*.85,-.002),(.124,-.004),(.119,.040),(.110,.085),(.085,.108),(.04,.114),(.001,.115)],lambda i:ORO if tres and i in(3,4) else tuple(x*(1.0 if i<6 else 1.25) for x in col),52,R=R,c=c,onda=on)
    if cinta:revol(z,[(.1235,.0),(.127,.012),(.1225,.026)],cinta,40,R=R,c=c)
    if pluma:
        P=[];I=[];n=16
        for i in range(n):
            u=i/(n-1);o=np.array([.118+.03*sin(u*pi),.835+.09*sin(u*pi*.62)-.02*u,.04-.34*u]);w=.050*sin(pi*min(1,u*1.15+.10))**.7+.004;P+=[o+[w*.55,-.35*w,0],o+[0,.012,0],o+[-w*.35,w*.95,0]]
        for i in range(n-1):
            for j in(0,1):q=i*3+j;I+=[[q,q+1,q+3],[q+1,q+4,q+3],[q+1,q,q+3],[q+4,q+1,q+3]]
        P=np.array(P);z.mete(P,np.array([np.array(pluma)*(.86+.2*((i//3)%2)) for i in range(len(P))]),rig('head',len(P)),I)
def pirata():
    z=limpia(set(range(11,19)));pelo(z,PELO,.13,alto=.745);barba(z,PELO);cuerpo(z,LINO,CAFE2);chaleco(z,CAFE);faja(z,GRANA);cuello(z,LINO);panuelo(z,GRANA)
    P,I=tubo([[.16*(1-2*u)+.0,.52-.46*u,(.150+.035*sin(u*pi)) if True else 0] for u in np.linspace(0,1,12)],.012,6);w=np.zeros((len(P),len(B)));k=np.clip((P[:,1]-.08)/.2,0,1);w[:,ix['spine01']]=k;w[:,ix['root']]=1-k;z.mete(P*[1,1,.93],np.array(CAFE)*1.4,w,I);return z
def marinero():
    z=limpia(set(range(11,19)));pelo(z,PELO,.10);barba(z,PELO,False);cuerpo(z,lambda p:(.62,.58,.50) if int((p[1]+2)*26)%2 else (.10,.16,.28),(.16,.15,.13));faja(z,CAFE2,cae=False);cuello(z,(.62,.58,.50),.030);sombrero(z,(.05,.035,.026),.215,True,R=rot((1,0,0),-.04));return z
def capitan():
    # Drake: jubón negro acuchillado, gorguera y calzas abombadas
    z=limpia(set(range(11,19)));pelo(z,(.16,.070,.025));barba(z,(.18,.075,.025))
    traje(z,lambda p:np.array((.05,.040,.055) if p[1]>.07 else (.42,.37,.28))*(1.9 if p[1]>.07 and int((np.arctan2(p[0],p[2])+4)*9)%4==0 else 1),.026,0,-.62,.70);botas(z,BOTA,-.60,.018)
    for l in 'LR':
        c=J('upperleg01.'+l);revol(z,[(.085,.045),(.128,.0),(.142,-.075),(.132,-.150),(.095,-.195),(.075,-.200)],lambda i:(.055,.045,.06),34,'upperleg01.'+l,c=(c[0]*1.02,c[1]+.01,c[2]+.005),onda=lambda a,r:0)
        for a in np.arange(12)*2*pi/12:
            q=[(c[0]*1.02+sin(a)*r,c[1]+.01+y,c[2]+.005+cos(a)*r) for r,y in((.126,.005),(.145,-.075),(.135,-.150),(.098,-.194))];cono(z,q,[.006,.009,.009,.005],ORO,6,'upperleg01.'+l)
    revol(z,[(.072,-.012),(.135,.006),(.158,.020),(.160,.030),(.135,.026),(.070,.012)],HUE,110,'neck01',c=(0,.562,.012),onda=lambda a,r:.013*sin(a*22)*max(0,(r-.07)/.09))
    for y in np.linspace(.12,.46,9):
        t=V[[i for i in set(src) if abs(V[i,1]-y)<.014 and abs(V[i,0])<.02]];disco(z,[0,y,t[:,2].max()+.030],[0,0,1],.0095,ORO,'spine02' if y>.2 else 'root',9)
    faja(z,CAFE,.085,False);sombrero(z,NEG,.150,False,HUE,ORO,rot((0,0,1),.10));return z
def lorencillo():
    h.CEJA=tuple(.55*x for x in RUBIO);z=limpia(set(range(11,19)));h.CEJA=None;pelo(z,RUBIO,.30);barba(z,RUBIO,False);cuerpo(z,LINO,(.10,.09,.08));casaca(z,GRANA,(.72,.62,.42));faja(z,(.55,.42,.20),.10,False);cuello(z,GRANA,.050,.080,.060)
    cono(z,[(0,.505,.118),(.004,.465,.150),(0,.410,.165)],[.030,.034,.040],HUE,12,'spine01');sombrero(z,(.022,.018,.018),.245,False,HUE,ORO);return z
def rival():
    z=limpia(set(range(11,19)));pelo(z,NEG,.26);barba(z,NEG);cuerpo(z,LINO,(.06,.055,.05));casaca(z,AZULM,(.50,.50,.48));faja(z,CAFE2,.10,False);cuello(z,AZULM,.050,.080,.060);cono(z,[(0,.505,.118),(.004,.465,.150),(0,.410,.165)],[.030,.034,.040],HUE,12,'spine01');sombrero(z,NEG,.225,True);return z
def colon():
    # navegante de 1493: sayo oscuro largo, ropón café con vueltas claras, pelo cano hasta la nuca, sin barba y gorra
    z=limpia(set(range(11,19)));pelo(z,(.34,.30,.26),.20);cuerpo(z,(.10,.028,.030),(.050,.042,.040));casaca(z,(.105,.058,.030),(.42,.34,.22),False);faja(z,(.05,.032,.022),.07,False);cuello(z,(.62,.58,.50),.030)
    sombrero(z,(.060,.022,.026),.150,False,R=rot((0,0,1),.12));return z
def oficial():
    # funcionario del rey en 1785: casaca azul de vueltas rojas, calzón claro, corbata blanca y tricornio
    z=limpia(set(range(11,19)));pelo(z,CAFE2,.16);cuerpo(z,LINO,(.60,.56,.46));casaca(z,(.035,.060,.130),(.42,.07,.06),True);cuello(z,(.42,.07,.06),.050,.080,.058)
    cono(z,[(0,.520,.112),(.004,.480,.146),(0,.420,.158)],[.030,.036,.034],HUE,12,'spine01');sombrero(z,(.022,.020,.024),.225,True);return z
def vecino():
    # defensor de Campeche: camisa, coleto de cuero y sombrero de ala
    z=limpia(set(range(11,19)));pelo(z,NEG);barba(z,NEG,False);cuerpo(z,(.66,.60,.50),(.13,.075,.045));chaleco(z,(.42,.25,.10),.0);faja(z,(.09,.055,.03),.08,False);cuello(z,(.66,.60,.50));sombrero(z,(.16,.10,.055),.225);return z
def pantalon(z,camisa,calzon,cb=BOTA):
    # camisa y pantalón largo con zapato bajo
    traje(z,lambda p:np.array(camisa) if p[1]>.075 else np.array(calzon)*(1+.10*sin(p[1]*50+p[0]*18)),.026,0,-.735,.70);botas(z,cb,-.70,.016,False);zapato(z,cb)
def catrin():
    # señor elegante: levita oscura, corbatín blanco y sombrero de copa
    z=limpia(set(range(11,19)));pelo(z,CAFE2,.06);barba(z,CAFE2,False);pantalon(z,LINO,(.20,.19,.18));casaca(z,(.030,.032,.045),(.055,.055,.07),True);cuello(z,(.030,.032,.045),.050,.080,.058)
    cono(z,[(0,.520,.112),(.004,.480,.142),(0,.430,.152)],[.030,.036,.030],HUE,12,'spine01');c=(0,.795,.004);R=rot((1,0,0),-.05)
    revol(z,[(.112,-.018),(.150,-.018),(.182,-.010),(.190,.002),(.180,-.002),(.124,-.002),(.119,.030),(.113,.110),(.121,.200),(.117,.207),(.001,.207)],(.020,.019,.022),52,R=R,c=c);revol(z,[(.1245,.002),(.126,.016),(.1205,.034)],(.10,.09,.09),44,R=R,c=c);return z
def nino():
    # niño: camisa de manta, calzón corto y descalzo
    z=limpia(set(range(11,19)));pelo(z,NEG,.0);traje(z,lambda p:np.array((.66,.61,.50) if p[1]>.03 else (.30,.24,.17))*(1+.06*sin(p[1]*70+p[0]*30)),.028,0,-.50,.60);cuello(z,(.66,.61,.50),.022);return z
def cano():
    # ingeniero de campo de los años sesenta: camisa clara, pantalón caqui y sombrero de palma
    z=limpia(set(range(11,19)));pelo(z,NEG);barba(z,NEG,False);pantalon(z,(.62,.66,.70),(.36,.28,.17));recorte(z,'body',lambda p:.42<p[1]<.632 and abs(p[0])<.21 and p[2]<.03,.014,lambda p:np.array((.62,.66,.70)));faja(z,(.10,.055,.03),.085,False);cuello(z,(.62,.66,.70),.034);sombrero(z,(.62,.48,.26),.215,False,None,(.12,.07,.04));return z
def cinturon(z,col,y=.100,alto=.024,sep=.056):
    # cinturón ancho que sigue el contorno del cuerpo por encima de la casaca
    T=V[[i for i in set(src) if abs(V[i,1]-y)<.03 and abs(V[i,0])<.24]];c=np.array([0,T[:,2].mean()]);a=np.arange(60)*2*pi/60;D=np.stack([np.sin(a),np.cos(a)],1);R=((T[:,[0,2]]-c)@D.T).max(0)+sep
    # contorno: envolvente de las rectas de apoyo, suavizada
    r=np.array([min(R[k]/max(1e-6,D[k]@d) for k in range(60) if D[k]@d>.3) for d in D]);r=np.convolve(np.pad(r,3,'wrap'),np.ones(7)/7,'valid');Q=[];I=[]
    for k in range(60):
        for q,(e,h2) in enumerate(((-.014,-alto),(0,-alto),(0,alto),(-.014,alto))):Q.append([c[0]+D[k,0]*(r[k]+e),y+h2,c[1]+D[k,1]*(r[k]+e)]);I+=[[k*4+q,((k+1)%60)*4+q,k*4+q+1],[k*4+q+1,((k+1)%60)*4+q,((k+1)%60)*4+q+1]] if q<3 else []
    z.mete(np.array(Q),np.array(col),rig('root',len(Q)),I);disco(z,[0,y,c[1]+r[0]+.004],[0,0,1],.026,ORO,'root',4)
def soldado():
    # soldado de 1842: casaca azul de vueltas rojas, pantalón blanco, correas cruzadas y chacó negro
    z=limpia(set(range(11,19)));pelo(z,NEG);barba(z,NEG,False);pantalon(z,(.70,.67,.60),(.66,.64,.58));AZ=(.035,.060,.150);RO=(.42,.045,.040)
    corte(z,'helper-tights',lambda p:.03<p[1]<.585 and abs(p[0])<.60 and not(p[1]>.55 and abs(p[0])<.062),.042,lambda p:np.array(RO if abs(p[0])>.52 or p[1]<.052 or(p[2]>0 and abs(p[0])<.060 and p[1]>.16) else AZ))
    # correas cruzadas: tiras de cuero blanco por encima de la casaca, pegadas al pecho
    fr=lambda x,y:V[[i for i in set(src) if abs(V[i,1]-y)<.03 and abs(V[i,0]-x)<.03]][:,2].max()
    for s in(1,-1):
        L=[(s*(.150-.30*u),.525-.40*u) for u in np.linspace(0,1,15)];Z=np.convolve(np.pad([fr(x,y) for x,y in L],2,'edge'),np.ones(5)/5,'valid');Q=[];I=[]
        for k,((x,y),z0) in enumerate(zip(L,Z)):
            n=np.array([.80,s*.60,0])*.027;c=np.array([x,y,z0+.064+(.004 if s>0 else 0)]);Q+=[c-n-[0,0,.012],c-n,c+n,c+n-[0,0,.012]]
            if k:
                for q in range(3):a=(k-1)*4+q;I+=[[a,a+1,a+4],[a+1,a+5,a+4]]
        Q=np.array(Q);w=np.zeros((len(Q),len(B)));k=np.clip((Q[:,1]-.10)/.18,0,1);w[:,ix['spine02']]=k;w[:,ix['root']]=1-k;z.mete(Q,np.array((.74,.71,.64)),w,I)
    disco(z,[0,.325,fr(0,.325)+.076],[0,0,1],.024,ORO,'spine02',14)
    for y in np.linspace(.19,.49,7):
        for s in(1,-1):
            t=V[[i for i in set(src) if abs(V[i,1]-y)<.014 and abs(V[i,0]-.05*s)<.02]];disco(z,[.050*s,y,t[:,2].max()+.050],[.1*s,0,1],.0095,ORO,'spine02',9)
    cinturon(z,(.74,.71,.64));cuello(z,RO,.050,.076,.020);c=(0,.798,.006);R=rot((1,0,0),-.04)
    revol(z,[(.112,-.020),(.119,-.018),(.117,.030),(.116,.100),(.128,.170),(.130,.178),(.001,.182)],(.022,.020,.022),48,R=R,c=c);revol(z,[(.1205,-.012),(.1225,.004),(.1185,.020)],RO,40,R=R,c=c);revol(z,[(.128,.156),(.1325,.170),(.129,.180)],ORO,40,R=R,c=c)
    cono(z,[(0,.785,.110),(0,.782,.150),(0,.774,.176)],[.060,.052,.020],(.020,.018,.020),10);disco(z,[0,.880,.128],[0,0,1],.030,ORO,'head',16);cono(z,[(0,.955,.126),(0,1.02,.128),(0,1.055,.122)],[.016,.026,.006],RO,10);return z
def padre():
    # sacerdote: sotana negra con botones, alzacuello blanco y cruz al pecho
    z=limpia(set(range(11,19)));NG=(.022,.021,.026);pelo(z,CAFE2,.0);pantalon(z,NG,NG)
    corte(z,'helper-tights',lambda p:.03<p[1]<.585 and abs(p[0])<.60 and not(p[1]>.55 and abs(p[0])<.055),.040,lambda p:np.array(NG)*(1+.2*sin(p[1]*60)))
    corte(z,'helper-skirt',lambda p:-.62<p[1]<.12,.040,lambda p:np.array(NG)*(1-.35*(sin(np.arctan2(p[0],p[2])*13)>.4)));faja(z,(.040,.036,.044),.10,True);cuello(z,(.80,.79,.75),.034,.068,.012)
    for y in np.linspace(.17,.48,9):
        t=V[[i for i in set(src) if abs(V[i,1]-y)<.014 and abs(V[i,0])<.025]];disco(z,[0,y,t[:,2].max()+.046],[0,0,1],.0065,(.06,.055,.06),'spine02',8)
    t=V[[i for i in set(src) if abs(V[i,1]-.33)<.02 and abs(V[i,0])<.03]][:,2].max()+.062
    for a,b,r in(((0,.375,t+.004),(0,.275,t),.0075),((-.030,.345,t+.002),(.030,.345,t+.002),.0075)):cono(z,[a,tuple((np.array(a)+np.array(b))/2),b],[r,r,r],ORO,8,'spine02')
    return z
def general():
    # general retirado de 1866: pelo cano y patillas, casaca azul de cuello rojo bordado, charreteras y pantalón blanco
    CANA=(.52,.50,.47);AZ=(.030,.050,.125);RO=(.40,.035,.035);h.CEJA=tuple(.6*x for x in CANA);z=limpia(set(range(11,19)));h.CEJA=None;pelo(z,CANA)
    recorte(z,'body',lambda p:.622<p[1]<.722 and abs(p[0])>.058 and -.005<p[2]<.060,.010,lambda p:np.array(CANA)*(.75+.5*np.random.rand()))
    pantalon(z,LINO,(.68,.66,.60));casaca(z,AZ,RO,False);cuello(z,RO,.056,.077,.022)
    for y in np.linspace(.15,.49,8):
        for s in(1,-1):
            t=V[[i for i in set(src) if abs(V[i,1]-y)<.014 and abs(V[i,0]-.075*s)<.02]];disco(z,[.075*s,y,t[:,2].max()+.050],[.1*s,0,1],.0105,ORO,'spine02',10)
    # galón dorado del cuello, charreteras con flecos y puños
    revol(z,[(.078,.050),(.0815,.054),(.078,.059)],ORO,44,'neck01',c=(0,.545,.008),onda=lambda a,q:-.030*max(0,cos(a))**3-.012*abs(sin(a))**2)
    for l,s in(('L',1),('R',-1)):
        c=J('upperarm01.'+l);top=V[[i for i in set(src) if abs(V[i,0]-c[0])<.03 and V[i,1]>c[1]-.02 and V[i,1]<.60]][:,1].max()+.052;o=(c[0]+.012*s,top,c[2]);hu='clavicle.'+l
        revol(z,[(.001,.012),(.045,.012),(.066,.004),(.070,-.006),(.060,-.014)],ORO,28,hu,c=o);cono(z,[(o[0]-.010*s,top+.006,o[2]),(o[0]-.060*s,top+.020,o[2]),(o[0]-.105*s,top+.026,o[2]-.006)],[.030,.026,.018],ORO,10,hu)
        for a in np.arange(26)*2*pi/26:
            if sin(a)*s<-.35:continue
            x,k=sin(a)*.066,cos(a)*.066;cono(z,[(o[0]+x,top-.004,o[2]+k),(o[0]+x*1.12,top-.030,o[2]+k*1.12),(o[0]+x*1.10,top-.062,o[2]+k*1.10)],[.0075,.0080,.0060],tuple(v*(.85+.25*(sin(a*13)>0)) for v in ORO),6,hu)
    faja(z,(.12,.34,.20),.095,False)
    P,I=tubo([[-.150*(1-2*u),.50-.42*u,.165+.030*sin(u*pi)] for u in np.linspace(0,1,14)],.020,8);w=np.zeros((len(P),len(B)));k=np.clip((P[:,1]-.08)/.2,0,1);w[:,ix['spine01']]=k;w[:,ix['root']]=1-k;z.mete(P*[1,1,.95],np.array(RO)*1.3,w,I)
    for q,(x,y) in enumerate(((.115,.40),(.150,.385),(.128,.335))):
        t=V[[i for i in set(src) if abs(V[i,1]-y)<.02 and abs(V[i,0]-x)<.02]][:,2].max()+.050;cono(z,[(x,y+.036,t),(x,y+.012,t+.003)],[.010,.008],(RO,(.12,.34,.20),AZ)[q],6,'spine02');disco(z,[x,y,t+.006],[.25,0,1],.017,ORO,'spine02',10)
    cono(z,[(0,.525,.110),(.004,.500,.128),(0,.470,.136)],[.026,.028,.022],HUE,12,'spine01');return z
def malito():
    # trabajador enfermo: camisa de dormir abierta y sin sombrero
    z=limpia(set(range(11,19)));pelo(z,NEG);barba(z,NEG,False);pantalon(z,(.70,.67,.58),(.55,.50,.40));cuello(z,(.70,.67,.58),.026);return z
TR=dict(colon=colon,oficial=oficial,malito=malito,general=general,padre=padre,soldado=soldado,catrin=catrin,nino=nino,cano=cano,pirata=pirata,marinero=marinero,capitan=capitan,lorencillo=lorencillo,rival=rival,vecino=vecino)
def puesta(t):return TR[t]()
# ---------- utilería ----------
def sable(a,d,filo,L=.74,curva=.10):
    d=nrm(np.array(d,float));f=nrm(np.array(filo,float)-d*(np.array(filo,float)@d));l=np.cross(d,f);P=[];n=12;I=[]
    for i in range(n):
        u=i/(n-1);o=a+d*(.075+L*u)-f*curva*u*u;w=.021*(1-.25*u) if i<n-1 else .001;P+=[o+f*w,o+l*.0045,o-f*w*.7,o-l*.0045]
    for i in range(n-1):
        for j in range(4):q,e=i*4+j,i*4+(j+1)%4;I+=[[q,e,q+4],[e,e+4,q+4]]
    g=[a+d*.07+f*.055,a+d*.02+f*.075,a-d*.05+f*.055,a-d*.085+f*.01];X,J_=tubo(g,.008,6)
    return junta([(np.array(P),np.broadcast_to(ACERO,(len(P),3)),I),varilla(a-d*.085,a+d*.07,.015,.013,CAFE,8),varilla(a+d*.062-f*.05,a+d*.062+f*.06,.009,.009,ORO,8),(X,np.broadcast_to(ORO,(len(X),3)),J_)])
def antorcha(a,d):
    d=nrm(np.array(d,float));return junta([varilla(a-d*.22,a+d*.34,.013,.018,CAFE2,8),varilla(a+d*.32,a+d*.43,.030,.034,(.05,.03,.02),10)])
def mosquete(a,d,L=1.25):
    d=nrm(np.array(d,float));ar=nrm(np.array([0,1.,0])-d*d[1]);return junta([varilla(a-d*.32,a+d*(L-.42),.013,.011,ACERO,9),varilla(a-d*.30-ar*.018,a+d*.62-ar*.018,.021,.015,CAFE2,8),varilla(a-d*.30-ar*.018,a-d*.62-ar*.085,.024,.052,CAFE2,8),varilla(a-d*.22+ar*.012,a-d*.16+ar*.045,.008,.006,ACERO,6)])
def catalejo(a,d):
    d=nrm(np.array(d,float));return junta([varilla(a-d*.10,a+d*.10,.021,.021,CAFE,14),varilla(a+d*.10,a+d*.26,.025,.025,ORO,14),varilla(a-d*.20,a-d*.10,.017,.017,ORO,14),varilla(a+d*.26,a+d*.28,.029,.029,ORO,14)])
def cofre(c,g,e=1.):
    w,h_,d=.26*e,.15*e,.17*e;L=[]
    def caja(o,a,b,q,col):
        P=np.array([[x*a,y*b,z*q] for x in(-1,1) for y in(-1,1) for z in(-1,1)])+np.array(o);F_=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];Q=[];I=[]
        for f in F_:n=len(Q);Q+=[P[k] for k in f];I+=[[n,n+1,n+2],[n,n+2,n+3]]
        L.append((c+np.array(Q)@g.T,np.broadcast_to(col,(len(Q),3)),I))
    caja([0,0,0],w,h_,d,(.17,.085,.035));caja([0,h_+.035*e,0],w,.035*e,d*.8,(.19,.095,.04));caja([0,h_+.085*e,0],w,.02*e,d*.5,(.19,.095,.04))
    for x in(-.17,.17):caja([x*e,.02*e,0],.018*e,h_+.012*e,d+.008,(.10,.09,.08));caja([x*e,h_+.045*e,0],.018*e,.066*e,d*.82,(.10,.09,.08))
    caja([0,.09*e,d+.005],.03*e,.035*e,.012,ORO);return L
# ---------- movimientos ----------
def pie(P):P.pierna('L',[.15,.078,.09],[.25,.2,1],RY(.35));P.pierna('R',[-.14,.078,-.06],[-.3,.2,1],RY(-.4))
def acecha(u):
    # sable al hombro, mira a los lados
    f=u*2*pi;b=sin(f);P=Pose((.012*b,-SUELO-.012,0),RY(.10));P.columna(RY(.05)@RX(.02+.018*b),None,RY(.40*sin(f))@RX(.04));pie(P)
    M=np.array([-.25,1.05+.006*b,.26]);d=nrm(np.array([-.12,1,-.35+.03*b]));P.brazo('R',M,(-1,-.8,-.4),-d,1);P.brazo('L',np.array([.185,1.0+.004*b,.10]),(1,-.1,-.6),(-.6,-.55,.45),.7);return P,sable(M,d,(0,.35,1))
def tajo(u):
    # el mismo golpe de hace2.py, con sable y la otra mano atrás
    k=lambda K:interp(u,K);g=float(k([(0,(0,)),(.30,(-.55,)),(.46,(.50,)),(.62,(.40,)),(.85,(.0,))])[0]);inc=float(k([(0,(.08,)),(.30,(-.06,)),(.46,(.30,)),(.62,(.26,)),(.85,(.10,))])[0]);av=float(k([(0,(0.,)),(.30,(-.05,)),(.46,(.14,)),(.62,(.12,)),(.85,(.02,))])[0])
    P=Pose((0,-SUELO-.07-.03*max(av,0)/.14,av),RY(.25*g-.25));P.columna(RY(g)@RX(inc),None,RY(-.05)@RX(.06));P.pierna('L',[.12,.078,.30],[.2,.15,1],RY(.10));P.pierna('R',[-.15,.088,-.26],[-.45,.1,1],RY(-.55)@RX(.12 if av>0.05 else 0))
    c=P.en('upperarm01.R');M=k([(0,(-.10,.10,.34)),(.30,(-.16,.40,-.08)),(.40,(-.02,.42,.30)),(.46,(.10,.02,.50)),(.62,(.20,-.18,.42)),(.85,(-.02,.02,.36))]);d=nrm(k([(0,(-.10,1.,.35)),(.30,(-.10,.45,-.95)),(.40,(-.05,1.,.45)),(.46,(.25,-.05,1.)),(.62,(.55,-.50,.75)),(.85,(.10,.85,.60))]))
    P.brazo('R',c+M,(-1,-.35,-.35),-d,1);q=P.en('upperarm01.L');P.brazo('L',q+P.g[ix['spine01']]@np.array([.36,-.10,-.02]),(.3,-1,-.4),(.2,.4,1.),.5);return P,sable(c+M,d,np.cross(np.cross(d,[1,.2,0.]),d)*0+np.cross([1,.2,0],d))
def antor(u):
    # camina con una antorcha en alto y el sable abajo
    P,_=anda(u,.8);f=u*2*pi;M=np.array([.30,1.50+.012*cos(2*f),.26]);P.brazo('L',M,(1,-.6,-.2),(0,1,.12),1);N_=P.en('upperarm01.R')+np.array([-.12,-.42,.20+.10*sin(f)]);d=nrm(np.array([-.18,-.35,1.]));P.brazo('R',N_,(-1,-.3,-.7),-d,1);return P,junta([antorcha(M,(0,1,.12)),sable(N_,d,(0,-1,0))])
def lleva(u):
    # camina con un cofre en los brazos, echado hacia atrás por el peso
    P,_=anda(u,.6);f=u*2*pi;P.columna(RY(-.05*sin(f))@RX(-.13),None,RY(.10*sin(f))@RX(.02));c=np.array([0,1.02+.012*cos(2*f),.36])
    for l,s in(('L',1),('R',-1)):P.brazo(l,c+np.array([s*.235,-.13,.06]),(s,-.6,-.6),(0,.1,1.),.55)
    return P,junta(cofre(c,RY(.03*sin(f))@RX(-.10)))
def mira(u):
    # el capitán levanta el catalejo
    f=u*2*pi;b=sin(f);P=Pose((.008*b,-SUELO-.008,0),RY(.10*b));P.columna(RY(.10*b)@RX(-.02),None,RY(.16*b)@RX(.0));pie(P);hd_=P.en('head');G=P.g[ix['head']];o=hd_+G@np.array([-.034,.078,.150]);d=G@np.array([0.,.03,1.])
    P.brazo('R',o+d*.14,(-1,-.7,.0),G@np.array([1.,.0,0.])*1.0+d*0,.7);P.brazo('L',np.array([.19,1.0,.09]),(1,-.1,-.6),(-.6,-.55,.45),.6);return P,catalejo(o+d*.20,d)
def galan(u):
    # Lorencillo: una mano en el cinturón, la otra apoyada en la espada
    f=u*2*pi;b=sin(f);P=Pose((.010*b,-SUELO-.008,0),RY(.06*b));P.columna(RY(.08*b)@RX(-.05),None,RY(.35*b)@RX(-.05+.03*cos(f)));P.pierna('L',[.16,.078,.12],[.25,.2,1],RY(.40));P.pierna('R',[-.12,.078,-.05],[-.25,.2,1],RY(-.35))
    M=np.array([-.34,.90,.24]);d=nrm(np.array([-.10,-1,.16]));P.brazo('R',M,(-1,-.1,-.6),d*1.0,.9);P.brazo('L',np.array([.21,1.0,.09]),(1,-.1,-.6),(-.6,-.55,.45),.6);return P,sable(M,d,(0,.1,1),.76,.0)
def esgrima(u):
    # duelo: avanza, cruza el acero y se retira
    k=lambda K:interp(u,K);a=float(k([(0,(0,)),(.22,(.05,)),(.36,(.30,)),(.50,(.26,)),(.75,(-.04,))])[0]);P=Pose((0,-SUELO-.10-.16*max(a,0),a*.7),RY(.75));P.columna(RY(.70)@RX(.06+.25*max(a,0)),None,RY(.05)@RX(.05))
    P.pierna('L',[.02+.0,.078,.34+a*1.1],[.05,.15,1],RY(.05)) if False else P.pierna('R',[-.06,.078+.05*sin(pi*sm(a/.3))*(u<.36),.28+a*1.0],[0,.15,1],RY(.0));P.pierna('L',[.10,.078,-.34],[.9,.1,.5],RY(1.2))
    c=P.en('upperarm01.R');M=c+k([(0,(.02,-.14,.40)),(.22,(-.04,.02,.30)),(.36,(.04,.02,.56)),(.50,(.12,-.06,.50)),(.75,(-.08,-.08,.40))]);d=nrm(k([(0,(.10,.55,1.)),(.22,(-.25,.80,.75)),(.36,(.06,.10,1.)),(.50,(.45,.35,.9)),(.75,(-.25,.60,1.))]));P.brazo('R',M,(-.7,-.8,0),-d,1)
    q=P.en('upperarm01.L');P.brazo('L',q+np.array([.18,.10+.05*sin(u*2*pi),-.34]),(.6,-.9,.2),(.2,.9,.2),.35);return P,sable(M,d,(0,1,0),.86,.0)
def dispara(u):
    # rodilla en tierra, apunta el mosquete hacia abajo desde la azotea; retrocede al tirar en u=.5
    r=max(0,1-abs(u-.53)/.06) if u>.47 else 0;P=Pose((0,-H[0][1]+.52,-.02*r),RY(-.55));P.columna(RY(-.62)@RX(.10-.10*r),None,RY(-.10)@RX(.14)@RZ(-.12));P.pierna('L',[.12,.078,.30],[.15,.4,1],RY(.05));P.pierna('R',[-.12,.09,-.34],[-.2,-1,.45],RX(1.25))
    s=P.en('upperarm01.R');d=nrm(np.array([.02,-.22+.05*r,1.]));o=s+np.array([.045,.075,.07-.05*r]);c=o+d*.36;P.brazo('R',c-d*.12+np.array([0,-.035,0]),(-1,-.7,-.1),(.0,1,-.5),.9);P.brazo('L',c+d*.32+np.array([0,-.03,0]),(.6,-1,.1),d,.7);return P,mosquete(c,d)
def tala(u):
    # hachazos de lado al tronco
    k=lambda K:interp(u,K);g=float(k([(0,(.10,)),(.38,(-.85,)),(.54,(.55,)),(.66,(.50,)),(.85,(.2,))])[0]);P=Pose((0,-SUELO-.06,0),RY(.3*g));P.columna(RY(g)@RX(.18),None,RY(.35*g)@RX(.14));P.pierna('L',[.19,.078,.10],[.3,.2,1],RY(.35));P.pierna('R',[-.19,.078,-.06],[-.3,.2,1],RY(-.4))
    G=P.g[ix['spine01']];c=P.en('spine01');M=c+G@k([(0,(.0,.10,.42)),(.38,(-.20,.26,.30)),(.54,(.04,.02,.52)),(.66,(.05,.0,.50)),(.85,(.03,.06,.44))]);d=nrm(G@k([(0,(-.2,.5,.8)),(.38,(-.85,.75,-.2)),(.54,(-.05,-.05,1.)),(.66,(.0,-.08,1.)),(.85,(-.1,.3,.9))]))
    P.brazo('L',M-d*.10,(1,-.6,-.2),-d,1);P.brazo('R',M+d*.20,(-1,-.6,-.2),-d,1);lado=nrm(G@np.array([1.,0,0]));o=M+d*.56;lado=nrm(lado-d*(lado@d));n=np.cross(d,lado);Q=[];I=[]
    for x,w,e in((-.05,.035,.022),(.03,.034,.018),(.11,.055,.008),(.165,.078,.001)):Q+=[o+lado*x+d*w+n*e,o+lado*x+d*w-n*e,o+lado*x-d*w-n*e,o+lado*x-d*w+n*e]
    for i in range(3):
        for j in range(4):q,e=i*4+j,i*4+(j+1)%4;I+=[[q,e,q+4],[e,e+4,q+4]]
    I+=[[0,2,1],[0,3,2]];return P,junta([varilla(M-d*.22,M+d*.64,.017,.015,(.36,.21,.09),8),(np.array(Q),np.broadcast_to(ACERO,(len(Q),3)),I)])
def duerme(u):
    # guardia dormido, sentado contra la pared, cabeza caída
    b=sin(u*2*pi);P=Pose((0,-H[0][1]+.16,0),RY(0));P.columna(RX(-.16+.015*b),None,RY(.25)@RX(.62+.03*b));P.pierna('L',[.17,.085,.80],[.3,.6,1],RX(-1.1)@RY(.3));P.pierna('R',[-.16,.078,.46],[-.35,1,.4],RY(-.3))
    P.brazo('L',np.array([.20,.24,.34]),(1,-.4,-.4),(-.2,.1,1.),.4);P.brazo('R',np.array([-.10,.30,.36]),(-1,-.4,-.4),(.5,.1,1.),.5);d=nrm(np.array([.10,1,-.24]));return P,mosquete(np.array([-.42,.52,.10]),d)
def baston(u):
    # muy derecho, con bastón
    P,_=galan(u);f=u*2*pi;M=np.array([-.34,.93,.25]);d=np.array([-.02,-1,.05]);return P,junta([varilla(M+d*.93,M-d*.03,.010,.012,(.10,.055,.03),10),varilla(M-d*.03,M-d*.075,.021,.017,ORO,12)])
def pinna(c,g,e=1.):
    # piña para llevar en las manos
    L=[];Q=[];I=[];K=[];m=20;n=16
    for i in range(n):
        v=i/(n-1);r=.078*e*sin(pi*min(1,.13+v*.76))**.55
        for j in range(m):
            a=j*2*pi/m;k=1+.07*sin(a*10+i*pi);Q.append([sin(a)*r*k,(v-.5)*.21*e,cos(a)*r*k]);K.append(np.array((.62,.27,.035))*(1-.45*((i+j)%2))*(1-.25*v)+np.array((.02,.06,.0))*v)
    for i in range(n-1):
        for j in range(m):a,b=i*m+j,i*m+(j+1)%m;I+=[[a,b,a+m],[b,b+m,a+m]]
    L.append((c+np.array(Q)@g.T,np.array(K),I))
    for i in range(26):
        v=i/26;a=i*2.4;out=np.array([sin(a),0,cos(a)]);lado=np.array([cos(a),0,-sin(a)]);l=(.10+.07*v)*e;W=[(0,.0),(.35,.35),(.7,.75),(1,1)];Q=[]
        for u,_ in W:
            o=np.array([0,.10*e,0])+out*(.030*e*(1-v)+l*(.75-.62*v)*u**1.2)+np.array([0,1,0])*l*(.45+.5*v)*(u-.25*u*u*(1-v));w=.014*e*(1-u)**.6+.0006;Q+=[o-lado*w,o+lado*w]
        I=[]
        for q in range(3):k=q*2;I+=[[k,k+1,k+2],[k+1,k+3,k+2],[k+1,k,k+2],[k+3,k+1,k+2]]
        L.append((c+np.array(Q)@g.T,np.array([np.array((.06,.17,.065))*(1+.5*(q//2)/3) for q in range(8)]),I))
    return L
def presumeP(u):
    # enseña su piña con las dos manos, muy orgulloso
    f=u*2*pi;b=sin(f);P=Pose((.012*b,-SUELO-.008,0),RY(.10*b));P.columna(RY(.12*b)@RX(-.06),None,RY(.30*b)@RX(-.06));pie(P);c=np.array([.02*b,1.17+.012*cos(2*f),.36])
    for l,s in(('L',1),('R',-1)):P.brazo(l,c+np.array([s*.085,-.065,.0]),(s,-.7,-.5),(-s*.35,.1,1.),.75)
    return P,None  # la piña la pone la escena (Frutas3D.Pina) en c
def manos(u):
    # trabaja con las dos manos a la altura del pecho: polinizar o injertar
    f=u*2*pi;b=sin(f);P=Pose((.006*b,-SUELO-.010,0),RY(.05));P.columna(RY(.04*b)@RX(.10),None,RY(.05*b)@RX(.20+.03*b));pie(P);c=np.array([.0,1.20,.38])
    P.brazo('L',c+np.array([.055,.0+.006*b,.01]),(1,-.8,-.3),(-.5,.45,.75),.85);P.brazo('R',c+np.array([-.060+.014*sin(2*f),-.015+.012*cos(2*f),.0]),(-1,-.8,-.3),(.45,.55,.7),.85);return P,None
def marimba(u):
    # toca la marimba: dos baquetas que golpean por turnos y se pasean por el teclado
    f=u*2*pi;b=sin(f);P=Pose((.030*b,-SUELO-.010,0),RY(.10*b));P.columna(RY(.08*b)@RX(.09),None,RY(.16*b)@RX(.26+.04*sin(4*f)));pie(P);L=[]
    for l,s,fa in(('L',1,0.),('R',-1,pi)):
        g=max(0.,sin(4*f+fa))**.7;c=np.array([s*.17+.13*sin(f+fa*.35),1.03+.085*g,.36]);P.brazo(l,c,(s,-.8,-.4),(-s*.25,-.15,1.),.85)
        M=c+np.array([0,.0,.03]);d=nrm(np.array([-s*.10,-.30+.45*g,.95]));L+=[varilla(M-d*.07,M+d*.33,.0055,.0045,(.62,.42,.22),8),varilla(M+d*.31,M+d*.355,.021,.021,(.55,.10,.08),14)]
    return P,junta(L)
def fusil(u):
    # marcha con el fusil al hombro
    P,_=anda(u,.9);f=u*2*pi;c=P.en('upperarm01.R');M=c+np.array([-.02,-.36+.006*cos(2*f),.24]);d=nrm(np.array([.02,1.,-.36]));P.brazo('R',M,(-1,-.6,-.4),(0,.4,1.),.9);return P,mosquete(M+d*.20+np.array([-.010,.02,-.045]),d,1.30)
def enfermo(u):
    # acostado con fiebre (la escena lo gira para acostarlo): una mano en la frente, la otra sobre el pecho, respira hondo y mueve la cabeza
    f=u*2*pi;b=sin(f);P=Pose((0,-SUELO,0),RY(0));P.columna(RX(-.03+.012*b),None,RY(.16*sin(f))@RX(.10+.03*b));P.pierna('L',[.11,.078,.0],[.2,.4,1],RY(.12));P.pierna('R',[-.11,.078,.0],[-.2,.4,1],RY(-.12))
    c=P.en('head');P.brazo("R",c+np.array([-.030,.070,.118]),(-1,-.5,.3),(.75,.65,-.1),.35);m=P.en('spine01');P.brazo('L',m+np.array([-.01,.02,.165+.010*b]),(1,-.7,.0),(-.95,.25,.05),.35);return P,None
CL=dict(colon=(manos,16,'colon'),oficial=(mira,12,'oficial'),enfermo=(enfermo,24,'malito'),general=(baston,14,'general'),padre=(manos,16,'padre'),africano=(marimba,24,'nino'),soldado=(fusil,28,'soldado'),viajero=(lleva,28,'cano'),rielero=(tala,24,'cano'),marimbero=(marimba,24,'cano'),catrin=(baston,14,'catrin'),catrinP=(presumeP,16,'catrin'),nino=(manos,16,'nino'),cano=(manos,16,'cano'),duerme=(duerme,12,'vecino'),rivalV=(galan,14,'rival'),pirataV=(acecha,12,'pirata'),pirataA=(tajo,25,'marinero'),pirataM=(antor,28,'pirata'),pirataC=(lleva,28,'marinero'),capitan=(mira,12,'capitan'),galan=(galan,14,'lorencillo'),dueloA=(esgrima,24,'lorencillo'),dueloB=(esgrima,24,'rival'),dispara=(dispara,20,'vecino'),tala=(tala,24,'marinero'))
if __name__=='__main__':exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'hace.py')).read().split("if __name__=='__main__':\n")[1].replace('\n    ','\n').lstrip().replace('ropa(k) for k','puesta(k) for k').replace('CLIPS[','CL['))
