'use strict';
// Fixed service hardware. Individual assemblies are dimensioned in the local
// tooling coordinates of the mill, with the deck offset applied once below.
const {X,Y,Z,O,PI,T,add,sub,mul,unit,len,mix,xy,cos,sin,place,box,beam,cyl,rod,pipe,turn,plate,around,ring,sweep}=require('./mesh.cjs');
const sides=[-1,1],F=[0,-1,0],left=[-1,0,0];
const axis=(p,n,x)=>add(p,mul(n,x));
const part=(p,n,r,t,c=3,N=12)=>cyl(p,r,t,c,n,N);
// The shoulders on these turned parts are single shells. The recess stops
// short of the shank, so the tool slot reads from the gallery below.
function screw(p,n,r=4,cap=4){
 part(axis(p,n,.02*r),n,1.32*r,.48*r,1,10);
 turn(p,n,[[.12*r,0],[.12*r,r],[.81*r,r,cap],[.91*r,.85*r,3],[.91*r,.46*r,cap],[.62*r,.46*r,0],[.62*r,0,1]],cap,6,false)
}
function gland(p,n,r,key){
 part(axis(p,n,.38*r),n,1.98*r,1.2*r,2,12);
 part(axis(p,n,1.56*r),n,1.75*r,1.42*r,3,6);
 part(axis(p,n,2.86*r),n,1.43*r,1.27*r,1,10);
 part(axis(p,n,3.48*r),n,1.29*r,.51*r,key,10)
}
// Radiused harness with independent colour ferrules on both sides and
// indexed hold-downs. The embedded ends start behind the termination face.
function line(points,r=3,c=0,key=7,clamps=[]){
 const end=points.length-1;
 const f=unit(sub(points[1],points[0])),t=unit(sub(points[end-1],points[end]));
 pipe([axis(points[0],f,-.6*r),...points.slice(1,end),axis(points[end],t,-.6*r)],r,c,4,8);
 gland(points[0],f,r,key);gland(points[end],t,r,key);
 for(const [i,fraction] of clamps){
  const p=points[i],q=points[i+1],a=unit(sub(q,p)),b=mix(p,q,fraction);
  part(b,a,r*1.4,r*1.7,2,10);
  part(axis(b,a,.49*r),a,r*1.46,.44*r,key,10)
 }
}
// Compact handwheel with a scalloped grip and a slotted witness collar.
// Base sits on the front of a manifold or an instrument boss.
function wheel(x,y,z,r,c=15){
 const p=[x,y,z],at=t=>axis(p,F,r*t);
 part(at(.06),F,r*.73,r*.34,2,14);
 part(at(.37),F,r*.48,r*.34,4,6);
 part(at(.69),F,r*.22,r*.58,3);
 part(at(.95),F,r*.39,r*.31,1,10);
 ring(at(1),F,r,r*.139,c,20,7);
 around(4,a=>rod(at(1),add(at(1),[r*cos(a),0,r*sin(a)]),r*.104,c,6),.58);
 screw(at(1.1),F,r*.18)
}
function latches(x,y,z,len){
 // Central draw link pivots on a transverse pin. The two blocks straddle
 // the sheet joint instead of sitting on top of one another.
 for(const d of sides){
  box(x+d*len*.5,y,z+1,18,22,6,1,1);
  box(x+d*len*.5,y,z+5,11,19,6,3,1);
  part([x+d*len*.5,y,z+7],Y,3.7,25,4,8)
 }
 for(const d of sides)box(x,y+7*d,z+9,len+4,3.5,5,2,.7);
 box(x+2,y,z+12,len*.64,16,4,6,.9)
}
function crusher(){
 // Grease feeds sit entirely outboard of the spinning jaw end covers.
 // Split manifold feeds the two stationary bearing cheeks independently.
 for(const s of sides){
  const x=161*s;
  box(x,-305,460,64,25,41,2,5);
  box(x,-319,461,53,8,32,1,2);
  box(x,-324,461,28,5,17,6,2);
  for(const d of sides){
   screw([x+21*d,-323,461],F,3.7);
   const u=x+d*91;
   line([[x+d*32,-311,461],[u,-322,461],[u,-322,390],[u,-307,390]],3,0,6,[[0,.48],[1,.34]]);
   // Outboard grease nipples face the gallery.
   box(u,-302,393,18,12,21,2,2);
   part([u,-304,390],F,7,11,3,6);
   screw([x+123*d,-291,500.5],Z,5);
  }
  // Press-on seats for each bar in the inspection grille.
  for(const x0 of [133,205,277]){
   box(x0,187*s,611,26,53,14,1,3);
   box(x0,187*s,618,20,44,5,3,1);
   for(const d of sides)screw([x0,s*187+d*14,620],Z,3.5,2)
  }
  for(const u of [-463,-131])latches(u,s*105,747,30);
  // Parallel catches on the access lid and a pivot over the elevator.
  for(let i=-2;i<=2;i++)screw([-294+58*i,202*s,747.5],Z,4,2);
  part([-111,s*172,701],X,18,25,1,12);
  part([-96,s*172,701],X,11,14,3,8);
 }
 // Optical feed monitor faces across the throat above the entering stone.
 line([[-89,-172,701],[-69,-172,701],[-69,-216,701],[-69,-216,536]],4,0,7,[[2,.32],[2,.72]]);
 box(-69,-216,557,35,30,39,2,3);
 for(const z of [577,638])box(-93,-216,z,56,15,14,2,3);
 // Isolation trim on top of the discharge filter housing.
 for(const v of [-1,1]){
  const y=193*v;
  for(let j=0;j<5;j++)screw([398+j*52,y,538],Z,4.5,3);
 }
 wheel(533,-265,462,19);
 line([[570,-270,479],[570,-318,479],[608,-318,479],[608,-318,377],[608,-280,377]],4,1,20,[[2,.33],[2,.71]])
}
function hearth(){
 // Instruments mount to the fixed upper tap casing. Nothing is slaved to
 // the air register or crosses the hot path between spout and casting bed.
 for(const d of sides){
  const x=156+d*43;
  box(x,-301,489,20,42,12,2,2);
  screw([x,-313,495],Z,4);screw([x,-294,495],Z,4);
  for(const h of [425,467])screw([x,-323,h],F,4.4,3);
  part([x,-269,492],Z,10,17,2,8);
  line([[x,-269,498],[x,-269,536],[x,-183,536],[x,-183,493]],3,0,d<0?15:7,[[1,.45]]);
  box(x,-204,463,24,62,36,2,4);
  part([x,-184,482],Z,9,22,3,6);
  // Two pressure pickups on the flue jackets. A braided lead is secured
  // alongside the vertical stainless line rather than across the damper.
  const u=165*d;
  box(-190,d*214,594,58,32,45,2,4);
  for(const s of sides)screw([-190+20*s,d*230,594],mul(Y,d),4);
  line([[-219,d*219,596],[-270,d*219,596],[-270,d*219,431],[-270,d*174,431],[-254,d*174,431]],3.8,1,7,[[1,.19],[1,.75]]);
  for(const z of [478,558]){
   box(-257,d*196,z,29,52,10,2,2);
   screw([-263,d*222,z],mul(Y,d),3);
  }
  for(const z of [703,765]){
   cyl([-160,u,z],56,7,3,Z,24,46);
   box(-160,d*218,z,35,9,16,2,2);
   for(const sign of sides)screw([-160+10*sign,d*222.5,z],mul(Y,d),3,4);
  }
  for(const j of [1,2,3]){
   const a=(j*30+15)*PI/180;
   screw([cos(a)*149,d*sin(a)*149,501.5],Z,4)
  }
 }
 // Brass union on the tap and a second shut-off over the engine room.
 box(156,-309,453,58,14,38,1,3);wheel(156,-316,453,13);
 box(271,-5,455,36,38,40,2,4);wheel(271,-24,455,20,6);
 for(const x of [88,208]){
  box(x,-344,245,47,16,21,2,2);
  for(const d of sides)screw([x+15*d,-352,245],F,4)
 }
}
function rolling(){
 // Return line and pilot line from shear block to rear tool rail. Keep the
 // forming window open so visibility follows the entire blank.
 for(const s of sides){
  const y=113*s;
  box(366,y,482,51,63,12,2,2);
  box(366,y,491,38,47,11,1,2);
  for(const i of sides)screw([366+17*i,y+25*s,488],Z,4);
  for(const x of [629,754])screw([x,84*s,398],Z,3.3,1);
  for(const d of sides)screw([366+20*d,159*s,444],mul(Y,s),4.6);
 }
 for(const d of sides){
  const y=124+d*11;
  line([[366,y,496],[366,y,532+d*7],[449,y,532+d*7],[449,y,489],[487,y,489]],3.8,d<0?1:3,6,[[1,.37],[1,.72]]);
  part([480,y,489],X,8,13,2,6);
  screw([514+13*d,102,511.5],Z,3.5);
  // There is a separate pressure takeoff for each side of the roll frame.
  const x=213*d,b=x-d*77;
  box(b,-310,445,30,27,72,2,3);
  box(b,-326,445,24,9,50,6,2);
  for(const h of [439,460])screw([b,-330.5,h],F,3);
  for(const h of [241,381]){
   const sideX=x+d*50,u=x+d*79;
   line([[sideX,-328,h+23],[sideX,-351,h+23],[u,-351,h+23],[u,-351,h+64],[u,-309,h+64]],3,1,15,[[2,.52]]);
   part([u,-311,h+64],F,9,16,2,8);
  }
  part([x,-174,686],Z,49,8,3,20);
  for(const j of [-1,1])screw([x+27*j,-185,700],Z,4,4);
 }
 // Shear throat lock strip and the captive carrier clamp.
 for(const x of [344,388])for(const y of [-57,0,57])screw([x,y,480],Z,4.25,2);
 for(const d of sides)screw([689,52*d,398.5],Z,3.5,2)
}

