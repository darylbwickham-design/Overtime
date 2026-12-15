'use strict';

// All dimensions use the same local scale as the existing tool and caster set.
// Design the clean and spent states around common sockets so the two ends of
// a recovery station remain identifiable from a conveyor junction.
module.exports=function carbonParts(M,key){
 const {PI,T,O,X,Y,Z,cos,sin,xy,around,face,box,beam,cyl,rod,pipe,plate,place,turn,sweep,ring,add,mul,unit,sub,dot,cross,mix}=M;
 const both=[-1,1],front=[0,-1,0],down=[0,0,-1];
 const vertical=(x,y,z,r,h,c,n=16,bore=0,b=0)=>cyl([x,y,z],r,h,c,Z,n,bore,b);
 const tag=(x,y,z,w,h,c)=>plate([x,y,z],X,Z,w,h,c);
 const bolt=(x,y,z,r=1)=>{vertical(x,y,z,r,.6*r,4,6);vertical(x,y,z+.32*r,r*.48,.08*r,1,6)};
 const radial=(n,fn,t=0)=>around(n,(a,i)=>place(O,Z,a,()=>fn(i)),t);
 const noise=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 function shell(a,b,c){
   for(let j=0;j<a.length;j++){
     const next=(j+1)%a.length;
     const color=typeof c==='function'?c(j):c;
     face([a[j],a[next],b[next]],color);
     face([a[j],b[next],b[j]],color)
   }
 }
 function rack(){
  for(const y of [-8,8])box(0,y,.86,37,4,1.72,1,.42);
  box(0,0,2.35,40,27,1.6,3,.41);
  for(const s of both){
   box(0,s*12.5,4.8,39,1.9,4,2,.44);
   box(s*19,0,4.8,2,23.8,4,2,.44);
   for(const a of both){
    box(a*17.25,s*12.5,5.2,4.4,3,5,6,.4);
    bolt(a*17.25,s*12.5,7.8,.9)
   }
  }
  tag(0,-13.49,4.8,10,3.1,32)
 }
 function bed(){
   // Cleavage planes are cut into the same crust as the exposed bright
   // inclusions. The slender laminations interrupt the specular highlight.
   rack();
   const rand=noise(1254);
   function piece(x,y,z,r,h){
    place([x,y,z],Z,rand()*PI,()=>{
     const layer=(size,z)=>Array.from({length:7},(_,i)=>{
      const a=i*T/7,base=.86+.14*rand();
      return [size*base*r*cos(a),size*base*r*sin(a),z+h*(rand()-.5)*.13]
     });
     const a=layer(.84,0),b=layer(1,h*.42),c=layer(.87,h*.70),d=layer(.73,h);
     shell(a,b,i=>[16,0,1,2,0,1,16][i]);
     shell(b,c,i=>[1,2,1,16,2,0,16][i]);
     shell(c,d,i=>[2,0,1,16,1,2,1][i]);
     face(a,0,down);
     for(let i=0;i<7;i++){
      let j=(i+1)%7;face([d[i],d[j],[1,-.4,h*1.18]],[2,25,1,16,1,2,16][i]);
      if(i%2===0)rod(c[i],c[j],.13,i%4===0?3:16,4)
     }
    });
   }
   for(let i=-1;i<=1;i++)for(const j of both)piece(i*11,j*5.6,3.15,6.7,7+rand()*6);
   for(const j of both)piece(j*7.6,0,10.3,8.6,9+rand()*5);
   piece(2.2,-1.5,10,5.7,7.4)
 }
 function coke(){
  const rand=noise(9852);
  function chunk(radius,h){
    // Porous sinter has a deep centre fissure and an oxidised band below
    // the dark fractured crust. Small craters follow individual faces.
    const layer=(rad,z,q)=>Array.from({length:11},(_,i)=>xy(T*i/11,rad*radius*(.84+.2*rand()),h*(z+q*rand())));
    const a=layer(.78,0,0),b=layer(1,.29,.14),c=layer(.94,.75,.16);
    const d=c.map(p=>add(p,[0,0,.4+rand()*.5])),e=layer(.72,1,.21),f=layer(.24,.96,.13);
    shell(a,b,16);shell(b,c,i=>[1,16,0,16,2][i%5]);shell(c,d,i=>i%2===0?18:17);
    shell(d,e,i=>i%3===1?1:16);
    shell(e,f,i=>[2,16,1,16,1,17][i%6]);
    const inside=f.map(p=>[p[0]*.7,p[1]*.7,h*.65]);
    shell(f,inside,0);face(inside,0,Z);face(a,16,down);
    for(let j=0;j<11;j++){
     const u=e[j],v=e[(j+1)%11],w=f[(j+1)%11];
     const normal=unit(cross(sub(v,u),sub(w,u)));
     const centre=add(mix(mix(u,v,.47),w,.36),mul(normal,.045));
     const r=(.055+.06*rand())*radius;
     cyl(centre,r,.095,0,normal,5)
    }
  }
  place([0,0,0],Z,.27,()=>chunk(12.3,16));
  around(6,(a,i)=>place(xy(a+i*.017,11.2+(i%3)*.95),Z,.17+i,()=>chunk(6.2+(i%4)*.96,6.5+rand()*6)));
  place([2,.5,14.5],Z,1,()=>chunk(8.1,8.4))
 }
 function sack(black){
  // A pressed coal sack has broad gussets and tie-down stitching. The narrow
  // return pouch for powdered carbon seals with a twin clamping bar.
  const h=black?34:26,w=black?13:17,d=black?10.5:12;
  const col=black?1:30,trim=black?15:6;
  const layer=(xx,yy,zz,offset=0)=>Array.from({length:28},(_,j)=>{
    const t=T*j/28,r=1+.022*sin(t*7+zz*14);
    const flat=a=>Math.sign(a)*Math.abs(a)**.55;
    return [flat(cos(t))*w*xx*r,flat(sin(t))*d*yy*r+offset,(zz+(zz>.01?.011*sin(5*t):0))*h];
  });
  const layers=[layer(.83,.8,0),layer(1,.98,.08),layer(.97,1,.22),layer(.98,.98,.28),layer(.95,1,.47),layer(1,.92,.66),layer(.97,.89,.72),layer(.86,.69,.83),layer(.9,.12,.96,-.7),layer(.9,.12,1,-.7)];
  face(layers[0],col,down);
  for(let i=1;i<layers.length;i++)shell(layers[i-1],layers[i],i===3||i===6||i===9?trim:col);
  face(layers.at(-1),col,Z);
  for(const j of [0,14])sweep(layers.slice(1,-1).map(p=>add(p[j],[j?-.13:.13,0,0])),.22,black?2:5,5);
  const bar=w*1.9;
  box(0,-.7,h-.45,bar,d*.34,1.4,black?3:5,.39);
  box(0,-.7,h+.32,bar-1.3,2.5,.55,black?15:2,.16);
  for(let i=-7;i<=7;i++)box(i*w*.114,-.7-d*.176,h-.42,.66,.29,.35,black?0:17,.08);
  // A sewn-on tag stands proud of the gusset seam and the folded centre.
  box(0,-d*.95,h*.47,w*1.1,d*.27,h*.32,black?2:3,.47);
  tag(0,-d*1.091,h*.47,w*1.06,h*.30,black?40:42);
  for(const q of both)for(let n=-3;n<=3;n++)
   box(q*w*.529,-d*1.105,h*(.47+.04*n),.19,.22,.56,black?15:5);
  for(const s of both){
   const x=s*w*.81;
   cyl([x,-.7,h-.1],.94,d*.39,11,Y,10,.41);
   if(black)pipe([[x,0,h-1],[x,0,h+2],[s*6,.3,h+3.3],[s*4,0,h-1]],.65,15,1.6,5)
  }
 }
 function barrel(){
   // Standard bung spacing, lock band and carrying rim.
   turn(O,Z,[[0,0],[0,13],[1.2,14,3],[2,14,3],[2,13.3],[6,13.3],[6,13.75,4],[7.5,13.75,2],
     [8,13.3],[11,13.3],[11,13.42,5],[19,13.42,5],[19,13.3],[23,13.3],[23.5,13.75,4],[25,13.75,2],
     [25,13.3],[29,13.3],[29,14,3],[31,14,3],[31,12.8,3],[29.9,12.8],[29.9,0,1]],0,28);
   for(const z of [10.1,19.9])vertical(0,0,z,13.52,.67,6,28,13.27);
   for(const s of both){
    const r=s<0?3.5:2.2;
    vertical(s*8.2,0,30.24,r+.62,.78,3,14);
    vertical(s*8.2,0,31.03,r,.95,s<0?6:4,8);
    vertical(s*8.2,0,31.53,r*.72,.18,1,14);
    box(s*8.2,0,31.8,r*1.33,.95,.45,4,.18)
   }
   vertical(0,0,30.16,4.47,.5,2,16,4.04);
   box(0,-13.2,15,8,1.2,6.65,2,.43);tag(0,-13.85,15,6.8,5.6,40);
   radial(8,()=>box(13.64,0,26,.85,1.48,2.84,4,.2),PI/8)
 }
 function can(){
   box(0,0,12.25,29,15,24.5,11,2.5);
   box(0,0,1,29.54,15.61,2,2,.78);
   box(0,0,23,29.28,15.38,2,2,.73);
   for(const q of both){
    const y=7.41*q;
    for(const s of both){
     box(11.36*s,y,12,1.28,1.19,20.8,6,.46);
     for(const k of both)beam([s*9.3,y,12+8.68*k],[s*2.3,y,12+1.97*k],1.35,.92,11,.32);
    }
    box(0,y,12,8.1,1.21,6.8,2,.52);
    plate([0,y+q*.67,12],q<0?X:[-1,0,0],Z,7.14,5.83,40)
   }
   for(const y of [-3.85,0,3.85])pipe([[-3,y,23.7],[-2,y,30.3],[10,y,30.3],[12.7,y,23.6]],1.36,11,1.71,8);
   vertical(-8.85,0,24.77,4.46,2.32,3,18);
   turn([-8.85,0,25.65],Z,[[0,0],[0,4.32],[2.78,4.32],[3.23,3.73,2],[3.23,0]],1,16);
   around(10,t=>box(-8.85+4.32*cos(t),4.32*sin(t),27,.73,.69,2.13,0,.15,t));
   vertical(-8.85,0,29,2.45,.27,15,12)
 }
 function pitch(){
  rack();
  // Pitch in split moulds. A dark meniscus and breakaway recess are visible
  // at the top of each billet. Latching bars cross both short ends.
  for(const y of [-5.83,5.83])for(const x of [-11.6,0,11.6]){
   box(x,y,7.55,11.2,11.2,8.8,10,.84);box(x,y,11.85,10.21,10.21,1.4,18,.41);
   box(x,y,11.98,9.16,9.16,1.5,0,.74);
   vertical(x,y,12.73,3.58,.34,1,12,3.08,.12);
   vertical(x,y,12.79,2.63,.3,0,12);
   for(const p of [-2,2])box(x+p,y-5.55,8.83,.75,1,4.1,11,.18)
  }
  for(const a of both){
    box(18.5*a,0,9.57,2.52,24,6.85,2,.5);
    box(18.5*a,0,13.2,2.62,24.78,1.13,3,.42);
    for(const b of both){
      box(18.48*a,7.9*b,8.36,3.62,2.66,10.77,1,.57);
      bolt(18.48*a,7.9*b,14.07,1.15)
    }
  }
  box(0,-11.38,11.33,5.54,.77,2.41,0,.35);
  for(const x of [-1.72,.1,1.45])vertical(x,-11.59,9.94,.65+.11*x,3.7-x*.86,0,8)
 }
 function graphite(){
  // Keyed carbon blocks with milled expansion grooves, exposed tapers,
  // two tensioned straps and a pair of steel loading skids.
  for(const y of [-8.5,8.5])box(0,y,1.16,37,4.8,2.32,3,.64);
  for(const y of [-6.1,6.1])for(const z of [6.46,14.84]){
    box(0,y,z,37.8,11.9,8.24,16,.98);
    for(const s of both){
     for(const a of [0,1,2]){
      const yy=y+3*(a-1);
      cyl([s*18.99,yy,z],.94,.38,2,X,9,.67,.11);
      cyl([s*18.97,yy,z],.65,.22,0,X,9)
     }
     box(0,y+4*s,z+3.98,35.95,2.09,1.1,1,.38)
    }
    box(0,y,z+4.16,35.95,3.28,1.2,1,.34);
    for(const p of [-2,0,2])box(0,y-5.93,z+p,36.66,.22,.4,0,.06)
  }
  for(const x of [-11.7,11.7]){
    for(const s of both)box(x,s*12.15,10.85,2.72,.5,17.4,8,.18);
    box(x,0,19.6,2.72,24.55,.57,8,.17);
    box(x,-12.54,9.39,3.71,1.13,3.24,4,.38);
    for(const z of [8.61,10.12])box(x,-13.1,z,2.83,.19,.47,2);
    box(x,0,2.32,2.72,24.55,.52,8,.17)
  }
  tag(0,-12.18,14.57,13.39,4.2,44)
 }
 function electrodes(){
   // Each threaded electrode sits in the saddle of the two below it.
   // Slot in the lower shoe is left open for a handling fork.
   for(const x of [-11,11]){
     box(x,0,1.48,5.4,31.35,2.96,2,.72);
     box(x,-15.35,1.5,3.38,1.57,1.35,0,.23);
     for(const q of both){
      beam([x,q*15.54,1.8],[x,q*6.48,22.4],3.43,1.4,6,.28);
      box(x,15.16*q,4,3.4,2.13,6.36,3,.47)
     }
     box(x,0,22.06,3.4,13.53,1.27,6,.27);
     bolt(x,0,22.95,1.32)
   }
   for(let j=0;j<2;j++)for(let i=0;i<3-j;i++){
     let y=(i-1+.5*j)*9.89,z=7.82+8.61*j;
     turn([0,y,z],X,[[-20,0],[-20,3.89],[-19,4.76,2],[-15,4.76],[-15,4.91,11],[-13.7,4.91,10],[-13.7,4.76], [13.7,4.76],[13.7,4.91,11],[15.1,4.91,10],[15.1,4.76],[18.62,4.76],[19.6,3.92,2],[19.6,2.37,3],[19.6,1.84,10],[21.93,1.84,18],[22.4,1.54,11],[22.4,0,1]],16,14);
     for(const x of [20.05,20.81,21.57])cyl([x,y,z],1.99,.23,10,X,9);
     for(const q of both)box(0,y+q*3.3,z+3.34,19.15,.46,.55,1)
   }
 }
 function brushes(){
  // The cable pairs are wound around a common tangent; all three braids
  // terminate under one flattened copper lug behind the commutator shoe.
  for(const x of [-9.2,9.2]){
   place([x,0,0],Z,x>0?-.08:.08,()=>{
    box(0,-4.32,7.65,13,12,15.3,16,.95);
    for(let j=-2;j<=2;j++)box(j*2.35,-10.37,7.65,.73,.26,11.6,0,.12);
    for(const z of [2.92,12.26])box(0,-4.32,z,13.77,12.73,1.58,10,.39);
    box(0,-4.32,15.68,11.76,10.81,1.77,11,.48);
    for(const i of both)vertical(3.87*i,-4.2,16.8,1.27,1.1,10,8);
    vertical(0,-4.2,17.84,2.91,3.25,10,12,0,.53);
    const path=Array.from({length:21},(_,i)=>{
     const a=i/20*PI;
     return [0,5.41-9.62*cos(a),17.92+11.5*sin(a)-11.24*i/20];
    });
    for(let j=0;j<3;j++){
     const wire=path.map((p,i)=>{
      const theta=i*.81+T*j/3,off=mul(unit(cross(X,sub(path[Math.min(i+1,20)],path[Math.max(0,i-1)]))),sin(theta));
      return add(p,mul(add(off,[cos(theta),0,0]),1.27))
     });
     sweep(wire,1.13,j===1?11:10,6)
    }
    vertical(0,15.03,5.76,2.76,6.47,11,12,0,.48);
    vertical(0,15.03,2.92,4.53,2.25,10,12,0,.42);
    for(let j=0;j<3;j++)vertical(0,15.03,5.4+j,2.87,.42,3,12);
    box(0,10.41,1.01,6.86,9.35,2.02,10,.52);
    vertical(0,4.73,1.01,5.31,2.02,11,16,2.28,.46);
    box(0,-10.71,7.45,6.75,.82,3.6,3,.44);tag(0,-11.17,7.45,6.36,2.88,45)
   })
  }
 }
 function brick(){
  // Tapered arch blocks interlock thick-to-thin on the shipping pallet.
  function wedge(x,y,z,flip,tint){
   place([x,y,z],Z,flip?PI:0,()=>{
     const row=(z,r)=>[[-13+r,-4.9+r,z],[-12,-5.75+r,z],[12,-5.75+r,z],[13-r,-4.9+r,z],
       [13-r,4.9-r,z],[12,5.75-r,z],[-12,5.75-r,z],[-13+r,4.9-r,z]].map(([u,v,q])=>[u*(1+.008*v),v,q+.087*v+.51]);
     const a=row(0,.6),b=row(.65,0),c=row(5.96,0),d=row(6.56,.6);
     face(a,17,down);shell(a,b,19);shell(b,c,tint);shell(c,d,27);face(d,tint,Z);
     for(const j of [-1,0,1]){
       vertical(7.2*j,0,7.14,2.25,.54,19,12);
       vertical(7.2*j,0,7.47,1.66,.17,17,12);
       vertical(7.2*j,0,7.58,1.17,.1,16,12)
     }
     for(const j of both){
       box(j*9.6,-5.72,3.41,.79,.34,4.33,19,.12);
       box(j*9.6,5.72,4.41,.79,.34,4.33,19,.12);
     }
     tag(0,-5.84,3.1,6.7,3.71,44)
   })
  }
  for(const s of both){
   box(0,s*10,1.02,31.5,5,2.04,18,.38);
   box(s*10,0,2.75,5,36,1.44,19,.3)
  }
  for(const j of [-1,0,1])wedge(0,j*12,3.57,j===0,j===0?19:27);
  for(const s of both)wedge(s*.75,s*6.12,11.34,s===1,s===1?27:5)
 }
 function pellets(spent){
   const body=spent?17:2,band=spent?6:9;
   turn(O,Z,[[0,0],[0,11],[.9,12.5,4],[2.6,12.5],[2.6,11.85],[6,11.85],[6,12.28,band],[8,12.28,band],[8,11.85],[19,11.85],[19,12.28,band],[21,12.28,band],[21,11.85],[23,11.85],[23.5,12.9,3],[25.8,12.9,4],[25.8,11,3],[23.1,11,0],[23.1,0,0]],body,20);
   for(const s of both){
    box(0,s*11.79,13.6,9.35,1.43,10.75,spent?18:3,.57);
    plate([0,12.56*s,13.63],s<0?X:[-1,0,0],Z,7.94,9.1,spent?32:41);
    cyl([11.92*s,0,19.44],2.35,2.67,4,X,10);
    cyl([13.23*s,0,19.44],1.4,.69,2,X,6)
   }
   pipe([[-13.29,0,19.51],[-13.29,10.41,14.78],[-8.31,14.8,12.58],[8.31,14.8,12.58],[13.29,10.41,14.78],[13.29,0,19.51]],.64,3,3.4,6);
   cyl([0,14.8,12.58],1.4,10.75,band,X,8);
   radial(8,()=>box(11.85,0,24.86,2.7,2.36,3.2,1,.38),PI/8);
   const rand=noise(spent?343:252);
   for(let j=0;j<42;j++){
    const a=j*2.399963,r=1.54*Math.sqrt(j);
    const p=xy(a,r,23.91+1.82*(1-r/10)+rand()*.55);
    const ax=unit([rand()-.5,rand()-.5,.54]);
    cyl(p,1.29,2.4,spent?[17,18,16,1][j%4]:[0,16,1,2][j%4],ax,6);
    cyl(add(p,mul(ax,1.24)),.65,.12,0,ax,6)
   }
   if(spent)for(const i of [-1,0,1]){
    box(7.93+i,-9.02,18.66-i*1.27,.79,.98,9+i*3.14,18,.16,.83)
   }
 }
 function catalyst(spent){
   // Four steel ribs compress an annular ceramic matrix. The annular bore
   // stays open, and the folding extraction bail tucks into two hinge ears.
   const shell=spent?17:8,trim=spent?18:4,edge=spent?15:9;
   turn(O,Z,[[0,4.32],[0,13.15],[.87,14.1,3],[3.62,14.1],[4.4,13.14,3],[4.4,12.1],[18.1,12.1,spent?18:25],[18.1,13.35],[18.83,14.1],[21.34,14.1],[22.05,13.4,trim],[22.05,11.23],[20.44,11.23,1],[20.44,5.11,spent?17:19],[22.44,5.11],[22.44,4.31,3],[0,4.32,1]],shell,24);
   radial(4,()=>{
    box(12.58,0,11.23,1.89,3.92,15.15,trim,.32);
    box(13.6,0,11.24,.74,2.47,7.28,edge,.21);
    for(const z of [2.8,19.94])cyl([14.06,0,z],1.25,.74,3,X,6);
   });
   radial(20,()=>{for(let z of [6.66,11.21,15.74])box(12.11,0,z,.41,1.69,2.63,0)},PI/20);
   for(let z of [4.67,8.92,13.45,17.93])vertical(0,0,z,12.49,.82,spent?16:28,20,11.92);
   for(let i=0;i<2;i++){
    radial(i===1?16:12,j=>{
     const x=i===1?9.58:6.72;
     const dark=spent&&(j%3===1||j===9);
     vertical(x,0,20.99,1.6,1.28,dark?16:spent?18:5,6);
     vertical(x,0,21.68,1.12,.18,dark?17:0,6);
     if(dark)vertical(x,0,21.96,.93,.44,16,5)
    },i===0?PI/12:0)
   }
   radial(8,()=>bolt(12.24,0,22.12,.86),PI/8);
   for(const a of both){
    box(a*12.6,0,23.1,2.54,4.77,4.33,shell,.67);
    cyl([a*12.6,0,24.15],1.25,5.43,trim,Y,8)
   }
   pipe([[-12.6,0,24.07],[-12.6,0,28.3],[-8.81,0,32.7],[8.81,0,32.7],[12.6,0,28.3],[12.6,0,24.07]],.88,3,2.2,7);
   cyl([0,0,32.7],1.48,12.34,edge,X,10);
   box(0,-13.94,2.31,8.6,.92,3.46,1,.25);
   tag(0,-14.49,2.3,7.9,2.54,spent?32:45)
 }
 const parts={
   CokingCoal:bed,CoalFines:()=>sack(false),Coke:coke,CoalTar:barrel,Creosote:can,
   Pitch:pitch,CarbonBlack:()=>sack(true),CarbonBlock:graphite,GraphiteRod:electrodes,
   CarbonBrush:brushes,Refractory:brick,ActivatedCarbon:()=>pellets(false),
   Catalyst:()=>catalyst(false),SpentCatalyst:()=>catalyst(true),SpentFilter:()=>pellets(true)
 };
 if(!Object.hasOwn(parts,key))return false;
 parts[key]();return true
};
