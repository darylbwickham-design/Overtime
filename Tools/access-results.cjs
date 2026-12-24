// Summarise just the traversal data. Avoid exporting machine paths or unrelated game logs.
const {buildings}=require('./catalog.cjs'),{layout}=require('./Art/access.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'), out=path.join(root,'output','Highwater-1.2.0-InGame');
const runs=['Climb01','Climb02','Climb03'].map(label=>{
 const s=fs.readFileSync(path.join(root,'tmp/HWLogs',label+'-stdout.log'),'utf8');
 if(!s.includes('QA film complete'))throw Error('Unfinished '+label);
 const lines=[...s.matchAll(/QA walk (ladder|placement|support|crossing) (.+)/g)].map(([,kind,line])=>{
  const o=Object.fromEntries([...line.replace('feet=X=','X=').matchAll(/(\w+)=([^\s]+)/g)].map(([,key,v])=>[key,Number.isFinite(+v)?+v:v]));
  return {kind,...o};
 });
 return {label,find:(model,kind,tier,hold=0)=>{
  const fits=lines.filter(row=>row.model==='HWPlant'+model&&row.kind===kind&&(tier===undefined||tier===row.tier)&&(row.hold||0)===hold);
  assert.equal(fits.length,1,model+' '+kind+' '+tier+' '+label);return fits[0];
 }};
});
const readings=b=>{
 const plan=layout(b);if(!plan)return [];
 const ladders=plan.ladders.map(([x,y,base,top],tier)=>{
  const back=plan.platforms[tier][4];
  const attempts=runs.map((r,i)=>{
   const t=r.find(b.id,'ladder',tier);
   return {run:r.label,input:i===0?'forward':'brake on lower landing',nativeGrab:!!t.grab,climbed:!!t.climb,groundedInsideDeck:!!t.dismount,
    peakCm:t.peak,nativeTicks:t.nativeFrames,finalFeetCm:[t.X,t.Y,t.Z],pastBackEdgeCm:Math.max(0,+(t.Y-back).toFixed(2))};
  });
  if(!tier&&['Kiln','Melttower'].includes(b.id)){
   const c=runs[2].find(b.id,'ladder',0,1);
   attempts.push({run:'Climb03',input:'forward',nativeGrab:!!c.grab,climbed:!!c.climb,groundedInsideDeck:!!c.dismount,grabbedUpper:!!c.second,peakCm:c.peak,finalFeetCm:[c.X,c.Y,c.Z]});
  }
  return {tier,baseCm:base,topCm:top,attempts};
 });
 const spans=runs.slice(1).map(r=>{
  const p=r.find(b.id,'placement'),u=r.find(b.id,'support'),q=r.find(b.id,'crossing');
  return {run:r.label,type:p.class,snapped:!!p.snap,aligned:!!p.aligned,threeNewSupportHits:p.before===0&&u.after===7,travelCm:q.distance,stayedGrounded:q.lost===0,crossed:!!q.crossed};
 });
 return [{machine:b.title,id:b.id,ladders,spans}];
};
const results=buildings.flatMap(readings);
const totals=runs.map((r,i)=>{
 const all=results.flatMap(b=>b.ladders.map(k=>k.attempts[i]));
 return {run:r.label,ladders:all.length,grab:all.filter(a=>a.nativeGrab).length,ascent:all.filter(a=>a.climbed).length,dismount:all.filter(a=>a.groundedInsideDeck).length,
  crossings:i?results.map(b=>b.spans[i-1]).filter(k=>k.snapped&&k.aligned&&k.threeNewSupportHits&&k.stayedGrounded&&k.crossed).length:null};
});
console.log(totals);
console.log('Control repeats',results.flatMap(b=>b.ladders.flatMap(l=>l.attempts.slice(3).map(k=>[b.id,k.grabbedUpper]))));
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'traversal.json'),JSON.stringify({
 description:'Independent single-player routes with a simulated Pioneer. Locations are local to each machine. The first run checked temporary walkway actors and could not establish crossing results. Subsequent tests required new floor collision and uninterrupted on-foot crossings. Control repeats are excluded from totals.',
 totals,results},null,2));