function furnace(){
 // Tapping temperature sensors on the outside of the two launder plates.
 // Cable is clad across the hot zone, then turns down towards the plinth.
 for(const d of sides){
  const x=d*252;
  place([x,-306,446],Y,-d*Math.atan2(38,202),()=>{
   box(-d*28,-57,9,24,16,19,2,3);
   part([-d*28,-65,9],F,8,12,4,6);
   for(const n of [-48,-8])screw([d*n,-47,18],F,3.5);
  });
  // Rigid pipe and a separate return signal share the ceramic saddles.
  const px=x-27.5*d,pz=449.6;
  line([[px,-377,pz],[px,-411,pz],[px,-411,328],[d*302,-411,328],[d*302,-411,273]],4,3,7,[[1,.22],[1,.75],[2,.63]]);
  const post=184*d;
  box(post,-389,260,65,32,61,1,5);
  box(post,-406,260,53,9,43,2,2);
  plate([post,-411.3,260],X,Z,44,32,38);
  line([[px-d*9,-411,384],[post,-411,384],[post,-411,335],[post,-393,335],[post,-393,290]],3,0,15,[[1,.5]]);
  box(px,-411,384,18,14,15,2,2);
  // Turned safety vent and flange studs on the fume stack.
  for(const side of sides)for(const h of [317,416]){
   box(x+side*157,444,h,27,31,69,2,4);
   screw([x+side*157,459.5,h+22],Y,4);
  }
  around(8,a=>screw([x+81*cos(a),367+81*sin(a),857],Z,4.7,2),.16);
  // Oil reservoirs serving the outboard tilt journals.
  const u=443*d;
  box(u,-319,598,45,14,39,2,4);
  part([u,-331,598],F,15,16,1,12);
  screw([u,-339,598],F,8);
  line([[u,-319,579],[u,-319,519],[u,-244,431],[u,-181,405]],4,1,6,[[1,.48]]);
  box(u,-187,398,25,27,29,2,3);
  for(const i of [-1,1])screw([u+i*12,-326,610],F,3);
 }
 for(const s of sides){
  latches(415,-306+s*54,385,27);
  for(const x of [452,513])screw([x,-306+69*s,385],Z,4);
 }
}
function kiln(){
 // Shielded pyrometer and independent gate limit wires on the cooling
 // chute. The gate sits inside the guide shoes; sensors sit outboard.
 const x=1065;
 box(942,-208,568,68,54,89,1,6);
 box(938,-238,568,52,17,69,2,3);
 plate([938,-248,568],X,Z,44,53,38);
 for(const s of sides){
  const u=x+54*s;
  part([u,-299,566],F,8,14,2,10);
  part([u,-309,566],F,6,7,3,6);
  box(u,-294,675,23,23,28,2,2);
  screw([u,-305.5,675],F,5);
  box(u,-244,651,27,24,39,2,4);
  const sensor=u+7*s,y=-240+5*s,x0=942+10*s;
  line([[sensor,y,670],[sensor,y,719+13*s],[x0,y,719+13*s],[x0,y,602.5]],3,1,7,[[1,.43]]);
  screw([x+34*s,-212,636],Z,4,3);
  for(const h of [522,600])screw([u,-301.5,h],F,4);
  // The wire runs alongside the slope on the fixed outside cheek.
  const g=x+s*78;
  box(g,-289,523,37,34,33,2,4);
  line([[g,-302,506],[g,-302,474],[g,-463,358],[g,-463,310],[x+65*s,-463,310]],3.5,0,7,[[1,.27],[1,.74]]);
  for(const f of [.27,.74])box(g-10*s,-302-f*161,470-f*116,24,14,17,3,2);
  for(const j of [465,550])screw([x+61*s,-j,451],Z,4);
 }
 // Plaited monitor lead along the discharge casting and conduit strain reliefs.
 line([[908,-215,580],[884,-215,580],[884,-340,580],[787,-340,580],[787,-340,549]],4.3,0,7,[[1,.37],[2,.43]]);
 box(787,-328,529,49,45,46,2,5);
 wheel(787,-350,529,18);
 for(const s of sides){
  // Expansion sleeves seated on the main exhaust line.
  for(const i of [-1,1])part([s*256+i*12,12,889],X,58,8,2,24);
  part([s*256,12,889],X,55,19,3,24);
  const u=-691+s*104;
  for(const j of [746,863])box(u,178,j,38,29,26,2,2);
  line([[u,164,746],[u,117,746],[u,117,863],[u,164,863]],5,1,6,[[1,.33],[1,.70]]);
  box(u-24,188,802,23,22,198,2,2);
  for(const z of [721,836,889])screw([u-24,177,z],F,6,4);
  screw([416*s,-310,568],F,10);
 }
}
function tower(){
 box(355,-427,1386,299,39,23,6,4);
 // Routed power bus up the outboard face of the skip guide. Limit switches
 // are fixed outside the running shoes and face the service platform.
 for(const s of sides){
  const x=355+s*151,u=x+35*s;
  for(const z of [322,1079]){
   box(u,-421,z,49,57,56,2,5);
   box(u,-453,z,40,12,44,1,3);
   box(u,-462,z,24,7,20,6,2);
   for(const d of sides)screw([u,-459,z+d*16],F,3.5);
   part([u,-468,z],F,4,7,13,10)
  }
  line([[u,-421,350],[u,-421,1051]],5.4,1,6,[[0,.157],[0,.41],[0,.663],[0,.916]]);
  for(const t of [.157,.41,.663,.916]){
   const h=350+701*t;
   box(x+16*s,-424,h,46,31,21,2,3);
   screw([x,-439.5,h],F,5)
  }
  line([[u,-421,1107],[u,-421,1190],[u,-425,1257],[x+s*13.5,-425,1257]],5,3,7,[[0,.66]]);
  for(const z of [247,608,961,1156]){
   box(x+s*5,-426,z,30,35,21,2,2);
   screw([x+s*6,-443.5,z],F,5.2)
  }
  // Sheave kiosk, door screws and grease tee.
  const c=355+s*122;
  box(c,-443,1325,59,18,88,1,3);
  for(let i=-2;i<=2;i++)box(c,-454,1325+i*13,44,7,5,3);
  for(const d of sides)screw([c,-452,1325+36*d],F,3.6);
  line([[c,-432,1394],[c,-432,1442],[355+s*47,-432,1442],[355+s*47,-432,1394]],4,1,7,[[1,.53]]);
  
  // Overflow jackets are coupled to the cross pipe below the upper deck.
  const sx=s*489;
  box(sx,-27,1216,63,33,84,2,6);
  plate([sx,-44.3,1216],X,Z,50,65,37);
  line([[sx,-44,1249],[sx,-91,1249],[sx,-91,1377],[sx,-38,1377]],4,0,15,[[1,.34],[1,.71]]);
  for(const i of [-1,1])for(const j of [-1,1])screw([sx+i*23,-43.5,1216+j*33],F,4)
 }
}
function caster(){
 // Jacket thermocouples in the two sand rails, independently retained.
 for(const d of sides){
  const y=146*d;
  for(const x of [-598,-541,-402,-354])screw([x,y,608.5],Z,5,2);
  box(-558,y,615,63,38,16,2,3);
  box(-558,y,628,48,32,12,1,2);
  for(const i of sides)screw([-558+16*i,y,634],Z,4);
  line([[-512,y,608],[-512,y,660],[-402,y,660],[-402,y,608]],4.6,0,7,[[1,.19],[1,.8]]);
  // Two rigid brackets bridge each pair of high-temperature lines.
  for(const x of [-488,-430]){
   box(x,y,631,17,17,51,2,3);
   box(x,y,658,13,21,14,1,2);
   screw([x,y+d*10.5,658],mul(Y,d),3.3)
  }
  for(const x of [529,636,727])screw([x,82*d,429.5],Z,4);
  box(675,82*d,431,28,32,13,2,3);
  part([675,101*d,431],Y,9,14,4,8);
  line([[675,d*107,431],[675,d*142,431],[737,d*142,431],[737,d*142,361],[737,d*103,361]],3.5,1,6,[[1,.47],[2,.3]]);
  box(737,d*96,361,23,21,24,1,2)
 }
 // Isolate the hot manifold at the lower left of the pour stand.
 box(-586,-220,360,61,24,69,2,5);wheel(-586,-232,361,21);
 line([[-586,-220,393],[-586,-220,478],[-586,-193,478],[-551,-193,478]],4,0,7,[[0,.5]]);
 for(let j=-2;j<=2;j++){
  const a=-PI/2+j*PI/12;
  place(O,Z,a,()=>{
   box(522,0,250,29,44,52,1,4);
   box(539,0,250,11,30,38,6,2);
   for(const s of sides)screw([544.5,0,250+s*10],X,4)
  })
 }
}

