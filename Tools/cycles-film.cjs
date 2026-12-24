'use strict';
// Rendered by the test-only camera in the actual game. Encode one full cycle
// per machine, in simulation time. No audio or generated motion frames.
const path=require('path'),fs=require('fs'),assert=require('node:assert/strict'),{execFileSync}=require('child_process');
const {buildings,recipes}=require('./catalog.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.join(root,'output/Highwater-3.3.0'),media=path.join(dest,'Cycles'),logs=path.join(root,'tmp/HWLogs');
const args=process.argv.slice(2),run=args[0]||'Foundry33',inspect=args.includes('--inspect');
const detail=args.includes('--detail'),filmInfo=path.resolve(__dirname,'../Design/cycles-film.json');
const focus=['Mixer','Washdeck','Rollstand','Alloypot','Cylindermill','Gantry'];
const folder=detail?path.join(media,'Angles'):media;
assert(/^[A-Za-z0-9_-]+$/.test(run));
const take=(args.find(x=>x.startsWith('--retake='))||'').slice(9).split(',').filter(Boolean);
const ffdir=process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13';
const cli=(app,argv)=>execFileSync(path.join(ffdir,app+'.exe'),['-loglevel','error',...argv],{windowsHide:true});
const ff=(...argv)=>cli('ffmpeg',['-y',...argv]),font="C\\:/Windows/Fonts/segoeuib.ttf";
function loadShot(run){
assert(/^[A-Za-z0-9_-]+$/.test(run));
const log=fs.readFileSync(path.join(logs,run+'-stdout.log'),'utf8');
assert(!/LogHighwater: Error:|Fatal error:|Unhandled Exception| OK=0 /.test(log));
assert(log.includes('Highwater: 3.3.0')&&log.includes('-RenderOffScreen')&&log.includes('-nosound'));
const complete=log.match(/QA film complete (\d+) frames/);
const frames=[...log.matchAll(/QA film recorded id=(\d+) model=(\w+) vanilla=None frames=(\d+) high=(\d+) stock=0/g)];
const dims=log.match(/QA film frame \d+ (\d+)x(\d+) OK=1/);assert(dims,'No frames for '+run);
const w=+dims[1],h=+dims[2];assert(w>=960&&h===w*9/16);
const size=w+'x'+h;assert.equal(size,'1920x1080');
assert.equal(detail,log.includes('-HWDetail'));
if(!inspect){
 assert.equal(frames.reduce((s,a)=>s+(+a[3]),0),Number(complete[1]));
 fs.mkdirSync(folder,{recursive:true})
}
return {frames,log,w,h,size,run}
}
const summary={},main=loadShot(run),{w,h,size}=main;
if(!inspect)assert.equal(main.frames.length,detail?focus.length:17);
// A pick-up is a complete unbroken cycle with a separate game log.
const shots=new Map(main.frames.map(row=>[row[2],{recording:main,row}]));
for(const name of take){
 const recording=loadShot(name);
 for(const row of recording.frames){
  assert(shots.has(row[2])&&main.run===shots.get(row[2]).recording.run);
  shots.set(row[2],{recording,row})
 }
}
for(const {recording,row:[,id,key,count,live]} of shots.values()){
 const {log}=recording,source=path.join(root,'tmp/HWPlay/Frames',recording.run,id+'-'+key+'.lossless.mp4'),out=path.join(folder,key+'.mp4');
 const b=buildings[+id],progress=[...log.matchAll(new RegExp('QA film work id='+id+' recipe=HWMake(\\w+) frame=(\\d+) producing=\\d progress=([\\d.]+) cycle=([\\d.]+) wraps=(\\d+)','g'))];
 const products=[...log.matchAll(new RegExp('QA film product id='+id+' frame=(\\d+) item=(\\w+) stored=(\\d+) batch=(\\d+)','g'))];
 const r=recipes.find(r=>r.id===progress[0][1]&&r.machine===b.n);
 const finished=progress.find(p=>Number(p[5])>0);
 assert.equal(b.id,key);assert(r&&finished&&Number(live)>0);
 const first=+finished[2],n=r.s*30;
 const stock=products.filter(p=>+p[1]===first).map(p=>({key:p[2],stored:+p[3],batch:+p[4]}));
 assert(stock.length===Object.keys(r.o).length&&stock.every(p=>p.stored>=p.batch),key+' outputs');
 const input=JSON.parse(cli('ffprobe',['-show_streams','-of','json',source])).streams;
 assert.equal(input.length,1);
 assert.equal(+input[0].nb_frames,+count);
 assert.equal(input[0].width,w);assert.equal(input[0].height,h);assert.equal(input[0].avg_frame_rate,'30/1');
 assert(Math.abs(first-n)<=4,key+' cycle drift '+first+' '+n);
 const flags=['-threads','3','-i',source,'-an','-threads','3'];
 const gallery=path.join(logs,run+'-'+key+'.jpg');
 if(inspect){
  if(!fs.existsSync(gallery)||fs.statSync(gallery).mtimeMs<fs.statSync(source).mtimeMs){
   const q=(key==='Toolbench'?[.17,.265,.375,.5,.62,.76,.845,.91]:[.04,.17,.3,.412,.53,.615,.737,.89]).map(t=>Math.round(n*t));
   ff(...flags,'-vf',"select='"+q.map(i=>'eq(n,'+i+')').join('+')+"',scale=432:244,tile=2x4",'-frames:v','1','-q:v','2',gallery)
  }
  console.log(key,r.id,n);continue
 }
 assert(/^[\w .:,()&-]+$/.test(r.title+b.title),key+' title');
 // The three frames use the same crop of the unmodified game camera.
 if(key==='Toolbench'&&w===1920)ff(...flags,'-vf',"select='eq(n,40)+eq(n,97)+eq(n,217)',crop=934:804:492:244,scale=614:530,tile=3x1:padding=4:color=0x142b2b",'-frames:v','1',path.join(dest,'Gear.png'));
 const name=b.title.toUpperCase(),line=r.title.replace('Alternate: ','Alt. ')+'    /    '+r.s+' s';
 const filter='pad='+w+':'+(h+64)+':0:0:color=0x11282b,drawtext=fontfile=\''+font+'\':text=\''+name+'\':fontsize=28:fontcolor=0xffbd75:x=26:y='+(h+16)+',drawtext=fontfile=\''+font+'\':text=\''+line+'\':fontsize=28:fontcolor=0xe0f1ea:x=w-text_w-26:y='+(h+16);
 ff(...flags,'-frames:v',String(n),'-vf',filter,'-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out);
 const meta=JSON.parse(cli('ffprobe',['-show_streams','-of','json',out]));
 assert(meta.streams.length===1&&meta.streams[0].codec_type==='video'&&+meta.streams[0].nb_frames===n);
 summary[key]={take:recording.run,machine:b.title,recipe:r.id,product:r.title,seconds:r.s,frames:n,observedCompletionFrame:first,outputs:stock};
 console.log(key,r.id,n,'frames')
}
if(inspect)process.exit(0);
const info=detail?JSON.parse(fs.readFileSync(filmInfo,'utf8')):{
 version:'3.3.0',run,source:size,fps:30,order:[...focus,...Object.keys(summary).filter(k=>!focus.includes(k))],cycles:summary
};
if(detail){
 assert.equal(info.version,'3.3.0');assert.equal(info.source,size);
 info.secondCamera=run;
 for(const k of focus){
  const a=info.cycles[k],b=summary[k];
  for(const attr of ['recipe','frames','seconds','observedCompletionFrame'])assert.equal(a[attr],b[attr],k+' '+attr);
  assert.deepEqual(a.outputs,b.outputs);
  a.angle='Angles/'+k+'.mp4';a.secondTake=b.take;
  a.startWide=k==='Gantry'
 }
}
const {order,cycles}=info;
if(detail){
 // Two independently recorded six-second cycles. Show each actual frame
 // twice as long, without synthesizing movement between blade positions.
 const paper=path.join(dest,'Paper mill.mp4'),flags=[];
 for(const shot of [info.run,info.secondCamera]){
  flags.push('-threads','3','-i',path.join(root,'tmp/HWPlay/Frames',shot,'16-Cylindermill.lossless.mp4'))
 }
 const caption=(label,x,color)=>"drawtext=fontfile='"+font+"':text='"+label+"':fontsize=26:fontcolor=0x"+color+":x="+x+":y=558";
 const steps=[];
 for(let i=0;i<3;i++){
  const at=i*40.5;
  for(const [d,action] of [[0,'Feed'],[19,'Clamp and cut'],[28,'Release']])steps.push([Math.round(at+d),action+'   /   Sheet '+(i+1)+' of 3'])
 }
 steps.push([119,'Lower the stack'],[141,'Transfer three sheets'],[166,'Raise the empty table']);
 const band=steps.map(([start,action],j)=>caption(action,'w-text_w-28','e0f1ea')+":enable='between(n,"+start+','+((steps[j+1]?.[0]??180)-1)+")'");
 const graph="[0:v]setpts=2*PTS,scale=960:540[left];[1:v]setpts=2*PTS,scale=960:540[right];[left][right]hstack,pad=1920:606:0:0:color=0x11282b,drawbox=x=958:y=0:w=4:h=540:color=0x11282b:t=fill,"+
  [caption('PAPER MILL    /    HALF SPEED','28','ffbd75'),...band].join(',');
 ff(...flags,'-filter_complex',graph,'-an','-r','15','-frames:v','180','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',paper);
 const [v]=JSON.parse(cli('ffprobe',['-show_streams','-of','json',paper])).streams;
 assert(+v.nb_frames===180&&+v.duration===12);
}
const concat=path.join(logs,'chapters33.txt');
fs.writeFileSync(concat,order.map(k=>"file '"+path.join(media,cycles[k].startWide?cycles[k].angle:k+'.mp4').replaceAll('\\','/')+"'").join('\n')+'\n');
const revised=path.join(logs,'revised33.txt');
fs.writeFileSync(revised,fs.readFileSync(concat,'utf8').split('\n').slice(0,6).join('\n')+'\n');
const highlight=path.join(dest,'Six machines.mp4');
ff('-f','concat','-safe','0','-i',revised,'-c','copy','-movflags','+faststart',highlight);
ff('-xerror','-i',highlight,'-f','null','-');
const film=JSON.parse(cli('ffprobe',['-show_streams','-of','json',highlight])).streams;
assert(film.length===1&&+film[0].nb_frames===focus.reduce((n,k)=>n+cycles[k].frames,0));
const video=path.join(dest,'Highwater Works.mp4');
ff('-f','concat','-safe','0','-i',concat,'-c','copy','-movflags','+faststart',video);
ff('-xerror','-i',video,'-f','null','-');
const total=JSON.parse(cli('ffprobe',['-show_streams','-of','json',video])).streams;
assert.equal(total.length,1);assert.equal(+total[0].nb_frames,order.reduce((s,k)=>s+cycles[k].frames,0));
fs.writeFileSync(filmInfo,JSON.stringify(info,null,2)+'\n');
// Shareable full-frame export without the catalogue caption. Encode directly
// from the lossless captures, preserving all motion frames.
if(detail){
 const clip=path.join(dest,'Highwater - Machine Animations.mp4');
 const rawNames=order.map(k=>{
  const i=buildings.findIndex(b=>b.id===k);
  return path.join(root,'tmp/HWPlay/Frames',cycles[k].startWide?cycles[k].secondTake:cycles[k].take,String(i).padStart(2,'0')+'-'+k+'.lossless.mp4')
 });
 const argv=[],cuts=[];
 for(const [idx,f] of rawNames.entries()){
  argv.push('-threads','3','-i',f);
  const n=cycles[order[idx]].frames;
  cuts.push('['+idx+':v]trim=end_frame='+n+',setpts=PTS-STARTPTS[s'+idx+']')
 }
 const joins=rawNames.map((_,i)=>'[s'+i+']').join('')+'concat=n='+order.length+':v=1:a=0[out]';
 ff(...argv,'-filter_complex_threads','3','-filter_complex',[...cuts,joins].join(';'),'-map','[out]','-an','-c:v','libx264','-threads','5','-preset','fast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',clip);
 ff('-xerror','-i',clip,'-f','null','-');
 const clean=JSON.parse(cli('ffprobe',['-show_streams','-of','json',clip])).streams;
 assert.equal(clean.length,1);assert(+clean[0].nb_frames===3480&&clean[0].width===1920&&clean[0].height===1080);
}
console.log('Checked all',total[0].nb_frames,'frames');
