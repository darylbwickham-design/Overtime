'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {buildings}=require('./catalog.cjs'),{raw}=require('./Art/finish.cjs'),{layout}=require('./Art/access.cjs');
const site=require('./Art/district/siting.cjs'),hit=require('./Art/intersection.cjs');
const src=path.join(__dirname,'../Source/Highwater/Private');
const file=f=>fs.readFileSync(path.join(src,f+'.inl'),'utf8');
const cpp=file('WorksSockets'),decks=file('WorksAccess');
const stats={checked:0,changed:0,belts:0,pipes:0,rear:0,racks:0,errors:0};
for(const b of buildings.filter(b=>b.district||b.refit)){
 const sitePlan=site(b),plan=layout(b),m=JSON.parse(fs.readFileSync(path.join(raw,'SM_'+(b.refit||b.id)+'.json')));
 const test=(label,box)=>{
  const tri=hit(m,box);
  if(tri){console.error(b.id,label,tri[0]);stats.errors++}
 };
 if(plan){
 const [a,y,,d,v,h]=plan.platforms[0],[x,f]=plan.ladders[0],lane=(y+v)/2;
 const entry=decks.split('TEXT("'+b.id+'")')[1].split('return;')[0];
 assert(entry.includes('Ladder(Owner,Frame,0,'+plan.ladders[0].join(',')+')'));
 assert(entry.includes('Dock(Owner,Frame,FVector('+plan.point.join(',')+'))'));
 assert(x-a>=67&&d-x>=67&&Math.abs(x)>265);
 test('climb',[x-37,f-87,1,x+37,f-10,h+170]);
 test('exit',[x-36,f-86,h+9,x+36,y+85,h+170]);
 test('deck',[a+32,lane-40,h+9,d-32,lane+40,h+170]);
 test('walkway',[-198,y-140,h+9,198,lane+40,h+170]);
 }
 stats.checked++;
 if(sitePlan||b.refit)stats.changed++;
 const block=cpp.split('TEXT("'+b.id+'")')[1]?.split('\n}')[0];
 if(b.pitch)assert(block.includes('*'+b.pitch+'.;'));
 const sockets=sitePlan?.sockets||[-1,1].flatMap(s=>{
  const belts=b.ports[s<0?1:2],total=belts+b.ports[s<0?3:4];
  return Array.from({length:total},(_,j)=>({s,j,fluid:j>=belts,x:s*b.l/2,y:(j-(total-1)/2)*(b.pitch||275),yaw:s===1?0:180}))
 });
 assert.equal(sockets.length,b.ports.slice(1).reduce((a,b)=>a+b));
 if(sockets.some(q=>q.yaw===90))stats.racks++;
 for(const q of sockets){
  const {x,y,yaw,s,j,fluid}=q,rear=yaw===90;
  const pin=[x-(rear?0:s*(fluid?14:35)),y-(rear?14:0),fluid?180:100];
  if(sitePlan)assert(block.includes('End=='+Number(s>0)+' && Idx=='+j+'){ Position=FVector('+pin.join(',')+'); Yaw='+yaw+';'),b.id);
  assert(fluid===(j>=b.ports[s<0?1:2]));
  for(const o of sockets)if(o!==q&&yaw===o.yaw)assert(Math.hypot(x-o.x,y-o.y)>=275,b.id);
  const X=rear?0:s,Y=rear?1:0;
  const width=fluid?55:83,depth=fluid?18:50,z=fluid?180:170;
  const box=[x-Math.abs(X)*depth-Math.abs(Y)*width,y-Math.abs(Y)*depth-Math.abs(X)*width,z-width,x+Math.abs(X)*depth+Math.abs(Y)*width,y+Math.abs(Y)*depth+Math.abs(X)*width,z+width];
  // Sample the circular bore with horizontal strips inscribed in a 59 cm radius.
  if(fluid){
   for(let dy=-59;dy<59;dy+=10){
    const top=Math.min(59,dy+10);
    const w=Math.sqrt(59**2-Math.max(dy**2,top**2));
    if(!w)continue;
    test('bore '+s+' '+j,[x-(rear?w:depth),y-(rear?depth:w),z+dy,x+(rear?w:depth),y+(rear?depth:w),z+top])
   }
  }else test('belt '+s+' '+j,box);
  if(rear){
   stats.rear++;
   for(const o of sockets.filter(o=>o.s===s&&o.yaw!==90)){
    // Both castings extend 260 cm inward and 114 cm to either side.
    assert(b.l/2-Math.abs(x)>=374||b.w/2-o.y>=374,b.id+' corner collision')
   }
  }
  stats[fluid?'pipes':'belts']++;
 }
}
console.log(stats);
if(stats.errors)process.exitCode=1;