function refinery(){
 // Trace impulse lines to the tanks, above the float stroke and to the
 // opposite side of the outlet handle. Three distinct keyed connections.
 for(let i=0;i<3;i++){
  const x=(i-1)*572,y=i===1?104:-88,H=[933,1190,742][i],r=[213,234,201][i];
  const c=[7,20,23][i],d=i===1?1:-1,s=x+102*d,gy=i===1?-221:-383;
  // Upper and lower impulse tees flank the graduated tube. Keep the
  // front of every gauge free so the moving indicator is fully visible.
  const u=x+72*d,face=y-Math.sqrt(r*r-102*102);
  box(u,gy+36,721,50,64,55,2,5);
  box(u,gy+1,721,41,13,42,1,3);
  part([u,gy-9,721],F,14,12,3,12);
  part([u,gy-16,721],F,9,6,c,6);
  line([[u,gy+32,748],[u,gy+32,808],[s,gy+32,808],[s,face-20,808]],3.4,3,c,[[1,.45],[2,.52]]);
  for(const z of [451,808])part([s,face-4,z],Y,14,32,2,12);
  line([[u,gy+33,694],[u,gy+33,596],[s,gy+33,596],[s,gy+33,451],[s,face-20,451]],4.4,0,c,[[0,.61],[2,.27],[2,.7]]);
  for(const j of [496,549]){
   box(s,(gy+28+face+12)*.5,j,16,face-gy-16,19,2,3);
   screw([s,gy+28,j],F,4);
  }
  for(const sign of sides){
   screw([u+15*sign,gy-5.5,736],F,3);
   screw([u+15*sign,gy-5.5,706],F,3);
  }
  // Captive studs in the annular manifold and manway neck, clear of the fan.
  around(10,a=>screw([x+93*cos(a),y+93*sin(a),H+213],Z,5.3),.15);
  box(x,y-220,H-111,119,29,22,2,2);
  for(const t of [-44,0,44])screw([x+t,y-234.5,H-111],F,4);
 }
}
function washer(){
 // A matched pair of solenoid blocks operate the two pressure headers.
 // Individual insulated runs are strapped to the fixed supply risers.
 for(const x of [-159,139]){
  const h=729-.128*x,d=Math.sign(x),col=d<0?7:20;
  // The rinse header rises over its wheel. Seat the coil block on the
  // upper elbow and return the flex to the original service rail.
  const seat=h+(d>0?44:0);
  box(x,151,seat+18,51,61,34,2,3);
  box(x,151,seat+37,46,53,9,1,2);
  box(x,150,seat+42,25,41,6,col,1);
  for(const a of sides)for(const b of sides)screw([x+17*a,151+18*b,seat+41],Z,3.1);
  box(x+d*86,365,732,71,47,73,1,6);
  box(x+d*86,338,734,58,9,63,2,3);
  plate([x+d*86,332,736],X,Z,42,43,38);
  line([[x+d*25,150,seat+10],[x+d*86,150,seat+10],...(d>0?[[x+d*86,150,h+10]]:[]),[x+d*86,333,h+10]],3.6,0,col,[[d>0?2:1,.3],[d>0?2:1,.73]]);
  const u=x+d*86;
  box(u,276,(703+h+10)/2,22,29,h-688,2,3);
  box(x+d*56,276,705,88,23,24,1,4);
  box(x+d*30,276,681,23,28,59,2,3);
  // Pressure test port and hex bungs at the ends of both manifolds.
  part([x,-126,h],Y,14,9,3,6);screw([x,-130.5,h],F,6.2);
  part([x,62,h+21],Z,9,17,2,12);part([x,62,h+31],Z,7,8,col,6);
  for(const a of sides)for(const v of [-69,76]){
   part([x,v+a*4,h],Y,20,3,3,14)
  }
 }
 // Cleanout hatches lift from two locking dogs on each long side.
 for(const d of sides){
  const x=672*d,z=696-.128*x;
  for(const s of sides){
   for(const t of sides)latches(x+84*t,s*207,z+71,24);
   for(let i=-2;i<=2;i++)screw([x+117*s,i*60,z+82.5],Z,4,4);
  }
  // Eccentric gearbox oil temperature lead. It stays below the throw.
  const u=308*d;
  part([u,-267,424],F,19,14,2,12);
  part([u,-276,424],F,11,10,3,6);
  line([[u,-280,424],[u,-306,424],[u+d*79,-306,424],[u+d*79,-306,398],[u+d*79,-262,398]],3.6,0,6,[[1,.55]]);
 }
 for(const d of sides)for(const s of sides)screw([94*d,-666+40*s,874],Z,4);
 latches(0,-666,874,42)
}
function mixer(){
 // Paired membrane pumps. Capillary feeds follow the fixed outer crossover,
 // remaining clear of the mast, the travelling nozzle and the fill ports.
 const x=404;
 for(const d of sides){
  const y=d*249;
  box(550,y,388,58,54,59,2,5);
  box(581,y,388,12,46,50,1,2);
  part([588,y,388],X,13,7,4,6);
  part([594,y,388],X,7,8,7,6);
  for(const s of sides)for(const v of sides)screw([587,y+15*s,388+17*v],X,3);
  line([[550,y,418],[550,y,543],[461,y,543],[461,y,512]],4,0,20,[[0,.22],[1,.57]]);
  part([461,y,506],Z,9,21,2,10);
  box(505,y,520,13,14,51,2,2);
  line([[495,y,361],[604,y,361],[604,y,265],[604,y-d*224,265],[576,y-d*224,265]],4.6,1,7,[[1,.41],[2,.23],[2,.79]]);
  box(553,d*25,270,46,36,44,2,3);
  for(const s of sides)screw([576,d*25,270+s*14],X,4);
  // Pressure gauge ring retained by four socket screws.
  around(4,a=>screw([x+39*cos(a),y-102,320+39*sin(a)],F,3.5),.1)
 }
 // Vessel dome has three bayonet covers, each with pull recesses and radial retainers.
 place([-158,0,0],Z,0,()=>{
  around(3,(a,i)=>place(O,Z,a-PI/6,()=>{
   for(const d of sides){
    for(const r of [188,265])screw(xy(d*.383,r,605),Z,4.25,2);
    box(289,d*41,607,18,22,11,2,2);
    screw([289,d*41,612.5],Z,3.6)
   }
   // The inner socket keys index the maintenance pin positions only.
   for(const d of sides){
    const k=xy(.54*d,135,595);
    part(k,Z,9,5,3,10);screw(add(k,[0,0,2.5]),Z,4.8,1)
   }
  }))
 });
 // Vented bypass around the valve with brazed compression fittings.
 line([[-93,-427,308],[-93,-427,375],[64,-427,375],[64,-427,307]],6,3,20,[[1,.24],[1,.77]]);
 box(-14,-427,374,43,43,54,1,4);wheel(-14,-448,374,20,7);
 for(const x of [-93,64])part([x,-427,306],Z,13,16,2);
}

