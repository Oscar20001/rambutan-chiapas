// node ver.cjs clip salida.png angulo cuadros(coma) [zoom] [alturaMira]
const {chromium}=require('playwright'),fs=require('fs'),http=require('http');
const N='/home/user/rambutan-chiapas/videos/node_modules/three/',L='/home/user/sc/gente/';
const [clip,sal,ang,cs,zoom='1',alt='.85']=process.argv.slice(2);
const html=`<body style="margin:0"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><canvas id=z></canvas><script type=module>
import * as T from 'three';import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const M=await (await fetch('/g.json')).json(),B=await (await fetch('/g.bin')).arrayBuffer();
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(360,520);r.shadowMap.enabled=true;r.toneMapping=T.ACESFilmicToneMapping;
const env=new T.PMREMGenerator(r).fromScene(new RoomEnvironment()).texture;const tex=await new T.TextureLoader().loadAsync('/piel.jpg');tex.colorSpace=T.SRGBColorSpace;
const cv=document.createElement('canvas');cv.width=cv.height=128;const x2=cv.getContext('2d');x2.fillStyle='#fff';x2.fillRect(0,0,128,128);for(const[w,c]of[[16,'#e6e0d4'],[9,'#c2b8a4'],[4,'#7d7260']]){x2.strokeStyle=c;x2.lineWidth=w;for(const[a,b,d,e]of[[-20,-20,148,148],[-20,148,148,-20]]){x2.beginPath();x2.moveTo(a-0,b);x2.lineTo(d,e);x2.stroke()}}
// el centro del rombo queda en (0,.5): corremos el dibujo
const t2=new T.CanvasTexture(cv);t2.wrapS=t2.wrapT=T.RepeatWrapping;t2.offset.set(.5,0);t2.colorSpace=T.SRGBColorSpace;t2.anisotropy=8;
window.ver=(clip,q,a,zoom,alt)=>{const s=new T.Scene();s.background=new T.Color('#8fa6ad');s.environment=env;s.environmentIntensity=.5;const c=M.clips[clip],n=M.cuerpo.n;
const A=(K,[o,l],off,k)=>new K(B,o+off*K.BYTES_PER_ELEMENT,k);
const g=new T.BufferGeometry();const f32=(a)=>Float32Array.from(a,x=>x*1e-4);
g.setAttribute('position',new T.BufferAttribute(f32(A(Int16Array,c.p,q*n*3,n*3)),3));g.setAttribute('normal',new T.BufferAttribute(A(Int8Array,c.n,q*n*3,n*3),3,true));g.setAttribute('uv',new T.BufferAttribute(A(Uint16Array,M.cuerpo.uv,0,n*2),2,true));g.setIndex(new T.BufferAttribute(A(Uint32Array,M.cuerpo.i,0,M.cuerpo.i[1]),1));
const h=new T.BufferGeometry(),m=c.nr;h.setAttribute('position',new T.BufferAttribute(f32(A(Int16Array,c.rp,q*m*3,m*3)),3));h.setAttribute('normal',new T.BufferAttribute(A(Int8Array,c.rn,q*m*3,m*3),3,true));h.setAttribute('color',new T.BufferAttribute(A(Uint8Array,c.rc,0,m*3),3,true));h.setAttribute('uv',new T.BufferAttribute(A(Float32Array,c.ru,0,m*2),2));h.setIndex(new T.BufferAttribute(A(Uint32Array,c.ri,0,c.ri[1]),1));
const x=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,color:'#b07850',roughness:.62})),y=new T.Mesh(h,new T.MeshStandardMaterial({vertexColors:true,map:t2,roughness:.75,side:T.DoubleSide}));for(const o of[x,y]){o.castShadow=o.receiveShadow=true;s.add(o)}
const p=new T.Mesh(new T.PlaneGeometry(20,20).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:'#7a7355'}));p.receiveShadow=true;if(clip!='nada')s.add(p);
const l=new T.DirectionalLight('#ffe8c4',3);l.position.set(3,5,4);l.castShadow=true;l.shadow.mapSize.set(2048,2048);l.shadow.normalBias=.01;Object.assign(l.shadow.camera,{left:-2,right:2,top:2.5,bottom:-2});s.add(l);
const k=new T.PerspectiveCamera(30,360/520,.05,50),R=5.2/zoom;k.position.set(Math.sin(a)*R,alt+.12*R,Math.cos(a)*R);k.lookAt(0,alt,0);r.render(s,k);return r.domElement.toDataURL('image/jpeg',.92)};window.listo=1</script>`;
const sv=http.createServer((q,s)=>{const u=q.url;if(u=='/'){s.setHeader('content-type','text/html');return s.end(html)}const f=u.startsWith('/three/')?N+u.slice(7):L+u.slice(1);if(!fs.existsSync(f)){s.statusCode=404;return s.end()}s.setHeader('content-type',f.endsWith('.js')?'text/javascript':'application/octet-stream');fs.createReadStream(f).pipe(s)}).listen(0,async()=>{
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const g=await b.newPage();g.on('pageerror',e=>console.log('err',e.message));await g.goto('http://localhost:'+sv.address().port+'/');await g.waitForFunction('window.listo');let i=0;
const L2=cs.split(',');for(const a of ang.split(','))for(const q of L2){const d=await g.evaluate(x=>window.ver(...x),[clip,+q,+a,+zoom,+alt]);fs.writeFileSync('/tmp/v'+clip+(i++)+'.jpg',Buffer.from(d.split(',')[1],'base64'))}
require('child_process').execFileSync('ffmpeg',['-y','-v','error','-i','/tmp/v'+clip+'%d.jpg','-vf','tile='+L2.length+'x'+ang.split(',').length,'-frames:v','1',sal]);await b.close();process.exit()});
