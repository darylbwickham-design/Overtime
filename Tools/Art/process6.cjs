'use strict';
// Ground coordinates in centimetres. Each vessel carries its own load to the
// foundation. Only the socket, controls, access rail and bolt sizes are common.
const M=require('./mesh.cjs');
const {PI,T,X,Y,Z,O,sin,cos,mul,xy,place,around,box,beam,rod,pipe,plate,turn,ring,cyl}=M;
const {port,serviceDoor,extrusion}=require('./hardware.cjs');
const {layout}=require('./access.cjs');
const both=[-1,1];
const V=(x,y,z,r,h,c=2,hole=0,n=24)=>cyl([x,y,z],r,h,c,Z,n,hole,Math.min(3,h/6));
const bolt=(x,y,z,r=6,n=Z,c=4)=>cyl([x,y,z],r,r*.9,c,n,6);
function nuts(x,y,z,r,n=12,k=6){
 around(n,a=>bolt(x+cos(a)*r,y+sin(a)*r,z,k),PI/n)
}
function oct(x,y,z,w,d,h,r,c){
 const a=w*.5,b=d*.5;
 extrusion([x,y,z],X,Y,[[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]],h,c)
}
function shoe(x,y,w,d,c=2){
 oct(x,y,14,w,d,14,19,1);
 oct(x,y,24,w-6,d-6,12,16,c);
 for(const u of both)for(const v of both)bolt(x+u*(w/2-20),y+v*(d/2-20),26,7)
}
function column(x,y,h,w,d,c=2){
 shoe(x,y,w+66,d+60,c);
 box(x,y,(h+17)*.5,w,d,h-17,1,7);
 for(const s of both)box(x+w*.45*s,y,(h+17)*.5,17,d+9,h-31,c,3);
 for(const z of [42,h-17])box(x,y,z,w+26,d+31,27,3,4);
 box(x,y,h-5,w+41,d+52,13,c,3)
}
function hatch(x,y,z,r,c=2){
 cyl([x,y,z],r,21,c,Y,24,0,3);
 cyl([x,y-11,z],r*.82,9,1,Y,24,0,2);
 cyl([x,y-17,z],r*.60,8,3,Y,18,0,2);
 around(8,a=>bolt(x+r*.88*cos(a),y-13,z+r*.88*sin(a),r*.077,Y,4));
 for(const s of both)box(x+s*r*.28,y-24,z,9,11,r*.69,2,2);
 box(x,y-30,z,r*.66,7,11,6,2)
}
function band(x,y,z,r,c=3){
 V(x,y,z,r+11,13,c,r-7);V(x,y,z+7.5,r+9,5,1,r-6);nuts(x,y,z+11,r+3,12,5)
}
function flange(p,a,r,c=2){
 const [u,v]=M.frame(a);
 cyl(p,r,16,c,a,20,r*.55,2);
 for(const s of both)cyl(M.add(p,mul(a,s*8)),r-3,5,3,a,20,r*.55,1);
 around(8,t=>cyl(M.add(p,M.add(mul(u,r*.789*cos(t)),mul(v,r*.789*sin(t)))),r*.076,27,4,a,6))
}
function pipeRun(path,r,tint=3){
 // Tight pipework uses cast elbow blocks. A swept bend below its
 // minimum radius would fold the bore inside out.
 if(path.length===2||path.every((p,i)=>!i||M.len(M.sub(p,path[i-1]))>r*3.85))pipe(path,r,tint,2.45,12);
 else{
  for(let i=1;i<path.length;i++){
   const p=path[i],q=path[i-1],v=M.sub(p,q);
   if(M.len(v)>.01)rod(q,p,r,tint,16);
   if(i<path.length-1)box(...p,r*2.28,r*2.28,r*2.28,2,r*.52)
  }
 }
 for(const [a,b] of [[path[0],path[1]],[path.at(-1),path.at(-2)]]){
  const d=M.sub(b,a),q=M.unit(d);
  if(M.len(d)>r*2.8)flange(M.add(a,mul(q,r*.94)),q,r*1.39)
 }
}
function wheel(x,y,z,r=36){
 // Handwheel and pack gland at the end of a valve spindle.
 cyl([x,y+24,z],10,58,4,Y,10);
 cyl([x,y+34,z],22,16,2,Y,8);
 ring([x,y,z],Y,r,4.8,6,24);
 around(5,a=>rod([x,y,z],[x+r*cos(a),y,z+r*sin(a)],3.4,2,7));
 cyl([x,y,z],11,19,6,Y,10);
 bolt(x,y-12,z,7,Y,1)
}
// Each feed has a separate sill. No shared skirt across a mixed bank.
// X is outward in the local frame. Everything stays behind the coupler lips.
function ports(b,kind,col,attach){
 for(const s of both){
  const solids=b.ports[s<0?1:2],total=solids+b.ports[s<0?3:4];
  for(let i=0;i<total;i++){
   const wet=i>=solids,{y,support}=port(b,s,i,total,wet);
   const h=wet?341:308;
   place([s*b.l/2,y,0],Z,s>0?0:PI,()=>M.across(support,()=>{
    if(kind==='pier'&&wet){
     shoe(-173,0,296,212,3);
     box(-193,0,60,208,179,85,1,11);
     box(-179,0,82,252,205,24,col,5)
    }else{
     box(-176,0,10,303,247,20,1,5);
     box(-197,0,24,261,253,16,2,4);
     for(const d of both){
      bolt(-88,d*113,34,7);
      bolt(-304,d*113,30,8)
     }
    }
    if(wet){
     // Rear stub and shock joint, followed by the process-specific run.
     cyl([-269,0,180],69,132,2,X,20,0,7);
     for(let x of [-268,-293,-321])cyl([x,0,180],77,13,kind==='pier'?3:1,X,18,65,2);
     flange([-332,0,180],X,76,col);
     if(kind==='pier'){
      // Round intake cowl and two pin-jointed legs.
      cyl([-163,0,180],131,107,2,X,32,103,4);
      cyl([-120,0,180],131,14,col,X,32,109,3);
      for(const d of both)beam([-165,76*d,37],[-165,103*d,183],27,42,2,4);
      box(-174,0,311,163,150,35,col,6)
     }else{
      for(const d of both){
       box(-153,d*110,186,153,27,231,2,6);
       box(-162,d*125,195,123,11,147,col,4);
       plate([-154,d*131,187],mul(X,-d),Z,78,94,26);
       box(-196,d*92,53,149,41,47,2,5);
       for(const j of [-1,1])bolt(-169+36*j,d*133,250,5,Y)
      }
      if(kind==='hot'){
       for(let a of [-1,1]){
        beam([-241,a*96,91],[-274,a*96,288],39,44,2,4);
        box(-170,a*106,h-14,181,36,44,1,5)
       }
       for(let a=-2;a<=2;a++)box(-183,a*42,h,165,29,24,col,4)
      }else{
       box(-201,0,h-2,199,237,25,col,6);
       plate([-199,0,h+11],X,Y,160,178,24)
      }
     }
    }else{
     // Folded chute. Retain the 180 cm clear guide at the actual throat.
     box(-236,0,143,154,214,209,1,15);
     for(const d of both){
      box(-153,d*119,160,199,21,259,2,5);
      box(-152,d*129,147,177,9,186,col,3);
      for(let j=0;j<4;j++)box(-152,d*134,102+j*26,102,5,11,1,1);
      for(let x of [-216,-83])for(let z of [74,223])bolt(x,d*136,z,5,Y)
     }
     if(kind==='hot'){
      extrusion([-107,0,0],Y,Z,[[-126,260],[126,260],[126,295],[91,342],[-91,342],[-126,295]],186,col,2);
      box(-175,0,338,204,173,21,2,4);
      plate([-164,0,349],X,Y,142,136,32)
     }else if(kind==='wash'){
      for(let d of both)beam([-85,d*96,277],[-272,d*96,341],28,36,col,3);
      box(-261,0,325,133,235,52,2,8);
      box(-266,0,351,139,229,12,col,2)
     }else{
      box(-191,0,300,221,239,26,2,5);
      box(-197,0,317,178,220,18,col,3);
      plate([-197,0,327],X,Y,143,176,32)
     }
    }
   }));
   attach(s,y,wet,i)
  }
 }
}
function service(b,colour,attach,frames){
 const W=b.w/2,L=b.l/2,lane=layout(b),entry=lane.ladders[0][0];
 // Power feed, status light and local disconnect terminate in independent
 // bolted pads with runs returning to a beam or vessel support.
 for(const [x,y,w,d] of [[0,W-70,131,122],[-L+192,-W+87,102,106],[L-253,-W+95,228,150]]){
  shoe(x,y,w+8,d+4,colour);
  box(x,y,57,w-29,d-25,71,2,9);
  box(x,y,92,w,d,15,colour,3);
  const [ax,ay]=attach(x,y);
  beam([x,y,64],[ax,ay,88],39,47,2,5);
  if(x>0)plate([x,y-(d-25)/2-1,57],X,Z,w-61,31,32)
 }
 // Keep the service aisle above the level-400 gallery and its edge free.
 for(const [x,y] of frames){
  beam([x,y,352],[x,-W+65,352],36,52,2,5);
  beam([x,y,178],[x,-W+125,337],29,31,colour,3);
  box(x,-W+69,353,57,53,54,1,5);
  box(x,-W+42,353,49,7,35,3,1);
  for(const d of both)bolt(x+d*13,-W+37,353,5,Y)
 }
 box(-3,-W+181,366,b.l-523,34,31,2,4);
 for(const d of both){
  const x=entry+d*44;
  box(x,-W+64,203,23,28,349,2,3);
  for(const z of [41,211])beam([x,-W+72,z],[x,-W+222,z],21,22,3,2)
 }
 // Distinct mid-span stringer for the ladder. Its back leg is below the
 // platform, never in the upper climb corridor.
 box(entry,-W+225,203,123,35,351,1,5);
 box(entry,-W+225,22,146,60,44,colour,5);
 // Land the five inclined brackets from access.build on the back edge.
 const [lo,,,hi]=lane.platforms[0];
 for(let i=0;i<5;i++){
  const x=lo+39+(hi-lo-78)*i/4;
  if(Math.abs(x-entry)>75){
   box(x,-W+192,301,23,28,151,2,3);
   box(x,-W+193,242,38,36,35,3,4);
   bolt(x,-W+173,234,6,Y)
  }
 }
 if(lane.ladders.length>1){
  const [x,y,start,end]=lane.ladders[1],inner=lane.platforms[1][4];
  for(const d of both){
   const u=x+81*d,v=x+44*d;
   box(u,inner-15,(end+347)/2,31,31,end-371,2,3);
   beam([u,-W+172,359],[u,inner-15,359],32,34,2,3);
   box(v,y+52,(start+end)/2-10,17,24,end-start-15,2,2);
   for(let z=start+65;z<end-40;z+=162){
    beam([v,y+51,z],[u,inner-15,z],15,17,3,2);
    box(u,inner-15,z,37,37,23,colour,3)
   }
   box(u,inner-14,end-223,39,40,42,3,4)
  }
 }
}
function kiln(b,lift){
 // Kiln load enters at two tyre stations. Let the inclined drum expand
 // toward the outlet on a pair of shoe plates with visible slide rails.
 for(const [x,h] of [[-361,420],[469,420]]){
  for(const d of both){
   const y=-37+167*d;
   shoe(x,y,288,270,2);
   extrusion([x,y-100,0],X,Z,[[-120,19],[120,19],[93,320],[-93,320]],200,3);
   for(const q of both){
    beam([x+q*115,y-104,42],[x+q*80,y-104,303],17,26,2,2);
    box(x+q*80,y,360,32,223,64,2,4);
    for(const j of both)bolt(x+q*77,y+j*91,396,8)
   }
   box(x,y,318,211,237,38,1,6);
   box(x,y,355,164,211,43,4,5);
   box(x,y,h-28,211,225,59,2,9);
   if(d<0){
    box(x,y-105,184,121,18,183,1,4);
    plate([x,y-115,184],X,Z,103,161,41);
    for(let j of both)box(x+j*82,y-115,200,11,26,178,6,2);
    pipe([[x-33,y-125,129],[x-33,y-175,129],[x+45,y-175,129],[x+45,y-115,319]],8,4,2.3,10)
   }
  }
  box(x,-37,385,157,615,49,2,4);
  box(x,20,138,160,268,61,2,5)
 }
 // The cantilever at the far side of the burner cheek must reach both
 // guide bars. Transfer its weight to the top of the receiving socket.
 box(1063,-27,lift+351,143,116,31,2,5);
 box(1067,-32,lift+529,104,74,33,2,4);
 for(let x of [1015,1115]){
  beam([x,-28,315],[x,-28,lift+345],22,55,3,3);
  box(x,-28,334,47,81,24,2,5);
  for(let s of both)bolt(x,-28+s*33,348,6)
 }
 // Short fired breeching and clinker chute sit on split, braced columns.
 for(const [x,y,w,d,z] of [[-725,132,452,555,427],[774,-24,291,571,390]]){
  for(const q of both){
   column(x,y+q*d*.35,z-29,w*.58,100,2);
   for(let i=0;i<5;i++)box(x-95+i*47,y+q*d*.35-57,223,19,18,218,6,3)
  }
  box(x,y,z-17,w,d,38,2,7);
  for(let v of both)beam([x+v*w*.26,y-d*.34,73],[x+v*w*.26,y+d*.34,338],28,33,3,3)
 }
 for(const s of both)box(44,197*s,246,629,50,59,2,4);
 box(52,-77,336,301,320,84,1,13);
 box(53,-137,191,209,187,251,2,12);
 hatch(53,-233,211,75,6);
 shoe(53,-137,282,257);
 for(const x of [-798,-602,-423,-240,8,215,432,645,812]){
  beam([x,-245,345],[x,-479,391],26,37,2,4)
 }
 box(0,-406,393,1754,182,34,2,7);
 box(80,-493,415,1542,117,44,2,6);
 for(let x of [-595,-333,46,427,751])beam([x,-461,363],[x,-538,417],19,29,3,3);
 pipeRun([[-759,-125,118],[-759,-362,118],[805,-362,118],[805,-198,118]],29);
 ports(b,'hot',6,(s,y,wet,i)=>{
  if(wet)pipeRun([[s*881,y,180],[s*770,y,180],[s*770,136,180],[s*770,136,396]],37);
  else box(s*855,y,151,241,208,218,2,18)
 });
 service(b,2,(x,y)=>x?[Math.sign(x)*779,-323]:[0,191],[[-752,-196],[-368,-269],[54,-231],[471,-264],[785,-224]])
}
function tower(b,lift){
 // Radiating hearth stave piers carry the smelter shell. A recessed band
 // exposes the refractory running behind the cooled iron shoes.
 const y=65;
 turn([0,y,0],Z,[[0,0],[0,430],[21,432],[36,403,3],[61,382],[72,302],[349,329,1],[375,372],[418,372],[438,334],[438,0]],2,48);
 for(const z of [126,216,316])V(0,y,z,348,18,1,289);
 for(const z of [146,241,299])V(0,y,z,327,16,14,307);
 band(0,y,390,374,3);
 around(16,(a,i)=>place([0,y,0],Z,a+PI/16,()=>{
  box(378,0,71,92,98,84,1,7);
  beam([392,0,90],[341,0,351],94,73,i%4?2:6,8);
  beam([412,0,107],[361,0,327],42,58,1,7);
  for(let z of [141,278])cyl([455-z*.19,0,z],12,26,3,X,8);
  box(384,0,345,79,116,39,3,6);
  bolt(407,0,366,9)
 }));
 for(const s of both){
  V(s*492,25,355,74,69,1);V(s*492,25,396,89,21,6);
  pipeRun([[s*492,25,376],[s*492,25,247],[s*287,25,247]],38);
  // Support the exposed bucket guides, with independent guide shoes.
  const x=355+151*s;
  column(x,-424,300,58,66);
  box(x,-424,301,87,89,28,6,5);
 }
 // Return straps mate the transverse braces with the vertical guides.
 // Clear the moving skip including its wider top flange.
 for(let d of both){
  const x=355+157*d;
  for(const z of [289,512,749,961,1225]){
   box(x,-381,z+lift,17,98,22,3,3);
   bolt(x,-437,z+lift,7,Y)
  }
 }
 // Annular pilot for the winding sheave bearing. The shaft runs through
 // its bore and the lower hoist lines stay on the drum shoulders.
 cyl([355,-460,lift+1303],73,56,2,Y,28,64,2);
 box(355,-430,331,384,145,73,1,7);
 for(let d of both)box(355+112*d,-430,388,43,120,53,2,4);
 ports(b,'hot',2,(s,y,wet)=>{
  if(wet){
   pipeRun([[482,0,180],[422,0,180],[422,0,281],[602,0,281],[602,0,417]],39);
   for(let x of [522,578])cyl([x,0,280],55,21,1,X,14)
  }else{
   box(-441,0,169,221,212,219,2,22);
   box(-437,0,296,219,194,77,6,10);
   for(let i=0;i<5;i++)box(-448,-85+i*42,338,140,23,17,1,2)
  }
 });
 service(b,2,(x,y)=>x?[Math.sign(x)*282,-200]:[0,433],[[-488,-80],[-231,-172],[53,-265],[355,-393],[485,-405]])
}
function still(b,lift){
 // The middle vapour column is set back. Each pot has an independent
 // dished bottom and a visible low-point drain, not a shared block.
 for(const [x,y,r] of [[-572,-88,213],[0,104,234],[572,-88,201]]){
  turn([x,y,0],Z,[[95,0],[95,45],[145,48],[190,r*.59,3],[239,r*.82],[285,r*.92],[349,r],[387,r+5,1],[404,r-9],[404,0]],2,36);
  band(x,y,314,r,3);V(x,y,372,r+14,17,6,r-6);
  around(4,t=>place([x,y,0],Z,t+PI/4,()=>{
   shoe(r+24,0,111,118,3);
   beam([r+24,0,22],[r-8,0,333],57,51,2,5);
   box(r-2,0,326,67,92,76,3,6);
   for(let z of [97,158,217])cyl([r+58-.1*z,0,z],8,12,4,X,8);
   beam([r*.48,0,192],[r+7,0,117],22,30,1,3)
  }));
  V(x,y,125,69,19,1);V(x,y,103,76,18,2);
  pipeRun([[x,y,158],[x,y,71],[x,-418,71]],27);
  wheel(x,-479,104,36);box(x,-413,99,78,58,57,2,9)
 }
 // Extend the compressor legs and pipe returns to the utility header.
 for(let s of both){
  column(s*853,341,lift+161,132,122,3);
  V(s*853,341,lift+153,112,26,2);
  box(s*854,0,lift+188,103,413,47,2,8);
  box(s*852,-82,lift+172,145,322,73,2,9);
  pipeRun([[s*957,341,lift+184],[s*957,341,326],[s*857,341,326]],17);
  pipeRun([[s*853,341,183],[s*853,-88,183],[s*657,-88,183]],22)
 }
 for(const [x,y,r] of [[-572,-88,213],[0,104,234],[572,-88,201]]){
  for(let d of both)pipeRun([[x+d*r*.6,y+327,lift+250],[x+d*r*.6,y+327,283],[x+d*r*.6,y+124,283]],19);
  for(let j=-1;j<=1;j++)pipeRun([[x+j*90,y-288,lift+154],[x+j*90,y-288,105],[x+j*90,-414,105],[x+j*90,-414,70]],14)
 }
 pipeRun([[-735,-419,71],[742,-419,71]],32);
 for(let j=-3;j<=3;j++)cyl([239*j,-419,71],42,14,j===0?6:1,X,16);
 for(let x of [-905,730])column(x,-403,350,44,47,3);
 for(const x of [-884,-590,-298,0,298,590,684])box(x,-472,313,33,83,42,2,4);
 box(-77,-458,296,1665,58,26,2,4);
 ports(b,'pier',3,(s,y,wet)=>{
  if(wet)pipeRun([[s*891,y,180],[s*792,y,180],[s*792,-88,180],[s*624,-88,180]],36);
  else{
   box(831,y,161,208,203,214,2,16);
   box(804,y,274,184,177,42,3,5)
  }
 });
 service(b,3,(x,y)=>x?[Math.sign(x)*639,-379]:[0,277],[[-875,-391],[-540,-305],[-151,-98],[152,-98],[577,-299],[731,-382]])
}
function mixer(b,lift){
 // Compact bottom drive, ring of dampers and a stepped three-pot dose rack.
 const x=-158;
 turn([x,0,0],Z,[[0,0],[0,244],[22,244],[38,211],[48,146],[194,137],[208,158,1],[232,158],[254,200,3],[298,274],[353,292],[376,272],[376,0]],2,36);
 band(x,0,268,218);
 V(x,0,335,297,26,6,252);
 around(16,t=>box(x+146*cos(t),146*sin(t),122,24,15,129,3,3,t));
 around(6,t=>place([x,0,0],Z,t+PI/6,()=>{
  shoe(278,0,148,131,3);
  box(270,0,77,82,85,123,2,9);
  V(270,0,179,34,105,4);
  for(let z of [136,162,188,214])V(270,0,z,51,14,1,31,16);
  box(265,0,261,88,91,89,2,9);
  for(let d of both)bolt(314,d*28,270,7,X)
 }));
 // Motor between two isolators with a visible reduction casing.
 cyl([x,-319,136],84,396,2,Y,24,0,6);
 for(let z of [213,322,452])cyl([x,-z,136],92,17,3,Y,24);
 hatch(x,-518,136,78,6);
 for(let d of both)beam([x+45*d,-483,23],[x+45*d,-328,76],41,43,2,4);
 shoe(x,-429,198,210);
 for(const y of [-249,0,249]){
  V(404,y,336,109,54,3);
  V(404,y,295,88,62,2);
  pipeRun([[405,y,298],[405,y,180],[116,y,180]],32);
  box(211,y,181,80,87,76,2,9)
 }
 for(let d of both){
  column(317,d*319,331,51,48,3);
  box(371+d*72,0,314,47,743,44,2,6)
 }
 column(112,279,368,117,108,2);
 ports(b,'wash',3,(s,y,wet)=>{
  if(!wet){
   box(-436,y,150,216,218,209,2,13);
   box(-404,y,305,188,183,131,3,14)
  }else if(s<0){
   const yy=y*.38;
   pipeRun([[-481,y,180],[-349,y,180],[-349,yy,268],[-203,yy,268]],31)
  }else pipeRun([[476,y,180],[358,y,180],[358,y,314]],31)
 });
 service(b,2,(x,y)=>x?[x<0?-423:318,-342]:[117,287],[[-488,-466],[-164,-317],[116,-193],[321,-332],[498,-150]])
}
function wash(b,lift){
 // Twelve spring packs isolate the loaded pan. The lower flange spreads
 // load around the rim, leaving the entire centre open for the sludge cone.
 turn(O,Z,[[41,0],[41,141],[75,155],[114,154],[152,203],[262,538],[286,613],[305,778],[329,784],[329,0]],2,64);
 V(0,0,287,707,31,3,493,64);
 V(0,0,307,792,23,1,699,64);
 around(12,(a,i)=>place(O,Z,a+PI/12,()=>{
  shoe(721,0,204,261,3);
  box(710,0,53,133,201,74,1,10);
  box(705,0,91,148,224,24,2,6);
  for(const d of both){
   const y=56*d;
   V(708,y,183,23,191,4,0,14);
   // Continuous helix, wound with opposite hands around paired spindles.
   const points=Array.from({length:69},(_,j)=>[708+37*cos(j*PI/8),y+37*d*sin(j*PI/8),109+j*2.14]);
   for(let j=1;j<points.length;j++)rod(points[j-1],points[j],10,6,8);
   for(let z of [110,253])V(708,y,z,51,24,3,0,18)
  }
  box(716,0,279,163,222,44,2,6);
  beam([685,0,282],[199,0,112],31,40,3,4);
  for(let y of [-89,89])bolt(799,y,274,9,X)
 }));
 for(let s of both){
  column(s*896,671,191,120,118);
  pipeRun([[s*896,671,181],[s*896,671,76],[s*896,417,76],[s*311,417,76],[s*311,0,76],[s*89,0,76]],27);
  box(s*835,0,316,174,519,48,3,8);
  for(let y of [-252,252])beam([s*837,y,34],[s*837,y,310],43,48,2,6)
 }
 pipeRun([[0,-123,99],[0,-826,99],[0,-826,299]],48);
 box(0,-820,251,166,147,216,2,14);shoe(0,-820,195,202);
 hatch(0,-894,244,59,3);
 for(let x of [-633,-361,347,641])beam([x,-557,327],[x,-952,361],44,31,3,3);
 box(0,-935,356,1440,44,38,2,4);
 ports(b,'wash',6,(s,y,wet)=>{
  if(wet)pipeRun([[-889,y,180],[-821,y,180],[-821,y,366]],37);
  else {
   box(805*s,y,150,286,219,207,2,13);
   box(729*s,y,246,143,190,166,3,9)
  }
 });
 service(b,2,(x,y)=>x?[Math.sign(x)*526,-528]:[13,701],[[-857,-261],[-496,-473],[-201,-694],[193,-693],[505,-498],[838,-231]])
}
function paper(b,lift){
 // Pairs of journal chairs span a separate white-water trough. Keep the
 // drive side solid, the operator side open to the draw-off screws.
 for(const d of both){
  const y=d*352;
  for(const x of [-486,0,486]){
   shoe(x,y,297,204,3);
   extrusion([x,y-65,0],X,Z,[[-131,21],[131,21],[116,154],[81,358],[-81,358],[-116,154]],130,5);
   for(let s of both){
    beam([x+s*115,y-66,40],[x+s*74,y-66,331],20,26,2,3);
    bolt(x+s*83,y-82,115,9,Y)
   }
   box(x,y,346,232,204,39,2,5);
   box(x,y,371,193,167,34,4,5);
   box(x,y,388,167,162,13,1,3);
   if(d<0){
    box(x,y-67,220,106,18,184,1,6);
    V(x,y-92,211,17,182,4);
    for(let z=140;z<283;z+=13)V(x,y-92,z,19,5,2,0,12);
    box(x,y-83,208,84,54,42,3,4);
    wheel(x,y-150,209,36)
   }
  }
  box(0,y,299,1697,85,57,2,6);
  box(0,y,94,1573,74,55,2,5);
  for(let s of both){
   beam([s*68,y,112],[s*433,y,275],31,43,3,4);
   beam([s*68,y,263],[s*433,y,118],23,35,3,4);
   column(s*782,y,391,96,92,3)
  }
 }
 extrusion([819,0,0],Y,Z,[[-257,281],[-255,336],[255,336],[257,281],[104,112],[-104,112]],1612,3);
 for(let i=-9;i<=9;i++)box(i*86,0,336,59,513,19,2,3);
 pipeRun([[-827,-182,181],[-827,-221,82],[641,-221,82],[641,-42,82],[641,-42,151]],27);
 // Carry the entry nose back to the stationary pulp chest. The side
 // arms pass above the roll and outside the 405 cm moving web.
 for(const d of both){
  const y=d*224;
  box(-671,y,lift+486,29,32,217,2,4);
  box(-602,y,lift+593,166,28,21,3,3);
  beam([-671,y,lift+488],[-596,y,lift+589],16,22,2,2);
  for(let x of [-670,-557])bolt(x,y+d*16,lift+593,6,Y)
 }
 box(-715,431,415,314,189,101,2,12);
 cyl([-718,447,442],105,168,2,Y,24,0,8);
 box(782,0,361,205,771,54,2,8);
 for(let x of [757,991]){
  for(let y of [342,633])column(x,y,500,46,45);
  box(x,484,492,38,392,47,2,7);
  for(let j=0;j<9;j++)cyl([x,323+j*41,515],18,24,3,X,12)
 }
 for(let x of [-604,-212,220,595])box(x,-459,339,47,257,58,3,6);
 box(0,-511,352,1428,49,44,2,6);
 ports(b,'standard',3,(s,y,wet)=>{
  if(wet)pipeRun([[-885,y,180],[-731,y,180],[-731,y,334]],31);
  else{
   box(s*819,y,153,226,218,212,2,9);
   box(s*813,y,282,181,193,113,5,11)
  }
 });
 service(b,3,(x,y)=>x?[Math.sign(x)*799,-348]:[0,337],[[-780,-332],[-489,-341],[0,-337],[484,-324],[798,-336]])
}
function settler(b,lift){
 // A raised clarifier with a steep sludge cone. Three outriggers leave
 // room to withdraw the bottom valve and expose the solids draw-off.
 const x=-73,y=16;
 turn([x,y,0],Z,[[96,0],[96,51],[146,62],[160,93,1],[335,224,3],[384,247],[410,231],[410,0]],2,48);
 band(x,y,346,237);
 V(x,y,133,78,21,2);nuts(x,y,146,69,8);
 around(3,a=>place([x,y,0],Z,a+PI/2,()=>{
  shoe(347,0,215,202,2);
  beam([348,0,25],[214,0,358],94,94,2,8);
  for(let d of both){
   beam([323,37*d,57],[203,37*d,347],24,46,3,4);
   beam([332,38*d,98],[113,179*d,331],32,34,2,4);
   bolt(273,d*48,357,9,X)
  }
  box(222,0,354,97,151,58,6,7);
  box(362,0,51,112,142,51,3,6)
 }));
 pipeRun([[x,y,119],[x,-408,119],[302,-408,119],[302,-141,119],[495,-141,119]],37);
 shoe(x,-407,174,157);
 V(x,-407,104,69,169,2);wheel(x,-512,117,52);
 for(let z of [46,161])V(x,-407,z,79,17,3);
 ports(b,'pier',3,(s,y,wet)=>{
  const k=s<0?-135:y;
  pipeRun([[s*485,y,180],[s*360,y,180],[s*360,k,283],[s*497,k,283],[s*497,k,390]],35);
  pipeRun([[s*370,y,180],[s*199,y,180],[s*138,30,296]],26);
  if(s<0)column(-472,136,360,82,91)
 });
 service(b,2,(u,y)=>u?[Math.sign(u)*300,-174]:[-74,330],[[-481,-133],[-332,-119],[-82,-388],[193,-160],[472,-141]])
}
function heater(b,lift){
 // Each tube bundle has a fixed saddle at the inlet and an expansion
 // slide on the hot end. Condensate drops into two separate headers.
 for(const d of both){
  const y=222*d;
  for(const s of both){
   const x=s*452;
   shoe(x,y,294,287,2);
   for(const t of both){
    beam([x+102*t,y,16],[x+46*t,y,338],56,162,2,5);
    for(const f of both)box(x+123*t,y+f*56,47,23,38,46,3,3)
   }
   box(x,y,298,186,231,54,3,5);
   box(x,y,340,267,229,39,1,7);
   if(s>0)for(let q of both){
    rod([x-151,y+q*87,368],[x+151,y+q*87,368],17,4,14);
    box(x,y+q*86,365,96,50,46,2,4)
   }else box(x,y,369,208,219,45,6,7);
   box(x,y,392,184,199,23,2,3);
   for(let k of both)bolt(x+k*106,y-89,363,9)
  }
  box(0,y,282,933,53,57,2,5);
  cyl([0,y,157],88,1433,5,X,32,0,16);
  for(let x of [-682,-576,-313,0,313,576,682]){
   cyl([x,y,157],95,23,2,X,24,85,3);
   bolt(x,y-96,157,8,Y)
  }
  for(let x of [-721,715])flange([x,y,157],X,102);
  for(let x of [-276,278])pipeRun([[x,y,157],[x,y+183*d,157],[x,y+183*d,384]],34);
  column(536,d*385,405,86,82,3);
  pipeRun([[-783,y,378],[-783,y,159],[-620,y,159]],46)
 }
 // Inspection return bends visible along the operator side.
 for(let i=0;i<4;i++){
  const x=-251+i*164;
  pipeRun([[x,-230,155],[x,-445,155],[x+93,-445,155],[x+93,-230,155]],21,4);
  for(let dx of [0,93])cyl([x+dx,-364,155],31,19,2,Y,16)
 }
 pipeRun([[710,-222,152],[792,-222,152],[792,222,152],[710,222,152]],43);
 ports(b,'pier',6,(s,y)=>{
  if(s<0)pipeRun([[-891,y,180],[-773,y,180],[-773,Math.sign(y)*222,278]],42);
  else pipeRun([[885,y,180],[762,y,180],[762,y,394]],42)
 });
 service(b,2,(x,y)=>x?[Math.sign(x)*486,-285]:[0,221],[[-778,-230],[-447,-284],[-283,-239],[266,-237],[541,-384],[779,-213]])
}
function fractionator(b,lift){
 // Anchor cage around the tower skirt and a separate twin reflux skid.
 const x=-231,y=50;
 turn([x,y,0],Z,[[0,0],[0,357],[21,357],[37,339,3],[61,339],[69,270],[302,243],[355,264],[413,266],[413,0]],2,48);
 V(x,y,47,342,23,1,263,48);
 band(x,y,318,256);
 around(18,(a,i)=>place([x,y,0],Z,a+PI/18,()=>{
  V(312,0,83,16,87,4,0,14);
  V(312,0,105,25,27,1,0,6);
  if(i!==13){
   extrusion([0,-10,0],X,Z,[[244,74],[327,74],[284,267],[243,285]],20,3);
   box(307,0,86,72,66,18,2,3)
  }
 }));
 box(x,-218,207,190,71,193,2,23);
 hatch(x,-257,205,82,6);
 for(let d of both)beam([x+102*d,-256,111],[x+102*d,-447,16],27,33,2,4);
 for(let j=0;j<3;j++){
  box(x,-303-58*j,105-32*j,225,57,29,3,5);
  plate([x,-303-58*j,120-32*j],X,Y,207,45,24)
 }
 for(const y of [-142,242]){
  const x=361;
  V(x,y,347,161,104,2);
  band(x,y,371,161);
  V(x,y,261,126,119,3);V(x,y,207,111,42,2);
  for(let d of both){
   column(x+d*147,y,365,64,104,3);
   beam([x+d*149,y,319],[x,y,183],32,47,2,4)
  }
  pipeRun([[x,y,226],[x,y,105],[695,y,105],[695,Math.sign(y)*137.5,105],[695,Math.sign(y)*137.5,219]],34)
 }
 // Tie the overhead sender to the reflux tap. The boss occupies the
 // space behind the dial, leaving the pointer stroke unobstructed.
 rod([351,-381,lift+865],[351,-338,lift+877],15,3,16);
 cyl([351,-367,lift+865],24,13,2,Y,16,0,2);
 pipeRun([[-831,0,179],[-422,0,179]],52);
 pipeRun([[-96,159,184],[168,159,184],[168,159,293],[335,159,293]],33);
 ports(b,'pier',2,(s,y)=>{
  const x=s<0?-804:795;
  pipeRun([[s*885,y,180],[x,y,180],[x,y,388]],39);
  if(s>0)pipeRun([[809,y,189],[686,y,189]],33)
 });
 service(b,2,(x,y)=>x?[x<0?-474:515,-115]:[-256,306],[[-809,-51],[-483,-133],[-274,-175],[28,-76],[214,-147],[516,-139],[788,-125]])
}
function reactor(b,lift){
 // Bunded reaction cell. A decagonal catch pan is kept low, with separate
 // catalyst transfer rails projecting forward below a flanged service door.
 V(-14,30,14,481,28,1,0,10);
 V(-14,30,53,481,67,3,453,10);
 V(-14,30,87,489,13,2,451,10);
 turn([-14,30,0],Z,[[19,0],[19,190],[68,190],[84,143],[144,143],[197,247,3],[269,247],[335,264,5],[411,264],[411,0]],2,32);
 band(-14,30,334,265);
 around(8,t=>place([-14,30,0],Z,t+PI/8,()=>{
  oct(341,0,53,142,114,31,15,2);
  beam([367,0,38],[245,0,325],63,69,2,6);
  box(269,0,317,84,103,69,5,9);
  for(let s of both)bolt(314,s*28,326,9,X)
 }));
 for(let j=0;j<3;j++)ring([-14,30,188+51*j],Z,275,18,4,44);
 for(const d of both){
  column(d*381,0,402,95,101,3);
  box(-14+d*113,-357,114,29,412,43,2,4);
  box(-14+d*113,-371,138,22,386,14,4,2)
 }
 box(-14,-278,236,232,148,226,5,23);
 hatch(-14,-354,235,97,2);
 box(-14,-503,159,274,127,34,3,5);
 box(-14,-507,212,193,99,88,2,12);
 for(let j=-2;j<=2;j++)box(-14+32*j,-557,212,16,7,54,6,2);
 ports(b,'standard',5,(s,y,wet,i)=>{
  const q=s<0?322*Math.sign(y):y;
  if(wet){
   pipeRun([[s*481,y,180],[s*358,y,180],[s*358,q,273],[s*475,q,273],[s*475,q,383]],36);
   pipeRun([[s*375,y,180],[s*205,y*.66,180]],29)
  }else{
   box(s*411,y,162,202,205,213,2,17);
   box(s*451,y,297,153,173,171,3,11)
  }
 });
 service(b,3,(x,y)=>x?[Math.sign(x)*327,-245]:[0,451],[[-481,-367],[-267,-150],[126,-156],[325,-141],[471,-115]])
}
module.exports=(b,lift)=>({Kiln:kiln,Melttower:tower,Still:still,Mixer:mixer,Washdeck:wash,Cylindermill:paper,Settler:settler,Preheater:heater,Fractionator:fractionator,Reactor:reactor})[b.id](b,lift)
