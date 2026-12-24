'use strict';
const {T,X,Y,Z,O,PI,box,rod,cyl,place,around,xy,cos,sin,plate,scaled,beam,turn,face}=require('./mesh.cjs');
const {stroke,hold}=require('./motion.cjs');
const sides=[-1,1],off=[O,Z,0,O],bed=308.5,pivotZ=316.5,edge=52,R=5.5;
const brake=['Channel','Casing'],flats=['Sheet','Ribbon','Gauze'];
const rise=t=>stroke(t,.627,.731,.36);
const fold=t=>PI*.5*rise(t),leaf=t=>fold(t)-PI*.5*stroke(t,.747,.881,.36);
const down=t=>hold(t,.568,.619,.749,.789,.3);
module.exports=(work,stock)=>{
 const x=t=>stock(t)[0][0];
 const follow=(t,z=0)=>t<.95?[[x(t),0,311+z]]:off;
 const part=(label,list,draw,pose=follow)=>work(label,O,draw,pose,{recipes:list});
 const equipment=(label,list,draw,pose=()=>[O])=>work(label,O,draw,pose,{recipes:list});
 const bushing=(x,y,z)=>{cyl([x,y,z],7.2,20,2,X,16);cyl([x+11,y,z],5,5,4,X,8)};
 // The short stop prevents a blank running on into the delivery shroud.
 work('Gauge stop',[0,0,0],()=>{
  box(591,0,285,6,63,51,1,1.5);box(591,0,314,8,63,12,7,1.5);
  for(let d of sides)cyl([591,d*19,251],4,36,4,Z,10)
 },t=>[[0,0,-33+33*hold(t,.477,.574,.665,.754)]],{recipes:[...brake,...flats,'Flywheel']});
 // The rear tool carrier can take a clamp, a knuckle press or a seam head.
 function ram(label,list,draw,meet,top,lift){
  equipment(label,list,()=>{
   cyl([514,0,top+66],13,136,4,Z,18,0,1);
   cyl([514,0,top+13],21,17,1,Z,20,0,2);
   cyl([514,0,top+23],16,4,7,Z,20);
   draw()
  },t=>[[0,0,meet*(1-lift(t))]])
 }
 equipment('Lower brake bed',brake,()=>{
  box(514,0,245,146,83,95,2,4);box(514,0,294,146,104,23,1,2);
  box(514,0,305,146,104,7,4,.65);
  for(const d of sides){
   box(514,d*43,241,116,5,81,6,1);
   for(let j=-2;j<=2;j++)box(514+21*j,d*47,238,11,7,54,1,2)
  }
 });
 ram('Web clamp',brake,()=>{
  box(514,0,320.5,138,102,14,3,1);
  box(514,0,333.5,126,55,13,2,2);
  box(514,0,342,107,42,9,6,2);
  for(const d of sides){
   for(let i=-2;i<=2;i++)box(514+i*25,d*39,329,16,12,3,1,.7);
   cyl([514+d*39,0,349],7,5,1,Z,6);
   cyl([514+d*39,0,351],4,4,4,Z,6)
  }
 },43,347,down);
 part('Channel web',brake,()=>box(0,0,0,146,2*edge,5,4,.25));
 for(const d of sides){
  // A neutral-axis bend conserves the length of the blank. The straight
  // tangent shortens by exactly the stock drawn into the rolled corner.
  part('Channel flange '+d,brake,()=>{
   box(0,d*20,0,146,40,5,4,.38);
   box(0,d*36,2.51,140,1.1,.19,3)
  },t=>{
   const a=fold(t);
   return t>=.95?off:[[x(t),d*(edge+R*sin(a)),pivotZ-R*cos(a)],X,d*a,[1,(40-R*a)/40,1]]
  });
  for(let j=0;j<4;j++)part('Channel bend '+d+'/'+j,brake,()=>{
   // Stepped cut edges prevent coincident end caps as the bend closes.
   box(0,0,0,145.84-.14*j,1,4.98,4)
  },t=>{
   const a=fold(t),mid=(j+.5)*a/4;
   if(t>=.95||a<.001)return off;
   return [[x(t),d*(edge+R*sin(mid)),pivotZ-R*cos(mid)],X,d*mid,[1,16*Math.tan(a/8),1]]
  });
  // Hinge axis is the centre of curvature of the outside radius. The
  // polished wear face is 8 cm away, tangent to the sheet through 90°.
  equipment('Folding leaf '+d,brake,()=>{
   box(0,d*26,-10,144,50,4,3,.6);
   box(0,d*28,-17,144,55,11,2,2);
   box(0,d*49,-11,145,14,6,6,1);
   for(let j=-2;j<=2;j++){
    cyl([j*28,d*49,-7.9],3,1,1,Z,6);
    box(j*28,d*54,-17,16,4,6,1,1)
   }
   for(const u of sides){
    box(43*u,d*26,-23,13,45,9,1,1);
    box(43*u,d*30,-27,13,25,8,7,1.2);
    bushing(43*u,d*34,-26)
   }
  },t=>[[514,d*edge,pivotZ],X,d*leaf(t)]);
  // Matched hydraulic jacks pivot between the frame and both clevises.
  const pin=t=>{
   const a=leaf(t),dy=d*(edge+34*cos(a)+26*sin(a)-106),dz=pivotZ+34*sin(a)-26*cos(a)-210;
   return {dy,dz,angle:Math.atan2(-dy,dz)}
  };
  equipment('Brake cylinders '+d,brake,()=>{
   for(const u of sides){
    const i=u*43;
    bushing(i,0,0);cyl([i,0,36],10,58,6,Z,16,0,1);
    for(const z of [11,60,65])cyl([i,0,z],11,5,1,Z,16,0,1);
    box(i,0,7,14,12,15,2,1)
   }
  },t=>[[514,d*106,210],X,pin(t).angle]);
  equipment('Brake rods '+d,brake,()=>{
   for(const u of sides){
    const i=u*43;
    cyl([i,0,-40],5.6,74,4,Z,16);
    cyl([i,0,-11],7.3,10,1,Z,14)
   }
  },t=>{const p=pin(t);return [[514,d*106+p.dy,210+p.dz],X,p.angle]})
 }
 // On flat jobs the same press takes a levelling block. The contact face
 // seats on the individual wire crossings of the woven strip.
 equipment('Transfer bolster',flats,()=>{
  box(514,0,238,132,168,80,2,7);
  box(514,0,289,149,208,38,1,4);
  box(514,0,303.5,146,197,10,3,1.5)
 });
 ram('Levelling platen',flats,()=>{
  box(514,0,318.5,141,167,10,4,.65);box(514,0,331,131,177,16,2,3);
  box(514,0,342,74,133,11,6,2);
  for(const d of sides)for(let j=-1;j<=1;j++)cyl([514+d*52,j*62,341],7.5,6,4,Z,6)
 },42,347,down);
 part('Cut sheet',['Sheet'],()=>box(0,0,0,146,184,5,4,.4));
 part('Copper ribbon',['Ribbon'],()=>{
  for(let j=-3;j<=3;j++)box(0,j*26,0,145,25.3,5,18,.5)
 });
 part('Gauze carrier',['Gauze'],()=>{
  for(let i=-11;i<=11;i++)box(0,i*7.6,-1,145,2.8,3,3,.4);
  for(let i=-9;i<=9;i++)box(i*7.6,0,1.5,2.6,174,2,4,.35)
 });
 // Tube cassette. A pair of tracking rolls flanks each strip. Their centres
 // follow the normal to the penultimate facet, leaving the seam clear.
 const len=184/24,tubes=['Tube'];
 const close=t=>stroke(t,.613,.718,.29);
 const release=t=>stroke(t,.752,.795,.31);
 const tubePoint=(k,q,dist=0)=>{
  const a=T*q/12,theta=k*a,r=a<1e-7?0:len/(2*sin(a/2));
  return [r?(r+dist)*sin(theta):k*len,311+(r?r*cos(.5*a)-(r+dist)*cos(theta):-dist),theta]
 };
 const welder=t=>stroke(t,.718,.761,.25),weldZ=tubePoint(5.5,1)[1]+2.5*cos(PI/12)+len*.5*sin(PI/12);
 for(const d of sides){
  for(let j=0;j<12;j++){
   const k=j-5.5;
   part('Tube stave '+d+'/'+j,tubes,()=>box(0,0,0,146,len+.15,5,j===0||j===11?4:3,.53),t=>{
    const [y,z,a]=tubePoint(k,close(t));return t>=.95?off:[[x(t),d*46+y,z],X,a]
   })
  }
  equipment('Mandrel bed '+d,tubes,()=>{
   box(514,d*46,244,145,21,93,1,4);
   box(514,d*46,296,144,12,21,3,2);
   box(514,d*46,307,140,6,3,4,.6);
  });
  for(const s of sides){
   const roll=t=>tubePoint(4.5*s,close(t)-release(t),6.5);
   equipment('Curling roller '+d+'/'+s,tubes,()=>{
    cyl(O,4,146,4,X,24,0,.35);
    cyl(O,2.8,160,2,X,14);
    for(const j of sides){
     cyl([j*78,0,0],4.5,7,6,X,16);
     cyl([j*78,0,-27],3.2,51,4,Z,10)
    }
   },t=>{const [y,z]=roll(t);return [[514,46*d+y,z]]});
   equipment('Curling slide '+d+'/'+s,tubes,()=>{
    for(const j of sides){
     cyl([514+j*78,0,261],6,63,2,Z,14,3.4,.4);
     cyl([514+j*78,0,290],7.5,6,6,Z,14,3.4,.4);
     box(514+j*78,0,225,17,17,15,3,1)
    }
   },t=>[[0,46*d+roll(t)[0],0]]);
  }
  part('Tube weld '+d,tubes,()=>cyl(O,1.4,146,4,X,10),t=>{
   const q=welder(t);return q>.002&&t<.95?[[x(t)+73*(q-1),46*d,weldZ],Z,0,[q,1,1]]:off
  });
 }
 equipment('Slitting guides',tubes,()=>{
  for(const s of sides){
   cyl([514+s*78,0,225],6,202,4,Y,14);
   box(514+s*78,0,207,29,210,21,2,2);
  }
 });
 const approach=t=>hold(t,.613,.718,.768,.793);
 ram('Seam carriage',tubes,()=>{
  box(514,0,381,34,125,17,6,2);
  for(const d of sides){
   box(514,46*d,370,183,21,16,2,2);
   for(const s of sides)cyl([514,46*d+8*s,361],4,178,3,X,12)
  }
 },38,388,approach);
 equipment('Seam wheels',tubes,()=>{
  for(const d of sides){
   box(0,46*d,359,23,27,8,6,1.3);
   cyl([0,d*46,weldZ+9],8.9,7,4,Y,22,0,.63);
   for(const s of sides)box(0,d*46+7*s,355,9,5,12,2,1);
   cyl([0,d*46,weldZ+9],3.6,22,2,Y,10)
  }
 },t=>[[441+146*(1-stroke(t,.03,.42)+welder(t)),0,38*(1-approach(t))]]);
 // Flywheel blanking die. Six waste slugs and the centre plug follow the
 // punches down through matching holes. The wheel itself stays full height.
 const wheels=['Flywheel'];
 function ringSlice(r0,r1,a,b,z,h,c,steps){
  const p=(t,r,d)=>xy(t,r,z+d);
  for(let j=0;j<steps;j++){
   const u=a+(b-a)*j/steps,v=a+(b-a)*(j+1)/steps;
   const poly=d=>[p(u,r0,d),p(u,r1,d),p(v,r1,d),p(v,r0,d)];
   face(poly(h),c,Z);face(poly(0),c,[0,0,-1]);
   const l=poly(0),m=poly(h);
   for(let k=0;k<4;k++)if(k===1||k===3||(!k&&!j)||(k===2&&j===steps-1)){
    let q=(k+1)%4;face([l[k],l[q],m[q],m[k]],c);
   }
  }
 }
 const slugs=(z,h,c,shrink=0)=>{
  around(6,a=>ringSlice(23+shrink,56-shrink,a+.116+shrink*.025,a+T/6-.116-shrink*.025,z,h,c,7));
  cyl([0,0,z+h/2],10-shrink,h,c,Z,24)
 };
 part('Flywheel web',wheels,()=>{
  cyl(O,69,5,3,Z,54,56,.35);cyl(O,23,5,4,Z,48,10,.35);
  around(6,a=>ringSlice(22.9,56.1,a-.116,a+.116,-2.5,5,3,2));
  for(let r of [59,65])cyl([0,0,2.53],r,0.16,4,Z,54,r-.84);
  around(6,a=>cyl(xy(a,16,2.51),2,.18,2,Z,8))
 });
 const strike=t=>stroke(t,.637,.68);
 part('Wheel trim',wheels,()=>slugs(-2.5,5,3,.03),t=>{
  return t<.76?[[x(t),0,311-22*strike(t)-84*stroke(t,.68,.76)]]:off
 });
 equipment('Wheel nest',wheels,()=>{
  cyl([514,0,253],67,111,2,Z,48,58,1);
  cyl([514,0,299],68.5,19,4,Z,48,57,1);
  cyl([514,0,211],94,22,1,Z,48,59,2);
 });
 // The short piercing stroke only starts once the pistons have brought
 // all seven punches into contact with the stationary strip.
 ram('Flywheel punches',wheels,()=>{
  box(514,0,349,132,122,19,2,4);
  cyl([514,0,343],72,11,6,Z,36,0,1);
  place([514,0,0],Z,0,()=>slugs(313.5,26,4,.75));
 },41,358,t=>stroke(t,.581,.637)+22/41*strike(t)-(1+22/41)*stroke(t,.691,.766));
 // A comb die divides the cut strip into parallel bars under the closing tool.
 // The exchange is hidden only while the die covers the entire blank.
 const bars=['DPMI04','DPMI12'];
 equipment('Slitting bolster',bars,()=>{
  box(514,0,246,148,206,114,2,6);
  for(let j=-5;j<=5;j++)box(514,j*17,305,148,15,7,4,1)
 });
 const shearStroke=t=>hold(t,.575,.637,.723,.781);
 ram('Slitting comb',bars,()=>{
  box(514,0,329,154,202,26,2,3);
  for(let j=-5;j<=5;j++)box(514,j*17,315,148,15,5,4,1);
  for(const d of sides)box(514,d*100,314,154,7,27,6,1)
 },42,342,shearStroke);
 part('Bar blank',bars,()=>box(0,0,0,146,184,5,3,1),t=>t<.671?follow(t):off);
 for(const [id,ribbed] of [['DPMI04',false],['DPMI12',true]]){
  part(ribbed?'Deformed reinforcing bars':'Round bars',[id],()=>{
   for(let j=-5;j<=5;j++){
    cyl([0,j*17,0],5.1,146,3,X,12);
    if(ribbed)for(let i=-6;i<=6;i++)cyl([i*11,j*17,0],6.2,2,2,X,10)
   }
  },t=>t<.671?off:follow(t,2.6))
 }
}
