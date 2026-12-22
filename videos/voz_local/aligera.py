# aligera.py: convierte modelos de Poly Haven (CC0) en un GLB ligero para el render sin GPU
import json,struct,os,sys,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
B='/home/user/sc/modelos/'; rg=np.random.default_rng(7)
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
class G:
    def __init__(s,a):
        s.a=a; s.j=json.load(open(f'{B}{a}/{a}.gltf')); s.b=[open(f'{B}{a}/{x["uri"]}','rb').read() for x in s.j['buffers']]
    def ac(s,i):
        A=s.j['accessors'][i]; v=s.j['bufferViews'][A['bufferView']]; assert not v.get('byteStride') or v['byteStride']==NC[A['type']]*CT[A['componentType']]().nbytes
        return np.frombuffer(s.b[v['buffer']],CT[A['componentType']],A['count']*NC[A['type']],v.get('byteOffset',0)+A.get('byteOffset',0)).reshape(-1,NC[A['type']])
    def prim(s,p):
        a=p['attributes']; return [s.ac(a['POSITION']).astype('f4'),s.ac(a['NORMAL']).astype('f4'),s.ac(a['TEXCOORD_0']).astype('f4'),s.ac(p['indices']).reshape(-1,3).astype(np.int64)]
def usa(m,f):
    P,N,U,F=m; F=F[f]; u,i=np.unique(F,return_inverse=True); return [P[u],N[u],U[u],i.reshape(-1,3)]
def islas(m):
    P,_,_,F=m
    _,w=np.unique(np.round(P*2e4).astype(np.int64),axis=0,return_inverse=True); w=w.ravel(); f=w[F]; n=w.max()+1
    c=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)),False)[1]
    return c[w]
def porhoja(m,vivo,c,cf):
    # cada hoja se queda con unos pocos triángulos (rejilla en su propio UV)
    P,N,U,F=m; f=vivo[cf]; F=F[f]; n=c.max()+1
    lo=np.full((n,2),9.0); hi=np.full((n,2),-9.0); np.minimum.at(lo,c,U); np.maximum.at(hi,c,U)
    g=np.round((U-lo[c])/np.maximum(1e-6,hi[c]-lo[c])*np.array([2,2])).astype(np.int64)
    k=np.c_[c,g]; _,r,i=np.unique(k,axis=0,return_index=True,return_inverse=True); F=i.ravel()[F]
    F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]; _,q=np.unique(np.sort(F,1),axis=0,return_index=True)
    return usa([P[r],N[r],U[r],F[np.sort(q)]],slice(None))
def hojas(m,meta,emax=3.2):
    """quita hojas al azar y agranda las que quedan: misma copa con muchos menos triángulos"""
    c=islas(m); cf=c[m[3][:,0]]; n=c.max()+1; q=min(1,meta/len(cf)); vivo=rg.random(n)<q
    s=min(emax,q**-0.42); cen=np.stack([np.bincount(c,m[0][:,k],n) for k in range(3)],1)/np.maximum(1,np.bincount(c,minlength=n))[:,None]
    P=cen[c]+(m[0]-cen[c])*s; r=porhoja([P.astype('f4'),m[1],m[2],m[3]],vivo,c,cf); print('   hojas',n,'->',vivo.sum(),'x%.2f'%s,len(r[3]),'tris'); return r
def junta(m,celda):
    P,N,U,F=m; k=np.c_[np.floor(P/celda),np.sign(np.round(N*0.8)),np.floor(U*6)].astype(np.int64)
    _,r,i=np.unique(k,axis=0,return_index=True,return_inverse=True); F=i.ravel()[F]; F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    q=usa([P[r],N[r],U[r],np.arange(len(r))[F]],slice(None)); print('   tronco',len(q[3])); return q
def ramas(m,meta):
    c=islas(m); cf=c[m[3][:,0]]; t=np.bincount(cf); o=np.argsort(-t); ac=np.cumsum(t[o]); ok=np.zeros(len(t),bool); ok[o[ac<=max(meta,ac[0])]]=True; return usa(m,ok[cf])
