'use strict';
// Author in centimetres, seconds and radians. Each cam is sampled once for the native build
// and the viewer. Linked followers use the same driver, including during a change of speed.
const {X,Y,Z,O,PI,T,add,mul,sub,spin}=require('./mesh.cjs');
const {sin,cos,abs}=Math, clamp=x=>Math.max(0,Math.min(1,x));
function ease(t,a,b){
 const u=clamp((t-a)/(b-a));return u*u*u*(10+u*(6*u-15))
}
// Integral of a smooth acceleration / cruise / deceleration velocity profile.
function stroke(t,a,b,r=.32){
 const u=clamp((t-a)/(b-a)),f=x=>x*x*x*(1-.5*x);
 return u<r?r*f(u/r)/(1-r):u>1-r?1-r*f((1-u)/r)/(1-r):(u-r/2)/(1-r)
}
function hold(t,a,b,c,d,r=.38){return stroke(t,a,b,r)-stroke(t,c,d,r)}
function soft(t,c,w){let x=(t-c)/w;return abs(x)<1?(1-x*x)**3:0}
const ones=[1,1,1];
const timing={
 Settler:[2,3,0],Preheater:[3,4,0],Fractionator:[3,4,0],Reactor:[2,4,0],Filler:[.7,1,0],OilMill:[1,2,0],
 MineHead:[2,3,0],Boiler:[2,3,0],SteamTurbine:[1,2,0],Ropeway:[1,2,0],
 Accelerator:[6,10,0],Transmuter:[2,3,0],Imprinter:[1.2,2.6,0],
 Breaker:[1.78,1.65,0],Hearth:[1.31,1.09,0],Rollstand:[.85,.9,4.65],Toolbench:[.64,.71,4],
 Fittingtable:[.76,.93,3.98],Shaker:[1.56,1.97,0],Alloypot:[1.51,1.45,0],Kiln:[5.9,8.3,0],
 Gantry:[1.24,1.65,12],Melttower:[1.53,1.65,0],Castingwheel:[1.02,1.19,4.8],
 Still:[3.85,5.35,0],Mixer:[8.75,9.3,0],Cleanbench:[.59,.84,4.6],Wetassembly:[1.14,1.06,5.75],
 Washdeck:[8.2,14.1,0],Cylindermill:[2.18,3.87,0],RidgeRotor:[4.3,8.3,0],HighMast:[7.34,13.46,0]
};
function strip(t){
 return 207*stroke(t,.05,.45,.26)-207*stroke(t,.536,.946,.31)+.8*soft(t,.462,.019)-.7*soft(t,.962,.021)
}
function press(t){return 210*stroke(t,.168,.344)-210*stroke(t,.536,.751)+1.8*hold(t,.345,.385,.462,.534)-1.1*soft(t,.78,.042)}
function hoist(t){
 const x=-580+1160*(stroke(t,.152,.417,.245)-stroke(t,.625,.925,.32));
 const lift=217-230*hold(t,.009,.062,.115,.193)-230*hold(t,.378,.459,.557,.671);
 const grip=hold(t,.068,.102,.474,.529);
 return {x,lift,grip}
}
function transfer(k,p,t){
 // Independent timing of the shoulder and elbow. The wrist counter-rotates during the lift.
 const config={
  Fittingtable:[.48192241,.26049809,.028,.173,.259,.389,.589],
  Gantry:[.60189823,.99891001,.074,.258,.393,.539,.766],
  Castingwheel:[.05048966,-.20962086,.02,.256,.344,.431,.618]
 }[k];
 const [s,e,start,arrive,down,release,clear]=config;
 const arm=hold(t,start,arrive,release+.061,clear,.33);
 const reach=hold(t,start+.077,down,release,clear-.03,.39);
 const anticipate=soft(t,start+.042,.041);
 const settled=soft(t,clear+.023,.036);
 const a=s*arm-.038*anticipate+.012*settled;
 const b=e*reach+(k==='Castingwheel'?.111:-.146)*(arm-reach)+.054*anticipate-.014*settled;
 const tilt=.16*(reach-arm)+.071*anticipate-.032*settled;
 const curl=hold(t,down-.011,down+.045,clear-.018,clear+.083);
 const A=sub(spin(p.link,Y,a),p.link),B=sub(spin(p.fore,Y,b),p.fore),w=add(A,B);
 if(p.mode===16)return [O,a];
 if(p.mode===17)return [A,b];
 if(p.mode===18)return [w,tilt];
 const dir=p.mode===19?-1:1,j=[27*dir,0,-92];
 return [add(w,sub(spin(j,Y,tilt),j)),tilt+dir*(.44*curl-.12)]
}
function cam(k,p){
 if(p.mode===40)return require("./work.cjs").resolve(k,p);
 const name=p.label,m=p.mode,i=Number(name.at(-1)),sign=name.endsWith('-1')?-1:1;
 // A few asymmetric cuts are grouped into one repeating phrase. Indexing returns to a
 // geometrically identical slot after each beat, and to the original phase after a full turn.
 let period=({Toolbench:8,Fittingtable:23.88,Rollstand:4.65,Gantry:12,Castingwheel:57.6,
  Wetassembly:11.5,Cleanbench:9.2,Melttower:14.3,Hearth:7.65,Shaker:2.4,Still:19.2})[k]||6;
 if(m===34&&k==='Castingwheel')period=4.8;
 if(m===0||m===29||m===30||m===32||m===33){
  period=60/abs(p.rate);
  if(k==='Rollstand')period=4.65;
  if(k==='Breaker')period=5.2;
  if(k==='Hearth')period=7.65;
  if(k==='Toolbench')period=8;
  if(k==='Shaker')period=2.4;
  if(k==='Kiln')period=9.38;
  if(k==='Mixer')period=10.2;
  if(k==='Alloypot')period=8.2;
  if(k==='Washdeck')period=14.8;
  if(k==='RidgeRotor')period=8.2;
  if(k==='HighMast')period=12.6;
  if(m===33)period=T*34/(20*T*156*.86/60)
 }
 if(m===31)period=8.2;
 if(m===2||m===4)period=1;
 function sample(u){
  let a=0,v=O,n=Z,s=ones,light=0;
  const r=u*T,C=(m===34&&k==='Castingwheel'?1:k==='Fittingtable'?6:k==='Castingwheel'?12:['Toolbench','Wetassembly','Cleanbench'].includes(k)?2:1);
  const t=u*C%1,take=Math.floor(u*C);
  const H=hoist(t);
  if(m===0){
   n=p.axis;a=r*Math.sign(p.rate);
   if(k==='Breaker'){
    const gear=r*2+.031*sin(r*4)-.017*sin(9*r)-.048*soft(u,.368,.049)+.04*soft(u,.417,.054);
    a=gear*Math.sign(p.rate)
   }
   if(k==='Rollstand')a=-Math.sign(p.rate)*strip(t)/67;
   if(k==='Toolbench')a=2.72*hold(t,.013,.158,.763,.926)-.11*soft(t,.184,.031);
   if(k==='Hearth')a=-8*r-.36*sin(3*r);
   if(k==='Shaker')a=4*r+.055*sin(2*r);
   if(k==='Alloypot')a=Math.sign(p.rate)*(2*r+.21*sin(3*r+sign*.66)+.084*sin(5*r));
   if(k==='Mixer')a=p.rate>0?3*r+.12*sin(2*r):-(5*r+.19*sin(2*r));
   if(k==='Kiln')a=r+.018*sin(3*r);
   if(k==='Washdeck')a=r+.031*sin(2*r);
   if(k==='RidgeRotor')a=3*r+.125*sin(2*r)-.042*sin(3*r);
   if(k==='HighMast')a=p.rate>0?2*r+.175*sin(r):-(3*r+.16*sin(r-.55)+.047*sin(3*r))
  }else if(m===1){
   const z=4*r+.055*sin(2*r)+(i===1?0:PI);
   v=[19*sin(z)+1.45*sin(2*z-.4),0,4.2*cos(z)+.62*sin(2*z)];n=Y;a=.0032*sin(z+.65)
  }else if(m===3){
   // Arbor seats before the first cut. The chuck and indexing table then rotate together.
   const feed=require('./machining.cjs');
   v=[0,0,feed.quill(t)];a=feed.index(t)
  }else if(m===5||m===13){
   const e=m===5?6:12;
   a=T/e*(take+stroke(t,.66,.942,.36)+.0037*soft(t,.949,.023)-.0013*soft(t,.976,.017))
  }else if(m===6&&k==='Fittingtable'){
   const h=125*hold(t,.087,.236,.432,.585)+2*hold(t,.253,.298,.33,.417)-(take%3===1?13:4)*soft(t,.346,.044);
   v=[0,0,201-h]
  }else if(m===6)v=[0,0,227-.85*press(t)];
  else if(m===7&&k==='Cleanbench'||m===28){
   let q=sign<0?t:1-t;
   const scan=hold(q,.084,.418,.591,.891,.155);
   v=[sign*(109-218*scan),0,0];
   if(m===28){
    const lit=hold(q,.093,.119,.382,.414)+hold(q,.611,.641,.841,.885);
    s=[lit,1,lit];light=1.6*lit
   }
  }else if(m===7||m===8||m===27){
   v=[H.x,0,m===7?0:H.lift];
   if(m===27){n=Y;a=sign*(.208*H.grip-.035)}
  }else if(m===9||m===23||m===24){
   const f=hold(t,.039,.391,.544,.931,.214);
   const y=759*f+2.2*soft(t,.406,.018)-1.7*soft(t,.948,.018);
   if(m===9)v=[0,0,y];
   if(m===23){n=Y;a=y/61}
   if(m===24)s=[1,1,1-y/961]
  }else if(m===10){n=Y;a=1.82*hold(t,.029,.192,.451,.684)-.064*soft(t,.231,.038)}
  else if(m===11){
   n=X;const f=u*3+(sign>0?.335:0),q=f%1;
   a=.044+(1.042+.13*sin(u*T))*hold(q,.031,.278,.56,.915)
  }else if(m===12)v=[strip(t)-103.5,0,0];
  else if(m===14){n=Y;a=.31*hold(t,.051,.237,.402,.56)}
  else if(m===15){
   v=[0,0,require('./fluid-work.cjs').level(i-1,u)]
  }else if(m>=16&&m<=20){n=Y;[v,a]=transfer(k,p,t)}
  else if(m===21){
   const q=u*3%1;
   a=.298*hold(q,.067,.277,.577,.898);v=[0,0,1.6*hold(q,.032,.118,.876,.951)]
  }else if(m===22)v=[sign*(16-30*hold(t,.094,.167,.812,.871)),0,0];
  else if(m===25){
   const f=hold(t,.152,.248,.395,.48);s=[f,f,f];light=2.3*f;
   v=[-2*f,0,32*(1-f)]
  }else if(m===26)v=[sign*69*(1-hold(t,.041,.158,.791,.92)),0,0];
  else if(m===29){n=Y;a=1.0*r+.036*sin(4*r)-.023*soft(u,.368,.05)}
  else if(m===30){n=p.axis;a=-4*(r+.018*sin(3*r))}
  else if(m===31){a=-sign*(.26+.99*hold(t,.155,.389,.589,.865));v=[0,0,9*hold(t,.122,.222,.655,.751)]}
  else if(m===32){a=-3*(r+.031*sin(2*r))}
  else if(m===33){n=Y;a=r}
  else if(m===34){
   const [at,dur]=({Toolbench:[take?.299:.291,.078],Fittingtable:[.244,.058],Wetassembly:[.341,.061],Castingwheel:[.238,.109],Gantry:[.48,.028],Rollstand:[.467,.039]})[k];
   const start=at+i*dur*.47;
   const age=clamp((t-start)/dur),live=hold(age,0,.15,.638,1);
   const reach=k==='Gantry'?1.26:1;
   v=[(i?1:-1)*64*age*reach,-49*age,114*age-119*age*age];n=Y;a=age*(i?-1.7:1.2);
   const q=live*(.42+1.21*age);s=[q,q,q];light=3*live
  }
  // Convert to a full signed unit quaternion. Runtime interpolation always takes the short arc.
  return [...v,...mul(n,sin(a/2)),cos(a/2),...s,light]
 }
 return {period,sample}
}
module.exports={cam,timing,stroke,ease,hold,soft,strip,press,hoist,transfer};
