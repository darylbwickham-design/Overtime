'use strict';
const {PI,T,X,Y,Z,O,cos,sin,add,sub,mul,unit,xy,around,extract,place,face,plate,block,box,beam,turn,cyl,rod,sweep,pipe,ring,bounds}=require('./mesh.cjs');
const pair=[-1,1],negY=[0,-1,0];
const drum=(x,y,z,r,h,c,n=20,hole=0,b=0)=>cyl([x,y,z],r,h,c,Z,n,hole,b);
const shaft=(x,y,z,r,h,c,n=16,hole=0,b=0)=>cyl([x,y,z],r,h,c,Y,n,hole,b);
function pins(p,axis,R,n,r,c=4){
 let a=axis[0]?Y:X,b=axis[2]?Y:Z;
 around(n,t=>cyl(add(p,add(mul(a,R*cos(t)),mul(b,R*sin(t)))),r,r*.94,c,axis,6))
}
function fan(p,axis,r,w,c,n){
 const run=()=>{
  drum(0,0,0,r*.16,w*1.38,11,12);
  around(n,t=>place(O,Z,t,()=>{box(r*.53,r*.04,0,r*.78,r*1.52/n,w*.6,c,0,.20);box(r*.86,r*.11,w*.25,r*.06,r*1.26/n,w*.36,4,0,.20)}));
  drum(0,0,w*.68,r*.09,w*.29,0,8);
 };
 place(p,X,axis===Z?0:PI/2,run)
}
function shell(x,y,z,r,h,c,cap=5,n=24){
 turn([x,y,z],Z,[[0,0],[0,r*.72],[h*.08,r],[h*.88,r],[h*.955,r*.9,cap],[h,r*.58,cap],[h,0,cap]],c,n);
 for(let t of [.11,.82])drum(x,y,z+h*t,r+5,13,1,n);
 drum(x,y,z+h*.86,r+3,7,11,n)
}
function rack(x,y,z,w,h,c=2){
 box(x,y,z,w,22,h,c,5);
 box(x,y-11,z,w-16,7,h-16,0);
 for(let j=0;j<5;j++)box(x,y-17,z+(j-2)*(h-20)/6,w-21,11,(h-20)/12,3);
}
function fence(a,b,c=7,h=89){
 let count=Math.ceil(Math.hypot(...sub(a,b))/185);
 for(let j=0;j<=count;j++){
  const p=add(a,mul(sub(b,a),j/count));rod(p,add(p,[0,0,h]),4.2,c,6)
 }
 for(let dh of [h*.48,h])rod(add(a,[0,0,dh]),add(b,[0,0,dh]),4.6,c,7)
}
function spindle(x,y,z,r,l,c){
 shaft(x,y,z,r*.86,l,c,20,0,4);
 for(let s of pair){
  shaft(x,y+s*l*.45,z,r,21,2,16);
  shaft(x,y+s*l*.5,z,r*.69,27,1,16);
  shaft(x,y+s*(l/2+15),z,r*.44,11,11,12)
 }
}
function station(b,index){
 const {id:k,h,w,l,ports:[mw,si,so,fi,fo]}=b,L=l/2,W=w/2;
 const hardware=require('./hardware.cjs');
 const detail=['hot','cold'].map(zone=>{
  const mod='./services-'+zone+'.cjs';
  if(process.env.HW_DRAFT==='1'&&!require('fs').existsSync(require('path').join(__dirname,mod)))return ()=>{};
  return require(mod)
 });
 const lift=index>=19?204:[175,156,175,168,187,192,188,220,193,221,186,216,203,176,207,181,227][index]||0;
 let offset=0;
 const accent=[6,6,7,8,9,7,6,6,7,6,6,8,9,5,8,9,7,9,9][index];
 const pieces=[],rigs=[];
 function move(label,pivot,axis,rate,mode,f,phase=0){
  pivot=add(pivot,[0,0,offset]);let part=extract(()=>{f();for(const emit of detail)emit.motion?.(k,label)});part.v=part.v.map(v=>sub(v,pivot));
  const name='Drive_'+k+'_'+pieces.length;
  pieces.push(part);rigs.push({name,label,pivot,axis,rate,mode,phase})
 }
 function motor(x,y,z,r,h,c=8){
  cyl([x,y,z],r,h,c,X,16,0,5);
  for(let i=-2;i<=2;i++)cyl([x+i*h*.14,y,z],r+5,6,1,X,14);
  cyl([x+h/2,y,z],r*.65,12,3,X,12);box(x,y,z+r,h*.44,r*.85,26,2,4);
  box(x,y,z-r-10,h,r*1.32,26,1,5)
 }

 function crusher(){
  
  // The two teeth banks turn downwards into one shared discharge hopper.
  for(let [x,s] of [[-161,1],[161,-1]])move('Crusher '+(s>0?'jaw A':'jaw B'),[x,0,335],Y,24*s,0,()=>{
   spindle(x,0,335,148,462,2);
   around(12,(t,i)=>{for(let j=-2;j<=2;j++){
    let a=t+s*.106*j+(s<0?PI/12:0);place([x,j*65,335],Y,a,()=>box(0,0,145,34,53,44,i%4?3:6,3))
   }});
   shaft(x,0,335,37,629,3,16);shaft(x,-319,335,62,17,1,18,26);box(x,-332,369,13,9,39,6,2);around(5,t=>place([x,-329,335],Y,t,()=>box(0,0,45,12,5,21,3,2)))
  });
 }
 function hearth(){
  
  turn([0,0,175],Z,[[0,0],[0,205],[61,244],[238,232,6],[288,171,5],[309,168,1],[310,0]],2,28);
  for(let z of [247,399])drum(0,0,z,248,25,1,28);
  around(10,t=>place(O,Z,t,()=>{
   box(238,0,325,19,84,119,1,7);box(248,0,326,7,49,93,0);
   for(let j of pair)box(254,j*13,322,7,11,81,14);
   box(235,0,393,34,22,43,11,3)
  }));
  move('Air register',[0,0,325],Z,23,21,()=>{
   for(let z of [279,371])drum(0,0,z,263,9,3,40,255);
   around(10,t=>place(O,Z,t,()=>{
    box(258,0,325,8,47,86,1,3);box(263,0,325,4,24,62,3,1)
   }))
  });
  drum(0,0,483,156,32,3,28,120,5);drum(0,0,485,119,4,14,24);
  move('Combustion impeller',[0,0,511],Z,-66,0,()=>fan([0,0,511],Z,119,26,1,8));
  for(let s of pair){
   drum(-176,s*171,361,47,372,2,16);
   drum(-176,s*171,537,55,46,5,16,32,5);drum(-176,s*171,532,31,4,0);
   move('Flue damper '+s,[-160,s*165,782],X,17,11,()=>{
    drum(-160,s*165,782,36,5,2);cyl([-160,s*165,782],6,131,3,X,10);box(-226,s*165,796,11,9,36,6,2)
   });
   pipe([[207,s*116,270],[207,s*153,439],[107,s*153,439]],13,10)
  }
 }
 function mill(){
  
  for(let i of [-1,1]){
   let x=i*213;
   for(let s of pair){
    box(x,s*205,292,267,81,293,8,15);
    for(let dx of pair)box(x+dx*104,s*217,291,42,91,314,7,6);
    box(x,s*205,453,304,117,53,7,8);
    for(let z of [241,381]){shaft(x,s*254,z,63,26,1,16,25);pins([x,s*269,z],Y,47,6,6)}
   }
   for(let s of pair){
    const z=311+s*70;
    move('Polishing roll '+i+'/'+s,[x,0,z],Y,33*s,0,()=>{
     shaft(x,0,z,67,401,4,22,0,4);shaft(x,0,z,23,570,2);
     for(let j of [-142,-112,113,142])shaft(x,j,z,68,6,11,18);
     box(x,-288,z+12,8,6,23,6);
    })
   }
   for(let s of pair)beam([x+s*100,199,477],[x+s*100,-198,477],24,17,3);
  }
  for(let s of [-1]){box(s*472,0,252,241,326,19,3,6);for(let j=-1;j<=1;j++)shaft(s*472+j*64,0,285,23,310,2,12)}
  box(0,0,296,182,311,13,1);
  move('Strip advance',[0,0,311],[105,0,0],12,12,()=>{
   // Edge break absorbs the last 8 mm of loaded-roll springback at the cut.
   box(-73,0,311,665,184,5,3,.95);for(let i=-3;i<3;i++)box(109*i,0,314,12,181,1,4)
  });
  pipe([[-318,-270,189],[-318,-276,205],[317,-276,205],[317,-276,188]],4.5,10)
 }
 function tool(){
  
  box(-143,81,310,157,242,288,8,18);box(-63,0,424,293,185,113,5,14);
  rack(-109,-95,420,152,80,1);box(19,-93,426,56,5,42,8,2);
  drum(0,0,355,71,49,1);drum(0,0,339,49,24,11);
  drum(0,0,201,147,25,0,24);drum(0,0,216,115,13,3,20);
  for(let j of pair)move('Vise slide '+j,[j*102,0,237],X,15,22,()=>{
    box(j*102,0,237,45,135,54,6,8);box(j*74,0,248,15,116,43,3)
  });
  drum(0,0,229,37,12,2,32,10,1);
  move('Feed quill',[0,0,249],[0,0,40],24,3,()=>{
   turn([0,0,0],Z,[[235,0],[235,7.5],[237,8,4],[261,8,3],[262,13,1],[265,15,11],[271,15,2],[273,21,3],[278,22,4],[287,22,1],[290,29,4],[336,29,4],[341,32,3],[354,32],[355,0]],2,28);
   around(8,a=>place(O,Z,a,()=>box(21.6,0,282,2.5,5,8,3,1)));
   around(4,a=>place(O,Z,a,()=>box(7.5,0,247,1,2,20,4,.3)));
   for(let z of [296,307,318])drum(0,0,z,30,3,2,24,26);
  });
  move('Feed screw',[202,0,230],X,33,0,()=>{
   cyl([186,0,230],11,152,4,X,10);ring([246,0,230],X,63,9,6,20);
   around(3,t=>rod([246,0,230],[246,63*cos(t),230+63*sin(t)],7,1,7));
   cyl([263,63,230],8,43,0,X,9)
  });
  pipe([[-174,169,370],[-174,177,462],[106,177,462],[106,36,462],[72,36,381]],11,10);
  for(let x of [-220,200])box(x,0,190,66,377,29,2,6)
 }
 function fitting(){
  
  drum(0,0,260,401,52,1,32);drum(0,0,293,365,27,3,32);
  move('Indexing fixture',[0,0,300],Z,11/6,5,()=>{
   drum(0,0,308,320,33,2,32);around(6,t=>place(O,Z,t,()=>{
    box(229,0,337,129,116,33,1,7);box(229,0,355,65,69,14,11,4);
    for(let s of pair)box(221,54*s,369,97,17,63,6,3)
   }));drum(0,0,338,93,47,4,16,34)
  });
  for(let s of pair){
   box(215,s*409,407,141,106,434,8,12);
   box(215,s*406,597,172,166,73,1,10);
   pipe([[215,s*452,371],[215,s*523,371],[215,s*523,655],[215,s*419,655]],16,10)
  }
  box(215,0,631,134,894,79,9,10);box(215,0,657,165,276,89,5,11);
  drum(215,0,684,62,90,1);drum(215,0,730,68,23,11);
  move('Swaging die',[229,0,399],[0,0,129],11,6,()=>{
   drum(229,0,506,39,208,4);drum(229,0,431,66,47,1);drum(229,0,384,39,40,7)
  });
  motor(-432,214,321,71,192);
  fence([-560,-516,236],[-95,-516,236])
 }
 function shaker(){
  
  for(let s of pair)for(let j of pair){
   const x=403*j,y=347*s;
   drum(x,y,221,54,77,1);
   for(let a=0;a<4;a++)drum(x,y,240+a*23,43,11,7,12,27)
  }
  for(let j of [0,1]){
   let z=294+137*j;
   move('Vibrating sieve '+(j+1),[0,0,z],[34,0,9],j?-93:93,1,()=>{
    box(0,0,z,1021,803,42,2,10);
    for(let i of [-1,0,1])for(let s of pair)plate([i*318,s*177,z+22],X,Y,312,342,25);
    for(let s of pair){
     box(0,s*391,z+39,1068,41,110,j?7:8,8);
     for(let i=0;i<8;i++)shaft(-458+i*132,s*414,z+41,9,14,1,6);
     for(let x of pair)box(x*484,s*379,z+52,72,66,80,1,6);
    }
    for(let i=-2;i<=2;i++)box(i*156,0,z+32,17,768,18,3)
   })
  }
  move('Balance mass',[0,-482,337],Y,93,0,()=>{
   shaft(0,-478,337,99,90,1);shaft(29,-529,360,58,21,6);shaft(0,-558,337,27,44,4,8)
  });
  for(let x of pair)box(x*175,-465,278,57,106,165,1,8);
  motor(276,531,230,112,353)
 }
 function alloy(){require('./alloy32.cjs').body()}
 function kiln(){
  
  box(-709,147,428,450,510,460,6,43);
  for(let j of [-1,1]){
   const x=-691+j*104,y=259;
   turn([x,y,616],Z,[[0,0],[0,97],[331,66,5],[405,67,6],[405,42,1],[336,40],[336,0]],2,20);
   for(let z of [733,862,993])drum(x,y,z,85,20,1,20,48)
  }
  rack(-706,-117,503,342,191);
  // Rotation follows the firebrick courses around the long axis.
  const axis=unit([1,0,-.081]),centre=[54,-37,535];
  for(let i of [-1,1]){
   let p=add(centre,mul(axis,i*416));
   for(let s of pair)box(p[0],p[1]+s*167,281,127,153,173,2,15);
   cyl(p,285,90,1,axis,28,243,8);
   cyl(add(p,mul(axis,40)),275,19,3,axis,28,244)
  }
  move('Inclined rotary kiln',centre,axis,7,0,()=>{
   cyl(centre,229,1280,6,axis,32,0,18);
   for(let i=-5;i<=5;i++)cyl(add(centre,mul(axis,i*113)),239,25,i%2?2:10,axis,28,216);
   around(14,t=>{let a=add(centre,[Math.sin(t)*18,229*cos(t),229*sin(t)]);rod(add(a,mul(axis,-311)),add(a,mul(axis,311)),8,1,6)});
   cyl(centre,246,69,1,axis,56,224);
   place(centre,Y,Math.atan(.081),()=>around(28,t=>place(O,X,t+PI+.269,()=>box(0,252,0,57,24,21,3,2))))
  });
  box(775,-25,401,282,550,507,5,28);box(775,-25,643,302,565,80,1,15);
  for(let i=-2;i<=2;i++)box(776+i*42,-305,447,18,14,191,14);
  pipe([[-717,12,643],[-717,12,889],[790,12,889],[790,12,662]],51,3);
  for(let j=-3;j<=3;j++)cyl([218*j,12,889],61,16,1,X,16);
  box(0,-464,199,1723,204,29,2,5);fence([-640,-538,215],[842,-538,215]);

 }
 function gantry(){
  
  for(let s of pair){
   for(let d of pair){
    const x=s*1040,y=d*715;
    box(x,y,735,154,147,1282,1,17);
    for(let u of pair){
     box(x+u*64,y,776,48,170,1114,7,10);
     beam([x+u*232,y,172],[x+u*56,y,726],75,98,2,8)
    }
    box(x,y,1357,209,178,130,7,12);box(x,y,1276,192,178,68,1,8);
    plate([x,y-87,886],X,Z,87,148,53)
   }
   const y=s*715;
   for(let z of [1166,1355])box(0,y,z,2624,166,71,7,11);
   for(let i=0;i<12;i++)beam([(i-6)*209,y,i%2?1340:1177],[(i-5)*209,y,i%2?1177:1340],42,40,2);
   box(0,y,1402,2580,83,28,4);box(0,s*448,229,2282,86,84,1,14);
   box(0,s*446,275,2211,43,19,4);
   for(let i=-4;i<=4;i++)box(i*233,s*344,255,142,152,77,2,9)
  }

  // Tool frame and travelling hoist share the same carrier offset.
  move('Crosshead',[0,0,1360],[634,0,0],5,7,()=>{
   for(let s of pair){
    box(s*151,0,1371,82,1130,128,2,9);
    // Raised trucks on either edge carry the axle bearings clear of the track.
    for(let j of pair){
     const x=j*163;
     beam([x,s*478,1368],[x,s*645,1550],67,66,2,7);
     for(let y of [636,794]){
      box(x,s*y,1486,79,28,119,2,7);
      shaft(x,s*y,1461,33,35,1,24,21,3)
     }
     box(x,s*714,1542,82,226,26,2,4);
    }
    box(0,s*715,1571,499,241,44,6,8);
    box(0,s*715,1594,411,174,9,2,3);
    box(0,s*528,1322,341,51,56,13,9)
   }
   box(0,0,1366,562,687,197,1,22);box(0,0,1426,592,685,102,6,17);
   for(let y of pair)plate([0,347*y,1430],mul(X,-y),Z,246,49,32);
   motor(0,415,1378,77,261);
   for(let s of pair){
    box(s*123,0,1492,172,531,38,2,8);
    plate([123*s,0,1512],X,Y,138,471,42);
    for(let d of pair)hardware.collar([s*159,d*723,1601],Z,48,18,7)
   }
   for(let j of [-1,1]){
    shaft(j*205,-368,1394,53,70,2,30,16);shaft(j*205,-406,1394,33,12,4,18,0,2);
    pipe([[j*263,93,1326],[j*342,93,1326],[j*342,-306,1326],[j*263,-306,1326]],17,1,4)
   }
   for(let x of pair)for(let y of pair)rod([x*155,y*177,1282],[x*155,y*177,703],13,4);
  });
  move('Cable lift',[0,0,656],[634,0,0],5,8,()=>{
   for(let x of pair)for(let y of pair)cyl([x*155,y*177,792],22,381,11,Z,12);
   box(0,0,595,498,551,153,6,21);box(0,0,522,437,488,69,2,8);
   plate([0,-278,599],X,Z,170,114,40);
   for(let s of pair){
    hardware.serviceDoor(s*166,-277,596,126,98,42);
    for(let u of pair){
     drum(155*s,177*u,680,49,46,1,16,23);drum(155*s,177*u,707,42,16,3,16,23);
     box(222*s,0,599,74,437,103,2,9);
    }
   }
  });
  for(let s of pair)move('Hoist jaw '+s,[s*166,0,512],Y,5,27,()=>{
    beam([s*166,0,512],[s*244,0,372],142,72,1,10);
    box(s*204,0,348,145,155,65,7,9);
    shaft(s*176,-97,499,69,44,3,16,32)
  });
  box(0,0,215,2086,669,42,2,5);
  for(let i=-6;i<=6;i++)shaft(i*150,0,249,32,644,3,10);
  fence([-964,-882,199],[969,-882,199]);
  box(1032,-833,476,373,321,387,5,21);box(1032,-833,515,380,330,179,35,22);
  box(1032,-833,681,402,371,51,7,9);
 }
 function tower(){
  
  turn([0,65,202],Z,[[0,0],[0,347],[300,328,2],[482,383,6],[878,263,6],[944,272,1],[1170,206,5],[1231,155,2],[1231,0,1]],2,32);
  for(let z of [367,582,731,933,1167,1305]){
   let r=z>1100?269:z>880?334:388;
   drum(0,65,z,r,28,1,28,r*.68);
   drum(0,65,z+23,r-3,12,11,28,r*.68)
  }
  around(12,t=>place([0,65,0],Z,t,()=>{
   beam([344,0,678],[249,0,1137],22,39,1);
   beam([360,0,694],[266,0,1126],13,12,14);
   box(339,0,428,66,74,295,2,9)
  }));
  for(let d of pair){
   const x=489*d;
   pipe([[d*321,25,503],[x,25,503],[x,25,1523],[d*89,25,1523],[d*89,25,1326]],53,3);
   for(let j=0;j<7;j++)drum(x,25,647+124*j,67,33,j%2?6:1,14)
  }
  box(0,47,1146,1080,891,41,2,11);
  fence([-315,-377,1170],[474,-377,1170]);
  drum(0,65,1461,197,121,1);drum(0,65,1556,171,113,6,24);
  move('Throat distributor',[0,65,1630],Z,14,0,()=>{
   drum(0,65,1620,188,37,2,24,138);drum(0,65,1632,151,7,14);fan([0,65,1648],Z,135,19,1,7);
   around(4,t=>place([0,65,0],Z,t,()=>box(174,0,1665,29,84,65,7,6)))
  });
  move('Skip bucket',[355,-452,268],[0,0,760],4,9,()=>{
   box(355,-452,268,257,175,145,7,20);box(355,-452,332,275,193,37,1,6);
   plate([355,-543,269],X,Z,202,62,32)
  });
  for(let s of pair)box(355+151*s,-424,684,27,27,1224,3);
  move('Winding sheave',[355,-446,1303],Y,4,23,()=>{
   shaft(355,-412,1303,61,128,1);shaft(355,-484,1303,42,24,7);shaft(355,-503,1303,19,21,3,8);
   around(5,t=>shaft(355+29*cos(t),-498,1303+29*sin(t),6,6,2,6))
  });
  move('Tensioned hoist lines',[355,-446,1303],Z,4,24,()=>{
   for(let x of [294,416])rod([x,-446,1303],[x,-446,342],5,11,6)
  });
  beam([212,-400,1296],[493,-400,1296],52,56,2);
  pipe([[241,-82,333],[588,-82,333],[588,0,180],[772,0,180]],35,10)
 }
 function caster(){
  
  drum(0,0,226,502,127,1,40);drum(0,0,289,524,42,6,40,479);
  move('Chill mould carousel',[0,0,315],Z,9/12,13,()=>{
   drum(0,0,333,486,53,3,36,154);
   around(12,t=>place(O,Z,t,()=>{
    box(339,0,379,247,131,45,1,9);box(339,0,402,208,96,17,10,6);
    box(339,0,412,193,74,8,0);
    box(456,0,353,49,86,63,2,7)
   }));
   drum(0,0,368,159,103,2,24);drum(0,0,427,128,48,5);
   pins([0,0,456],Z,92,12,9,1)
  });
  for(let s of pair)box(-452,s*128,360,73,61,344,2,8);
  box(-453,0,519,278,248,94,6,12);box(-449,0,565,242,197,13,1);
  box(-418,0,575,209,139,16,14);
  pipe([[-761,0,180],[-591,0,180],[-591,0,522],[-433,0,522]],37,10);
  move('Pour gate',[-339,0,516],Y,9,14,()=>{
   box(-287,0,515,144,122,16,1,5);box(-293,0,525,131,74,5,14);
   for(let s of pair)box(-284,s*58,525,141,12,28,3)
  });

  for(let i=-1;i<=1;i++)shaft(589+58*i,0,301+i*14,28,293,4,12);
  fence([-386,-502,177],[379,-502,177],7,103)
 }
 function still(){
  
  for(let i=0;i<3;i++){
   let x=(i-1)*572,y=i===1?104:-88,H=[933,1190,742][i],r=[213,234,201][i];
   shell(x,y,186,r,H,[8,5,10][i],3);
   for(let a=1;a<6;a++)drum(x,y,186+H*a/7,r+8,16,2,26);
   for(let s of pair){
    const u=x+s*(r*.67);
    pipe([[x,y-161,302],[u,y-202,302],[u,y-202,H+133],[x,y-87,H+133]],18,10);
    for(let j=0;j<6;j++)drum(u,y-202,404+j*(H-365)/6,24,16,11,10)
   }
   const t=H+185;
   const sy=y-r-29;
   for(let s of pair)drum(x+s*42,sy,548,7,393,4,8);
   for(let z of [355,738])box(x,sy+24,z,116,68,27,1,5);
   box(x,sy+19,547,79,13,373,0);
   for(let q=0;q<10;q++)box(x+18,sy+8,389+34*q,q%2?22:37,10,5,5);
   move('Float '+(i+1),[x,sy,547],[0,0,153],[11,16,7][i],15,()=>{
    require('./fluid-work.cjs').float(x,sy)
   });
   drum(x,y,t,115,56,1,22,68);
   move('Reflux cap '+(i+1),[x,y,t+21],Z,[30,24,-37][i],0,()=>fan([x,y,t+21],Z,73,17,9,5+i));
   const z=396+117*i;
   drum(x,y,z,264,36,2,26,185);drum(x,y,z+23,258,12,7,26,187);

  }
  for(let i of [0,1]){
   let x=-570+i*1140;
   const z=i?982:1194;
   pipe([[x,-33,z-160],[x,-33,z],[0,14,z],[0,14,z-166]],31,3)
  }
  pipe([[-906,-57,137],[-892,-474,137],[728,-474,137],[728,-107,137]],30,8);
  for(let i=-3;i<4;i++)cyl([i*207,-474,137],39,16,11,X,14)
 }
 function mixer(){require('./mixer32.cjs').body()}
 function clean(){
  
  box(0,0,279,1038,689,92,5,14);
  for(let s of pair){
   for(let d of pair){
    box(492*d,321*s,471,86,86,469,5,16);
    box(492*d,366*s,468,32,12,357,13)
   }
   box(0,313*s,665,1120,132,127,5,19);
   box(0,318*s,601,924,61,19,13,4);
   box(0,284*s,590,953,34,36,2);
   box(0,250*s,323,837,49,17,8,4);
   for(let x of pair)box(x*411,s*191,335,81,138,28,2,5)
  }
  box(0,0,718,1134,809,89,5,22);
  for(let x of [-305,0,305]){box(x,0,766,268,635,22,8,6);plate([x,0,778],X,Y,221,574,26)}
  for(let i=0;i<3;i++)box(0,(i-1)*121,329,663,102,32,i===1?2:1,5);
  for(let s of pair){
   move('Optical carriage '+s,[s*209,0,528],[127,0,0],s>0?16:11,7,()=>{
    let x=s*209;
    box(x,0,556,109,588,78,8,12);
    drum(x,0,482,56,108,4,20);drum(x,0,424,74,57,1,18);
    drum(x,0,398,65,26,13,20);
    for(let d of pair)drum(x,d*149,484,26,121,11,12);
    box(x,-301,546,69,21,69,7,5)
   })
  }
  for(let s of pair)move('Optical slit '+s,[s*209,0,376],X,11,28,()=>{
   box(s*209,0,376,6,303,14,13)
  });
  rack(-317,-380,666,285,99);plate([295,-380,664],X,Z,221,64,38)
 }
 function press(){
  
  box(0,0,346,1239,842,203,8,26);
  box(0,0,453,1326,861,52,3,7);
  for(let s of pair){
   for(let d of pair){
    const x=d*520,y=s*341;
    drum(x,y,699,64,598,4);drum(x,y,496,88,61,1);
    drum(x,y,1069,79,86,3,8)
   }
   for(let i of [-1,0,1])box(i*261,s*424,363,187,19,103,2,8);
   box(0,s*418,1032,1252,41,99,7,9);
   if(s<0)plate([0,-443,1031],X,Z,1193,66,32);
   let x=828*s;
   shell(x,6,205,123,s>0?589:709,2,4);
   for(let i=0;i<4;i++)drum(x,6,320+i*88,135,22,9);
   pipe([[x,8,665],[x,8,1058],[490*s,8,1058],[490*s,8,984]],24,10)
  }
  box(0,0,994,1322,855,159,8,20);
  for(let i=-1;i<=1;i++)drum(i*302,0,1089,111,83,1,16,0,10);
  box(0,0,494,761,466,63,2,11);
  for(let d of pair)move('Work stop '+d,[408*d,0,496],X,8,26,()=>{
   box(426*d,0,494,63,301,29,6,4);box(401*d,0,494,21,327,35,3,4)
  });
  move('Hydraulic platen',[0,0,625],[0,0,243],8,6,()=>{
   for(let i=-1;i<=1;i++){drum(i*302,0,806,71,341,4);drum(i*302,0,682,111,74,1)}
   box(0,0,613,1164,803,119,5,14);box(0,0,537,751,449,52,7,9);
   for(let s of pair)for(let d of pair)drum(d*520,s*341,605,93,155,2,16,69);
   plate([0,-403,613],X,Z,367,81,39)
  });
  move('Pressure regulator',[829,-160,538],Y,8,10,()=>{
   ring([829,-160,538],Y,96,12,6);
   around(5,t=>rod([829,-160,538],[829+96*cos(t),-160,538+96*sin(t)],8,6,7))
  });shaft(829,-80,538,27,186,11);

 }
 function wash(){require('./washer32.cjs').body()}
 function paper(){
  
  for(let j=0;j<3;j++){
   const x=(j-1)*486,z=429+(j%2)*72,r=j===0?156:j===1?211:179;
   for(let s of pair){
    box(x,s*352,z-110,237,94,318,1,12);
    shaft(x,s*371,z,r*.72,92,7,22,52,6);
    pins([x,s*420,z],Y,r*.53,8,10)
   }
   move(['Wet felt cylinder','Steam drum','Paper take-up'][j],[x,0,z],Y,[20,14.78673,17.43017][j],0,()=>{
    spindle(x,0,z,r,829,[3,5,12][j]);
    for(let s of pair)shaft(x,s*209,z,r*.87,21,10,18);
    shaft(x,-442,z,51,44,2,10,22);box(x,-468,z+28,17,8,31,7)
   })
  }
  // A tensioned web goes over the hot drum and under the take-up rollers.
  for(let s of pair){
   if(s<0)box(s*684,0,371,74,776,27,8,6);
   if(s<0)shaft(s*708,0,406,41,714,3);
   pipe([[s*645,-411,206],[s*645,-530,206],[s*40,-530,206],[s*40,-419,206]],18,10)
  }
  rack(0,-438,308,222,134);
  motor(-718,447,361,99,248,8)
 }
 function wind(){
  const tall=k==='HighMast',r=tall?480:235,z0=tall?1286:749,z1=h-96;
  const mid=(z0+z1)*.5;
  turn(O,Z,[[55,0],[55,W*.44],[173,W*.42],[300,W*.25,8],[z0-162,56,5],[z0+22,80,2],[z0+22,0]],1,20);
  for(let i=1;i<5;i++){let z=(z0-228)*i/5+211;drum(0,0,z,64+(1-i/5)*(W*.25-52),22,10,16)}
  around(tall?4:3,t=>place(O,Z,t,()=>{
    beam([W*.69,0,68],[57,0,z0-200],tall?56:35,tall?76:45,2,6);
    beam([W*.67,0,70],[W*.51,0,277],tall?71:42,56,9,6);
    if(tall)beam([W*.68,0,89],[111,0,378],29,37,7)
  }),PI/4);
  drum(0,0,z0-97,tall?265:148,59,1);drum(0,0,z0-71,tall?259:138,18,7);
  drum(0,0,mid,26,z1-z0+45,4);
  if(tall){

   ring([0,0,z0-15],Z,253,6,7,36);around(10,t=>cyl(xy(t,253,z0-47),5,69,7,Z,6));
  }
  function blade(start,end,sign,q){
   const R=r*q,twist=(tall?1.38:1.75)*sign;
   move(sign>0?'Helical sail':'Return rotor',[0,0,(start+end)/2],Z,sign*(tall?11:21),0,()=>{
    for(let z of [start,end]){drum(0,0,z,82,47,2,16);drum(0,0,z+16,93,22,6);hardware.collar([0,0,z+29],Z,79,13,9);around(6,t=>place([0,0,z],Z,t,()=>box(84,0,0,37,25,57,2,4)))}
    around(3,(a,i)=>{
     let count=30;
     function section(f){
      let t=a+twist*f,shape=R*(tall?.78+.27*Math.sin(PI*f):.94),p=xy(t,shape,start+(end-start)*f);
      return [[-.32,-.02],[-.27,.065],[-.08,.094],[.35,.01],[.35,-.018],[-.15,-.06]].map(([u,v])=>add(add(p,xy(t+PI/2,u*R)),xy(t,v*R)))
     }
     for(let f of [0,1]){
      const p=section(f);
      face(p,2,[0,0,f===0?-1:1]);beam([0,0,p[0][2]],p[1],29,37,2,4);for(let v of [p[1],p[2],p[4]])cyl(v,17,47,3,Z,10);rod([0,0,p[0][2]],p[2],tall?18:12,1);
      rod([0,0,p[0][2]],p[4],tall?13:8,3)
     }
     for(let j=0;j<count;j++){
      const a=section(j/count),b=section((j+1)/count);
      for(let m=0;m<6;m++){
       const l=(m+1)%6,color=j<2||j>=count-2?6:j===2||j===count-3?1:j%7===1?3:m===3?27:m===0?8:i===0?5:9;
       face([a[m],a[l],b[l]],color);face([a[m],b[l],b[m]],color)
      }
     }
    })
   })
  }
  if(tall){blade(z0+65,mid-44,1,1);blade(mid+45,z1,-1,.87)}
  else blade(z0,z1,1,1);
  drum(0,0,z1+51,44,39,1);drum(0,0,z1+76,21,29,14)
 }
 const plans={Breaker:crusher,Hearth:hearth,Rollstand:mill,Toolbench:tool,Fittingtable:fitting,Shaker:shaker,Alloypot:alloy,Kiln:kiln,Gantry:gantry,Melttower:tower,Castingwheel:caster,Still:still,Mixer:mixer,Cleanbench:clean,Wetassembly:press,Washdeck:wash,Cylindermill:paper,RidgeRotor:wind,HighMast:wind};
 const base=extract(()=>{
  const foot=({
   ...Object.fromEntries('Breaker Hearth Rollstand Toolbench Fittingtable Shaker Alloypot Gantry Castingwheel'.split(' ').map(id=>[id,'metal6'])),
   ...Object.fromEntries('Kiln Melttower Still Mixer Washdeck Cylindermill Settler Preheater Fractionator Reactor'.split(' ').map(id=>[id,'process6'])),
   ...Object.fromEntries('Cleanbench Wetassembly RidgeRotor HighMast Filler OilMill Accelerator Transmuter Imprinter'.split(' ').map(id=>[id,'field6'])),
   MineHead:'mine-foot',Ropeway:'rope-foot',Boiler:'steam-foot',SteamTurbine:'steam-foot'})[k];
  if(foot){
   require('./'+foot+'.cjs')(b,lift);
   if(k==='MineHead'){hardware.bank(b,-1,si,fi);hardware.bank(b,1,so,fo)}
  }else throw Error('Unassigned foundation '+k);
  hardware.controls(b,index,move,lift);
  offset=lift;
  place([0,0,lift],Z,0,()=>{
   if(index<19){plans[k]();require("./process.cjs")({b,index,move,rigs});require("./beats.cjs")({b,move,rigs});}
   require("./work.cjs").attach({b,move,rigs})
  });
  for(const emit of detail)emit(k);
 });
 for(const model of [base,...pieces])for(const uv of model.uv){
  const k=Math.floor(uv[0]*8)+Math.floor(uv[1]*8)*8;
  const code=({8:2,9:6,10:3,11:4})[k];
  if(code!==undefined){uv[0]+=((code%8)-(k%8))/8;uv[1]+=((code>>3)-(k>>3))/8}
 }
 const access=require('./access.cjs').layout(b);
 // Access rectangles are retained only as design probes. The cooked body collides with its surface.
 return {base,pieces,rigs,hull:access?[...access.blockers,...access.platforms]:[]}
}
module.exports=station
