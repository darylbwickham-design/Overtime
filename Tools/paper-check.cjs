'use strict';
// Compare the integer keys sampled by the game. Tests use the same disjoint
// visibility rule as Drive.cpp, especially when re-registering incoming stock.
const assert=require('node:assert/strict');
const paper=require('./Art/paper32.cjs');
module.exports=({pose,rigs,visible,summary})=>{
 const id='Cylindermill',at=(k,t)=>pose(id,k,t);
 const find=k=>rigs[id].find(r=>r.label===k);
 const checks={sheetLengthCm:paper.sheetLength,cuts:0,stacks:0,feedCm:paper.feed(1),maxNipSlipCm:0,maxSheetGapCm:0,maxRegistrationErrorCm:0};
 const arc=(v,axis=4)=>2*Math.atan2(v[axis],v[6]);
 const near=(a,b,d,reason)=>assert(Math.abs(a-b)<=d,reason+' '+a+' vs '+b);
 near(checks.feedCm,708,.001,'Wrong total web feed');
 const angleErr=(q,r)=>Math.abs(Math.atan2(Math.sin(q-r),Math.cos(q-r)));
 const mark=(j,t)=>at('Web registration '+j,t);
 // With a 40 cm stroke the lower 2 cm of steel pass the fixed anvil.
 // Measure both the blade and its backing plate in the actual export.
 const knife=find('Flying knife');
 const steel=require(require('node:path').join(require('./Art/finish.cjs').raw,'SM_'+knife.name+'.json')).v;
 const cuttingEdge=steel.filter(p=>p[2]<=0).map(p=>p[0]+knife.pivot[0]);
 checks.knifeClearanceCm=Math.min(...cuttingEdge)-755;
 near(checks.knifeClearanceCm,.25,.01,'Blade to anvil running clearance');
 assert(Math.max(...cuttingEdge)<791,'Knife enters receiving comb');
 // Cut all stocks with the same stop, support and fall timing.
 for(const [family,,names] of paper.recipeSets){
  assert.deepEqual(find(family+' web').recipes,names);
  for(let i=0;i<3;i++)assert.deepEqual(find(family+' sheet '+i).recipes,names)
 }
 for(let k=0;k<=2400;k++){
  const t=k/2400,j=Math.floor(t/.225),now=paper.feed(t);
  for(let d of [-1,1]){
   const n=at('Nip roll '+d,t),error=paper.pinch*angleErr(arc(n),-d*now/paper.pinch);
   checks.maxNipSlipCm=Math.max(checks.maxNipSlipCm,error);
   assert(error<.45,'Nip slipped against the web by '+error+' cm at '+t)
  }
  if(j<3){
   const s=at('Card sheet '+j,t),q=t-.225*j;
   if(visible(s)&&q<.11){
    const len=236*s[7];
    near(len,now-236*j,.45,'Sheet advance');
    near(s[2],0,.02,'Sheet detached early')
   }
   if(q>.143&&q<.150){
    near(at('Flying knife',t)[2],-40,.1,'Shear penetration');
    near(at('Web clamp',t)[2],-8.5,.1,'Anvil clamp');
    near(s[7],1,.002,'Knife cutting a moving web');
    near(now,236*(j+1),.001,'Unstopped feed')
   }
   if(q>.161&&q<.182){
    for(let d of [-1,1])assert(at('Sheet comb '+d,t)[1]*d>47,'Fingers in sheet path')
   }
  }
  const up=at('Stack table',t)[2]+487;
  for(let i=0;i<3;i++){
   const s=at('Card sheet '+i,t);
   if(t-.225*i>.21&&t<.911){
    assert(visible(s),'Sheet vanished before it reached the transfer hood');
    const err=Math.abs((548+s[2])-(up+5+10*i));
    checks.maxSheetGapCm=Math.max(checks.maxSheetGapCm,err);
    assert(err<.19,'Stack separated from lift');
    const stamp=mark(i,t);
    assert(visible(stamp),'Registration vanished');
    const shift=Math.max(Math.abs(stamp[0]-977),Math.abs(stamp[1]-s[1]),Math.abs(stamp[2]-548-s[2]-5.56));
    checks.maxRegistrationErrorCm=Math.max(checks.maxRegistrationErrorCm,shift);
    assert(shift<.08,'Stamp not registered with its own sheet')
   }
  }
 }
 for(let i=0;i<3;i++){
  const t=i*.225;
  const before=at('Card sheet '+i,t+.145),air=at('Card sheet '+i,t+.187),after=at('Card sheet '+i,t+.21);
  assert(visible(before)&&visible(air)&&visible(after)&&before[2]>air[2]&&air[2]>after[2]);
  checks.cuts++;
  near(548+after[2],492,.125,'Incorrect landing height');
  near(at('Card sheet '+i,.916)[1],475,.1,'Stack not inside transfer hood');
  assert(!visible(at('Card sheet '+i,.932)),'Cut sheet left in machine');
  checks.stacks++
 }
 // The three registrations passing the knife are replaced by exactly three
 // incoming markings at the trailing end, with no phase jump.
 for(let j=0;j<6;j++){
  const first=mark(j,0),last=mark(j+3,1);
  assert(visible(first)&&visible(last));
  for(let k=0;k<3;k++)near(first[k],last[k],.04,'Web seam')
 }
 summary.paper=checks
};
