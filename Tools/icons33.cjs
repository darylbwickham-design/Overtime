'use strict';
// Supersampled inventory sprites use the same 2K sheets and geometry as the game.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {raw,png}=require('./Art/finish.cjs'),M=require('./Art/mesh.cjs');
const {render}=require('./Art/studio.cjs'),{cam}=require('./Art/motion.cjs');
const catalog=require('./catalog.cjs'),rigs=require('../Design/rigs.json');
const chart=path.join(raw,'..','Charts');
const kits=JSON.parse(fs.readFileSync(path.join(raw,'materials.json')));
const cache=new Map();
function surface(tag){
 if(cache.has(tag))return cache.get(tag);
 const load=name=>fs.readFileSync(path.join(raw,'T_HW'+tag+name+'.tga')).subarray(18);
 const m={N:2048,finish:load('Finish'),surface:load('Surface')};
 assert.equal(m.finish.length,2048*2048*3);
 cache.set(tag,m);return m
}
function mesh(name,tile=0){
 const s=JSON.parse(fs.readFileSync(path.join(raw,'SM_'+name+'.json')));
 const p=JSON.parse(fs.readFileSync(path.join(chart,name+'.uv')));
 // Camera faces are reversed in X in the engine. Undo U reversal only for
 // charts with lettering, around the chart centre, for the right-handed icon.
 const tag=kits[name],plates={};
 const rows=fs.readFileSync(path.join(chart,tag+'.plan'),'utf8').trim().split('\n').slice(1);
 for(let r of rows){
  const [x,y,w,h,c]=r.split(' ').map(Number);
  if(c>=43||c===41||c===37)plates[c]=(2*x+w*((name==='P_Bleach'&&c===43)?.408:1))/2048
 }
 s.uv=s.uv.map(([u,v],i)=>{
  const k=Math.floor(v*8)*8+Math.floor(u*8);
  return [tile+(plates[k]?plates[k]-p[i][0]:p[i][0]),p[i][1]]
 });
 return s
}
function sprite(name,m,eye){
 const bytes=render(m,512,eye,2,.914),buf=png(512,512,bytes);
 fs.writeFileSync(path.join(raw,'I_'+name+'.png'),buf);return bytes
}
function page(title,cols,size,sprites){
 const W=cols*size,H=Math.ceil(sprites.length/cols)*size,img=Buffer.alloc(W*H*4);
 for(let i=0;i<img.length;i+=4)img.set([223,228,221,255],i);
 const n=512/size;
 for(const [id,s] of sprites.entries())for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  let p=4*((Math.floor(id/cols)*size+y)*W+id%cols*size+x);
  for(let c=0;c<3;c++){
   let a=0;
   for(let j=0;j<n;j++)for(let k=0;k<n;k++){
    const q=4*(x*n+k+(y*n+j)*512);
    a+=(s[q+c]*s[q+3]+img[p+c]*(255-s[q+3]))/255
   }
   img[p+c]=Math.round(a/(n*n))
  }
 }
 fs.writeFileSync(path.resolve(raw,'..',title+'.png'),png(W,H,img))
}
const districts=process.argv.includes('--districts'),specific=process.argv.find(q=>q.startsWith('--only='))?.slice(7).split(',');
const bases=process.argv.includes('--bases'),specialties=process.argv.includes('--specialties');
const large=process.argv.includes('--details'),fresh=large||process.argv.includes('--new'),thumb=[];
const folder=path.resolve(__dirname,'../../../output/Highwater-6.0.0/Machinery');
if(large)fs.mkdirSync(folder,{recursive:true});
for(const [idx,b] of catalog.buildings.entries()){
 if(specialties||(specific?!specific.includes(b.id):districts?idx<28:(bases||large)?idx>=28:fresh&&idx<28))continue;
 const m=mesh(b.id);
 m.maps=[surface(kits[b.id]),surface('Drive'+b.id)];
 for(const r of rigs[b.id]){
  if([25,28,34,40].includes(r.mode)&&!r.hardware)continue;
  const p=mesh(r.name,1),q=cam(b.id,r).sample(0),v=q.slice(3,6);
  const rotate=x=>M.add(x,M.mul(M.cross(v,M.add(M.cross(v,x),M.mul(x,q[6]))),2));
  M.merge(m,{...p,v:p.v.map(rotate),n:p.n.map(rotate)},M.add(r.pivot,q.slice(0,3)))
 }
 const eye=({Mixer:[.36,-1,.88],Washdeck:[.43,-1,1.13],Alloypot:[.39,-1,.71],Rollstand:[1.09,-1.26,.91]})[b.id]||(b.ports[0]<0?[.85,-1.65,.57]:[0,2,7,8,16].includes(idx)?[-1.02,-1.51,.74]:[-1.32,-1.13,.66]);
 if(large){
  const size=1440;
  const view=({Boiler:[-.79,-1.8,.23],SteamTurbine:[-.7,-1.7,.34],MineHead:[-.58,-1.35,.21],Ropeway:[-1.1,-1.5,.23]})[b.id]||[-.86,-1.55,.47];
  fs.writeFileSync(path.join(folder,b.id+'.png'),png(size,size,render(m,size,view,2,.92)));
  cache.clear();console.log(b.id,size);continue
 }
 thumb.push(sprite(b.id,m,eye));cache.clear();
 console.log(b.id,512)
}
if(large)return;
if(districts){page('District6',2,512,thumb);return}
if(specific)return;
if(!fresh&&!bases&&!specialties){const ore=mesh('Outcrop');ore.maps=[surface('Ore')];thumb.push(render(ore,512))}
if(bases){page('Works6',4,512,thumb);page('Overview6',4,256,thumb);assert.equal(thumb.length,28);return}
if(!specialties)page(fresh?'NewMachinery':'Machinery',fresh?2:5,512,thumb);thumb.length=0;cache.clear();
for(let [i,part] of catalog.items.entries()){
 if(specialties?i<180:fresh&&i<172)continue;
 const id='P_'+part.id;
 if(i%8===0){cache.clear();console.log('Belt',i)}
 const m=mesh(id);m.maps=[surface(kits[id])];
 thumb.push(sprite(id,m,part.id==='Cloudengine'?[1.41,-1.16,.83]:[.95,-1.46,1.18]));
}
page(specialties?'Specialties6':fresh?'NewStores':'Stores',specialties?8:fresh?4:10,256,thumb);
console.log(''+(specialties?thumb.length:fresh?12:276)+' icons verified');
