if(!process.argv[2])throw Error('falta el nombre: gente<N> (sin nombre borraba gente.bin)');
const fs=require('fs'),N='/home/user/rambutan-chiapas/videos/node_modules/';const S=require(N+'meshoptimizer/meshopt_simplifier.js');
S.ready.then(()=>{const M=JSON.parse(fs.readFileSync('g.json')),b=fs.readFileSync('g.bin'),B=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);const ex=[];let off=b.length;
const pon=a=>{const u=Buffer.from(a.buffer,a.byteOffset,a.byteLength),p=(4-u.length%4)%4;ex.push(u,Buffer.alloc(p));const o=off;off+=u.length+p;return[o,a.length]};
const hace=(ids,pos,ks)=>ks.map(([k,e])=>{let r=S.simplify(ids,pos,3,Math.floor(ids.length*k/3)*3,e,[])[0];if(r.length>ids.length*k*1.6)r=S.simplifySloppy(ids,pos,3,null,Math.floor(ids.length*k/3)*3,e*2)[0];return Uint32Array.from(r)});
const f=(o,n)=>Float32Array.from(new Int16Array(B,o,n*3),x=>x*1e-4);
const c=M.cuerpo,i=new Uint32Array(B,c.i[0],c.i[1]);const L=hace(i,f(((M.clips.guardia||Object.values(M.clips)[0])||Object.values(M.clips)[0]).p[0],c.n),[[.3,.02],[.045,.2]]);console.log('cuerpo',i.length/3,L.map(x=>x.length/3));c.lod=L.map(pon);
for(const[k,q]of Object.entries(M.clips)){const i=new Uint32Array(B,q.ri[0],q.ri[1]);const q0=k=='flecha'?Math.floor(q.N*.4):0;const L=hace(i,f(q.rp[0]+q0*q.nr*6,q.nr),[[.55,.02],[.12,.3]]);console.log(k,i.length/3,L.map(x=>x.length/3));q.lod=L.map(pon)}
const pon2=(r,x)=>{fs.rmSync(r,{force:true});fs.writeFileSync(r,x)}; // archivo nuevo: no toca el de los videos que se están animando
const D='/home/user/rambutan-chiapas/videos/public/modelos/gente/';fs.mkdirSync(D,{recursive:true});pon2(D+(process.argv[2]||'gente')+'.bin',Buffer.concat([b,...ex]));pon2(D+(process.argv[2]||'gente')+'.json',JSON.stringify(M));fs.copyFileSync('piel.jpg',D+'piel.jpg');console.log(off/1e6)});