// The moving hardware is specified in each tool's unposed coordinates.
// It inherits the original component's rigid transform, clock and filters.
function motion(id,label){
 if(id==='Mixer'&&label==='Dosing arm'){
  const R=Math.hypot(281,274);
  place([123,274,0],Z,0,()=>{
   // Solenoid loom above the paired fluid ducts, terminated in the sleeve.
   for(const s of sides){
    box(96,56*s,880,31,26,31,1,5);
    part([96,56*s,896],Z,10,9,3,6);
    line([[96,56*s,900],[96,56*s,918],[R-67,56*s,918],[R-67,56*s,884.5]],3.7,0,s<0?7:20,[[1,.17],[1,.51],[1,.83]]);
    for(const x of [134,212,289]){
     box(x,s*56,888,12,17,66,2,2);
     box(x,s*56,918,17,20,13,1,3);
     screw([x,s*56,924.5],Z,3.6)
    }
    box(R-67,s*56,869,31,24,31,2,3);
    for(const j of [-1,1])screw([-128+21*j,73*s,895.5],Z,4.2);
    for(const j of [78,195,308])screw([j,s*60,876.5],Z,3.6);
   }
   around(6,a=>screw(xy(a,29,920),Z,4,1))
  });
 }
 if(id==='Alloypot'&&label.endsWith(' ladle')){
  const s=label==='Primary ladle'?-1:1;
  place([s*252,-274,600],Z,0,()=>{
   // Clamps bridge the refractory cheeks; short copper braids tie the
   // electrodes to the insulated charging crown without spanning the pivot.
   for(const d of sides){
    for(const y of [11,43,77])screw([d*36,y,37],Z,3.7,2);
    line([[d*64,157,81.5],[d*64,157,107],[d*98,157,107],[d*98,157,66.5]],4.1,1,15,[[1,.48]]);
    box(d*64,157,71,21,23,21,2,3);
    part([d*98,157,60],Z,12,13,2,12);
    box(86*d,316,47,34,23,28,2,4);
    screw([86*d,316,61],Z,6)
   }
   // Index marks in the lid and a shut-off spindle.
   part([0,212,98],Z,31,7,1,22);part([0,212,103],Z,20,9,3,8);
   screw([0,212,107],Z,10,2);
   for(let i=-2;i<=2;i++)box(i*15,140,74,5,14,6,i?2:7,1)
  });
 }
 if(id==='Washdeck'&&label.startsWith('Throw wheel')){
  const x=label.endsWith('-1')?-308:308,z=571-.128*x;
  for(const d of sides){
   for(const a of [-1.46,-.93,.93,1.46])screw([x+42*cos(a),292*d,z+42*sin(a)],mul(Y,d),4.3,4);
   part([x+8,306*d,z],Y,7,6,1,8);
   screw([x+8,309*d,z],mul(Y,d),3.8)
  }
 }
 if(id==='Rollstand'&&label==='Web clamp'){
  // Clamp wipers fit entirely inside the unbent strip width.
  for(const s of sides){
   for(const x of [464,514,564])screw([x,s*15,339.8],Z,3,1);
   for(let j=-2;j<=2;j++)screw([514+j*25,39*s,330.5],Z,2.8,4)
  }
 }
 if(id==='Castingwheel'&&label==='Chill mould carousel'){
  // Radial guide plates stay under the chute and below the mould lips.
  around(12,a=>place(O,Z,a,()=>{
   box(181,0,361,37,64,10,2,2);
   for(const j of sides)screw([182,j*18,366],Z,4.2)
  }));
  part([0,0,452],Z,62,7,3,24);part([0,0,459],Z,38,11,2,10);
  screw([0,0,464.5],Z,13,4)
 }
 if(id==='Melttower'&&label==='Skip bucket'){
  for(const s of sides){
   for(const z of [229,299])screw([355+108*s,-539.5,z],F,6,4);
   box(355+s*112,-546,332,38,19,26,3,4);
   screw([355+s*112,-555.5,332],F,6,1)
  }
 }
 if(id==='Breaker'&&label.startsWith('Crusher jaw ')){
  const x=label==='Crusher jaw A'?-161:161;
  part([x,-320,335],Y,25,25,1,16);
  screw([x,-332.5,335],F,14,3);
  for(let j=0;j<5;j++){
   const t=T*j/5;
   screw([x+45*sin(t),-331.5,335+45*cos(t)],F,3.6)
  }
 }
 if(id==='Hearth'&&label==='Combustion impeller'){
  for(let i=0;i<8;i++){
   const t=i*T/8;
   screw([79*cos(t)-4*sin(t),79*sin(t)+4*cos(t),519],Z,3.5)
  }
 }
 if(id==='Kiln'&&label==='Inclined rotary kiln'){
  // Clipped shrink bands beside the rotary gear, clear of the bearing saddles.
  place([54,-37,535],Y,Math.atan(.081),()=>{
   for(const d of sides)around(12,a=>place(O,X,a+.11,()=>{
    box(113*d,238,0,28,11,39,2,2);
    for(const q of sides)screw([113*d,243.5,10*q],Y,4.8)
   }))
  })
 }
}
const plans={Breaker:[175,crusher],Hearth:[156,hearth],Rollstand:[175,rolling],Alloypot:[188,furnace],
 Kiln:[220,kiln],Melttower:[221,tower],Castingwheel:[186,caster],Still:[216,refinery],Mixer:[203,mixer],Washdeck:[181,washer]};
module.exports=Object.assign(id=>{if(plans[id])place([0,0,plans[id][0]],Z,0,plans[id][1])},{motion});
