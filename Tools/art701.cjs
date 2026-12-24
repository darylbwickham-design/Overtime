const {raw,make,png}=require('./Art/finish.cjs'),fs=require('fs'),path=require('path'),M=require('./Art/mesh.cjs');
const write=(n,b)=>fs.writeFileSync(path.join(raw,n),b);
const bars=require('./Art/dispatch4.cjs').model('CuRod');
M.save('P_DrawnBars',bars);
write('I_P_DrawnBars.png',png(512,512,require('./Art/studio.cjs').render(bars,512,[.88,-1.52,.96],2,.914)));
const a=make(false);
for(const k of ['finish','normal','surface'])write('T_701'+k+'.png',png(a.N,a.N,a[k]));
const n=1024,t=new Uint8Array(n*n*4);
function hash(i,j){let w=Math.imul(i,1700521)^Math.imul(j,1640531513);w=Math.imul(w^(w>>>13),1597334677);return ((w^(w>>>16))>>>0)/4294967296}
function noise(u,v,p){
 let i=Math.floor(u*p),j=Math.floor(v*p),x=u*p-i,y=v*p-j;
 let h=(a,b)=>hash(a&(p-1),b&(p-1));x=x*x*(3-2*x);y=y*y*(3-2*y);
 return (1-y)*((1-x)*h(i,j)+x*h(i+1,j))+y*((1-x)*h(i,j+1)+x*h(i+1,j+1))
}
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let u=i/n,v=j/n,h=0;
 for(let p=4;p<=512;p*=2)h+=(noise(u,v,p)-.5)*Math.pow(4/p,.44);
 let vein=Math.abs(Math.sin(6.28318*(u*3+v*5+.61*h))),l=.32+.38*h+.38*Math.exp(-vein*6)+.21*hash(i,j);
 let q=Math.max(0,Math.min(255,Math.round(l*255)));t.set([q,q,q,255],4*(j*n+i))
}
write('T_701vein.png',png(n,n,t));
