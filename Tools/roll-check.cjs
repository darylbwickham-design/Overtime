'use strict';
const assert=require('node:assert/strict');
// Coordinates in the braking fixture are local to the rolling deck, in cm.
// Read quantised tracks back using the same interpolation as the renderer.
module.exports=({pose,rigs,visible,summary})=>{
 const at=(label,t)=>pose('Rollstand',label,t);
 const turn=k=>2*Math.atan2(k[3],k[6]);
 const count=1200;
 let faceError=0,linkError=0,clampError=0,rollerError=0,lengthError=0,weldError=0;
 for(let j=0;j<=count;j++){
  const t=.627+.104*j/count,a=at('Channel web',t),clamp=at('Web clamp',t);
  assert(visible(a)&&Math.abs(a[0]-514)<.01,'Brake moved under load');
  clampError=Math.max(clampError,Math.abs(313.5+clamp[2]-a[2]-2.5));
  for(const d of [-1,1]){
   const l=at('Folding leaf '+d,t),flange=at('Channel flange '+d,t),rod=at('Brake rods '+d,t),base=at('Brake cylinders '+d,t);
   const q=turn(l),h=turn(flange),c=Math.cos(q),s=Math.sin(q);
   // Test the contact plane at both ends of the straight portion of the flange.
   for(const r of [2,29]){
    const y=flange[1]+d*r*Math.cos(h)+2.5*Math.sin(h);
    const z=flange[2]+d*r*Math.sin(h)-2.5*Math.cos(h);
    faceError=Math.max(faceError,Math.hypot(y-(l[1]+8*s+d*r*c),z-(l[2]-8*c+d*r*s)));
   }
   lengthError=Math.max(lengthError,Math.abs(40-40*flange[8]-5.5*Math.abs(h)));
   const pinY=l[1]+d*34*c+26*s,pinZ=l[2]-26*c+d*34*s;
   linkError=Math.max(linkError,Math.hypot(pinY-rod[1],pinZ-rod[2]),Math.abs((pinY-base[1])*Math.cos(turn(base))+(pinZ-base[2])*Math.sin(turn(base))));
   const dist=Math.hypot(rod[1]-base[1],rod[2]-base[2]);
   assert(dist>=78&&dist<=144,'Hydraulic travel exceeded');
  }
  const u=.613+.105*j/count;
  for(const d of [-1,1])for(const s of [-1,1]){
   const p=at('Tube stave '+d+'/'+(s>0?10:1),u),r=at('Curling roller '+d+'/'+s,u);
   rollerError=Math.max(rollerError,Math.hypot(p[1]+6.5*Math.sin(turn(p))-r[1],p[2]-6.5*Math.cos(turn(p))-r[2]));
  }
  const w=.719+.042*j/count,bead=at('Tube weld 1',w),tip=at('Seam wheels',w);
  if(visible(bead))weldError=Math.max(weldError,Math.abs(tip[0]-bead[0]-73*bead[7]));
 }
 const stats={samples:count+1,leafGapCm:faceError,hydraulicErrorCm:linkError,clampGapCm:clampError,materialLengthErrorCm:lengthError,curlingGapCm:rollerError,weldErrorCm:weldError};
 assert(faceError<.09&&linkError<.15&&clampError<.05&&lengthError<.02&&rollerError<.12&&weldError<.08,JSON.stringify(stats));
 summary.rollingMill=stats;
};
