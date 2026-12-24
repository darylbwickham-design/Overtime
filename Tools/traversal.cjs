'use strict';
// A held-forward run uses a real local Pioneer on every approach. No counter-steering.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const {buildings}=require('./catalog.cjs'),{layout}=require('./Art/access.cjs');
const root=path.resolve(__dirname,'../../..'),dest=path.join(root,'output/Highwater-1.4.0'),logs=path.join(root,'tmp/HWLogs');
const [run]=process.argv.slice(2);
assert(/^Steps\d+$/.test(run));
const raw=path.join(root,'tmp/HWPlay/Frames',run),log=fs.readFileSync(path.join(logs,run+'-stdout.log'),'utf8');
assert(log.includes('-HWHoldForward')&&log.includes('QA film complete'));
const record=[...log.matchAll(/QA walk (ladder|placement|support|crossing) (.+)/g)].map(([,kind,line])=>{
 const o=Object.fromEntries([...line.replace('feet=X=','X=').matchAll(/(\w+)=([^\s]+)/g)].map(([,key,v])=>[key,Number.isFinite(+v)?+v:v]));
 return {kind,...o};
});
const title=log.match(/QA walk total (.*)/)?.[1];console.log(title);
const shots=[];
for(const b of buildings){
 const plan=layout(b);if(!plan)continue;
 const type='HWPlant'+b.id;
 const rows=record.filter(z=>z.model===type);
 const ladders=rows.filter(v=>v.kind==='ladder');
 const support=rows.find(v=>v.kind==='support'),walk=rows.find(v=>v.kind==='crossing'),place=rows.find(v=>v.kind==='placement');
 assert.equal(ladders.filter(d=>!d.hold).length,plan.ladders.length);
 for(const d of ladders){
  const key=(d.hold?'Hold':'Climb')+'-'+d.tier+'-'+type;
  const good=d.start&&d.grab&&d.climb&&d.dismount&&!d.second;
  if(!good)console.log('Review',key,d.Y,d.peak,d.second);
  if(!d.hold)shots.push({key,b:b.title,ok:!!good,label:d.tier?'Upper landing':'Service deck'});
 }
 shots.push({key:'Span-0-'+type,b:b.title,label:'Walkway crossing',ok:!!(place?.snap&&place.aligned&&place.spawned&&support?.after===7&&support?.built&&walk?.crossed&&!walk?.lost)});
}
const passed=shots.filter(s=>s.ok).length;console.log('Verified routes',passed,'of',shots.length);
fs.writeFileSync(path.join(dest,'traversal.json'),JSON.stringify({run,title,passed,shots,record,notes:'In-game Pioneer, sustained forward input. New approaches were tested separately. Two aligned ladder routes from 1.3 were repeated as controls. Each straight Walkway used the stock build hologram and was placed automatically.'},null,2));
const ffdir=process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13';
const ff=(...a)=>execFileSync(path.join(ffdir,'ffmpeg.exe'),['-hide_banner','-loglevel','error','-y',...a],{windowsHide:true});
const dir=path.join(logs,run+'-clips');fs.mkdirSync(dir,{recursive:true});
const font=String.raw`C\:/Windows/Fonts/segoeuib.ttf`;
let total=0,index='',chapters=';FFMETADATA1\n';
for(const s of shots){
 const f=path.join(raw,s.key+'.bgra'),n=fs.statSync(f).size/(960*540*4);
 assert(n>10&&Number.isInteger(n));
 const label=s.b+'    /    '+s.label, word=s.ok?'VERIFIED':'REVIEW';
 const clip=path.join(dir,s.key+'.mp4');
 if(!fs.existsSync(clip))ff('-f','rawvideo','-pixel_format','bgra','-video_size','960x540','-framerate','30','-i',f,'-vf',
  "pad=960:606:0:0:color=0x111b24,drawtext=fontfile='"+font+"':text='"+label+"':x=24:y=558:fontsize=21:fontcolor=0xfaf6ef,drawtext=fontfile='"+font+"':text='"+word+"':x=820:y=562:fontsize=16:fontcolor=0x"+(s.ok?'80e8dc':'ffbb75'),
  '-an','-c:v','libx264','-threads','4','-preset','veryfast','-pix_fmt','yuv420p','-crf','18',clip);
 index+="file '"+s.key+".mp4'\nduration "+(n/30).toFixed(7)+'\n';
 chapters+='[CHAPTER]\nTIMEBASE=1/30\nSTART='+total+'\nEND='+(total+n)+'\ntitle='+label+'\n';total+=n;
}
const film=path.join(dest,'Highwater Access.mp4'),meta=path.join(dir,'meta.txt'),files=path.join(dir,'list.txt');
fs.writeFileSync(files,index);fs.writeFileSync(meta,chapters);
ff('-f','concat','-safe','0','-i',files,'-f','ffmetadata','-i',meta,'-map','0:v','-map_chapters','1','-c','copy','-movflags','+faststart',film);
const info=JSON.parse(execFileSync(path.join(ffdir,'ffprobe.exe'),['-loglevel','error','-show_streams','-show_chapters','-of','json',film],{windowsHide:true}));
assert.equal(info.chapters.length,shots.length);
assert.equal(+info.streams[0].nb_frames,total);
ff('-xerror','-i',film,'-f','null','-');
assert.equal(passed,35);
