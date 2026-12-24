'use strict';
// node Tools/check-film33.cjs [--baseline]
// Decode each recorded view without its caption. Compare the same screen areas
// and recipe times. These are indicators for visual review, not proof of overlap.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events');
const root=path.resolve(__dirname,'../../..'),logs=path.join(root,'tmp/HWLogs');
const tool=id=>path.join(process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13',id+'.exe');
const base=path.join(root,'output/Highwater-3.2.0'),target=path.join(root,'output/Highwater-3.3.0');
const {order,cycles}=JSON.parse(fs.readFileSync(path.join(base,'cycles-film.json'),'utf8'));
const baseline=process.argv.includes('--baseline'),W=640,H=360,size=W*H;
const file=path.join(logs,baseline?'film33-baseline.json':'film33-check.json');
const round=v=>+v.toFixed(2);
// Half-open pixel rectangles in a 1280 x 720 view. Hold intervals exclude
// wheel travel, leaf actuation and shot startup. Frame numbers start at zero.
const inspect={
 Washdeck:[
  ['Left orange guard',[82,492,296,706]],
  ['Right orange guard',[1062,250,1258,454]],
  ['Drive wheel and bearing',[418,454,574,584]]
 ],
 Rollstand:[
  ['Front keeper at rest',[548,446,802,562],[3,107]],
  ['Folding leaf during lift and return',[482,380,826,578],[107,161]]
 ],
 Gantry:[
  ['Upper rail during travel',[136,82,1054,174]],
  ['Pickup wheel A',[796,116,828,146],[20,86]],
  ['Pickup wheel B',[986,118,1016,148],[20,86]],
  ['Delivery wheel A',[174,112,200,138],[270,363]],
  ['Delivery wheel B',[342,112,368,138],[270,363]]
 ]
};
function region(name,rect,range){
 const [x,y,r,b]=rect.map(p=>p/2),[start,end]=range,area=(r-x)*(b-y);
 const changes=new Uint16Array(area),strong=new Uint16Array(area);
 let peak=0,when=null,hits=0;
 function count(t,a,m,z){
  if(t<=start||t+1>=end)return;
  let n=0,k=0;
  for(let j=y;j<b;j++){
   const offset=j*W;
   for(let i=offset+x;i<offset+r;i++,k++){
    const d=m[i]-a[i],e=m[i]-z[i];
    if(d*e<=0||Math.abs(d)<=14||Math.abs(e)<=14)continue;
    changes[k]++;
    if(Math.abs(d)>40&&Math.abs(e)>40){strong[k]++;n++}
   }
  }
  hits+=n;if(n>peak){peak=n;when=t}
 }
 function finish(){
  let sustained=0,moderate=0,worst=0;
  const frames=end-start;
  for(let i=0;i<area;i++){
   if(changes[i]>frames*.18)moderate++;
   if(strong[i]>frames*.10)sustained++;
   if(strong[i]>strong[worst])worst=i
  }
  const point=strong[worst]?[2*(x+worst%(r-x)),2*(y+Math.floor(worst/(r-x)))]:null;
  return {name,rect,range,score:round(hits*1e6/(area*(frames-2))),strongEvents:hits,sustainedPixels:sustained,moderatePixels:moderate,peakFrame:when,peakPixels:peak,worstPoint:point,worstPointEvents:strong[worst]}
 }
 return {count,finish}
}
async function scan(key,folder,width){
 const clip=path.join(folder,'Cycles',key==='Gantry'?'Angles':'',key+'.mp4');
 const probe=JSON.parse(execFileSync(tool('ffprobe'),['-v','error','-show_streams','-of','json',clip],{windowsHide:true})).streams;
 const v=probe[0],frames=cycles[key].frames;
 assert(v&&v.codec_type==='video'&&v.width===width&&v.height===width*9/16+64&&v.r_frame_rate==='30/1'&&+v.nb_frames===frames,'Unexpected dimensions, fps or frame count of '+clip);
 const regions=[region('Viewport',[0,0,1280,720],[0,frames]),...(inspect[key]||[]).map(([name,rect,range])=>region(name,rect,range||[0,frames]))];
 const dec=spawn(tool('ffmpeg'),['-nostdin','-v','error','-xerror','-threads','2','-i',clip,'-vf','crop=iw:iw*9/16:0:0,scale=640:360:flags=area,format=gray','-an','-f','rawvideo','pipe:1'],{windowsHide:true,stdio:['ignore','pipe','inherit']});
 const done=once(dec,'close'),ring=Array.from({length:3},()=>Buffer.allocUnsafe(size));
 let t=0,pos=0;
 for await(const block of dec.stdout){
  for(let j=0;j<block.length;){
   const bytes=Math.min(size-pos,block.length-j);
   block.copy(ring[t%3],pos,j,j+bytes);pos+=bytes;j+=bytes;
   if(pos===size){
    if(t>=2)for(const s of regions)s.count(t-1,ring[(t+1)%3],ring[(t+2)%3],ring[t%3]);
    t++;pos=0
   }
  }
 }
 assert.equal((await done)[0],0,clip);assert.equal(pos,0,clip);assert.equal(t,frames,clip);
 return regions.map(r=>r.finish())
}
(async()=>{
 assert.equal(order.length,17);
 const report={reference:'3.2.0',candidate:baseline?null:'3.3.0',view:'Gantry uses the wide view in Cycles/Angles. Other views use Cycles. Each picture is area-scaled to 640 x 360 after removing the caption.',
  coordinates:'Rectangles and worst points use the 1280 x 720 reference view. Multiply by 1.5 for the full-HD candidate. Frame intervals include the start and exclude the end.',
  method:'A strong event reverses brightness by more than 40 levels against both neighbouring frames. Score counts these events per million pixel triplets. Sustained pixels do so on over 10% of frames. Moderate pixels reverse by over 14 levels on over 18% of frames. Negative deltas mean fewer events.',
  limits:'Moving teeth, fans, sparks, shadows and reflections can trigger the detector. Inspect flagged regions visually. Small or slow changes can escape detection.',
  machines:{},total:{}};
 const totals={reference:0,candidate:0};let samples=0;
 for(const k of order){
  const a=await scan(k,base,1280),b=baseline?null:await scan(k,target,1920);
  const compare=(r,i)=>b?{reference:r,candidate:b[i],scoreChange:round(b[i].score-r.score),sustainedChange:b[i].sustainedPixels-r.sustainedPixels}:{reference:r};
  report.machines[k]={frames:cycles[k].frames,viewport:compare(a[0],0),regions:a.map(compare).slice(1)};
  totals.reference+=a[0].strongEvents;if(b)totals.candidate+=b[0].strongEvents;
  samples+=(cycles[k].frames-2)*size;
  console.log(k,a[0].score,...(b?['->',b[0].score]:[]));
 }
 for(const k of baseline?['reference']:['reference','candidate'])report.total[k]={score:round(totals[k]*1e6/samples),strongEvents:totals[k]};
 fs.mkdirSync(logs,{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');console.log(file)
})().catch(e=>{console.error(e);process.exitCode=1})