class S:
    def __init__(s): s.bin=bytearray(); s.j=dict(asset={'version':'2.0','generator':'aligera.py'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[{}],accessors=[],bufferViews=[]); s.im={}
    def bv(s,b):
        while len(s.bin)%4: s.bin.append(0)
        s.j['bufferViews'].append(dict(buffer=0,byteOffset=len(s.bin),byteLength=len(b))); s.bin+=b; return len(s.j['bufferViews'])-1
    def ac(s,x,t):
        d=dict(bufferView=s.bv(x.tobytes()),componentType=5126 if x.dtype=='f4' else 5125,count=len(x) if x.ndim>1 else x.size,type=t)
        if t=='VEC3': d['min'],d['max']=x.min(0).tolist(),x.max(0).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors'])-1
    def mat(s,g,i,corte):
        k=(g.a,i)
        if k in s.im: return s.im[k]
        from PIL import Image; import io
        m=g.j['materials'][i]; pb=m['pbrMetallicRoughness']; t=g.j['textures'][pb['baseColorTexture']['index']]['source']; im=Image.open(f"{B}{g.a}/{g.j['images'][t]['uri']}"); im=im.convert('RGBA' if corte else 'RGB'); im.thumbnail((1024,1024)); f=io.BytesIO(); im.save(f,'PNG' if corte else 'JPEG',**({} if corte else {'quality':88}))
        s.j['images'].append(dict(bufferView=s.bv(f.getvalue()),mimeType='image/png' if corte else 'image/jpeg')); s.j['textures'].append(dict(source=len(s.j['images'])-1,sampler=0))
        d=dict(name=m['name'],pbrMetallicRoughness=dict(baseColorTexture=dict(index=len(s.j['textures'])-1),metallicFactor=0,roughnessFactor=0.85))
        if corte: d.update(alphaMode='MASK',alphaCutoff=0.4,doubleSided=True)
        s.j['materials'].append(d); s.im[k]=len(s.j['materials'])-1; return s.im[k]
    def nodo(s,nom,ps):
        pr=[dict(attributes=dict(POSITION=s.ac(m[0].astype('f4'),'VEC3'),NORMAL=s.ac(m[1].astype('f4'),'VEC3'),TEXCOORD_0=s.ac(m[2].astype('f4'),'VEC2')),indices=s.ac(m[3].astype('u4').ravel(),'SCALAR'),material=mt) for m,mt in ps]
        s.j['meshes'].append(dict(primitives=pr)); s.j['nodes'].append(dict(name=nom,mesh=len(s.j['meshes'])-1)); s.j['scenes'][0]['nodes'].append(len(s.j['nodes'])-1); print(nom,sum(len(m[3]) for m,_ in ps),'tris',flush=True)
    def sale(s,f):
        s.j['buffers']=[dict(byteLength=len(s.bin))]; h=json.dumps(s.j).encode(); h+=b' '*(-len(h)%4); s.bin+=b'\0'*(-len(s.bin)%4)
        open(f,'wb').write(struct.pack('<III',0x46546C67,2,28+len(h)+len(s.bin))+struct.pack('<II',len(h),0x4E4F534A)+h+struct.pack('<II',len(s.bin),0x004E4942)+s.bin); print(f,os.path.getsize(f)/1e6,'MB')
s=S()
for a,nom in (('island_tree_01','arbolA'),('island_tree_02','arbolB')):
    g=G(a); ps=[]
    for p in g.j['meshes'][0]['primitives']:
        n=g.j['materials'][p['material']]['name']; m=g.prim(p)
        if 'leaves' in n: ps.append((hojas(m,110000),s.mat(g,p['material'],True)))
        elif 'branches' in n: ps.append((junta(ramas(m,14000),0.06),s.mat(g,p['material'],False)))
        else: ps.append((junta(m,0.07),s.mat(g,p['material'],False)))
    s.nodo(nom,ps)
g=G('pachira_aquatica_01'); por={}
for n in g.j['nodes']:
    if 'mesh' not in n: continue
    por.setdefault(n['name'][-1],[]).extend((g.prim(p),s.mat(g,p['material'],False)) for p in g.j['meshes'][n['mesh']]['primitives'])
for k in 'bcd': 
    if k in por: s.nodo('pachira'+k.upper(),por[k])
for m in s.j['materials']:
    if 'pachira' in m['name']: m['doubleSided']=True
for a,nom,mx in (('fern_02','helecho',4),('shrub_02','arbusto',2),('calathea_orbifolia_01','calatea',2),('rock_moss_set_01','piedra',3)):
    g=G(a); i=0
    for n in g.j['nodes']:
        if 'mesh' not in n or i>=mx: continue
        ps=[]
        for p in g.j['meshes'][n['mesh']]['primitives']:
            m=g.prim(p); ps.append((junta(m,0.09) if a.startswith('rock') else m,s.mat(g,p['material'],not a.startswith('rock'))))
        s.nodo(nom+'ABCD'[i],ps); i+=1
s.sale(sys.argv[1])
