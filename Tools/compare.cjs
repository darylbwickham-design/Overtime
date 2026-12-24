// Postprocess the offscreen test run. Native frames keep their original framing and cadence.
// node compare.cjs Compare03 [limit] or node compare.cjs Climb03
const fs=require('fs'), path=require('path'), {execFileSync}=require('child_process');
const {buildings}=require('./catalog.cjs');
const [run,limit='19',...continuations]=process.argv.slice(2);
if(continuations.some(k=>!/^Compare\d+$/.test(k)))throw Error('Invalid continuation');
if(!/^(Compare|Climb)\d+$/.test(run))throw Error('Pass an existing test run');
const walk=run.startsWith('Climb'), width=walk?1440:1600, h=width*9/16;
const root=path.resolve(__dirname,'../../..'),tmp=path.join(root,'tmp'), out=path.join(root,'output','Highwater-1.2.0-InGame');
const raw=path.join(tmp,'HWPlay/Frames',run), logs=path.join(tmp,'HWLogs'),clips=path.join(logs,run+'-clips');
const target=process.env.HW_REHEARSAL?clips:out, images=path.join(target,'Frames');
for(const folder of [clips,images])fs.mkdirSync(folder,{recursive:true});
const ffdir=process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13';
function exe(app,args){try{return execFileSync(path.join(ffdir,app+'.exe'),['-loglevel','error',...args],{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','pipe']});}catch(e){throw Error(e.stderr||e.message)}}
const ff=(...args)=>exe('ffmpeg',['-y',...args]);
const pad=i=>String(i).padStart(2,'0');
const log=fs.readFileSync(path.join(logs,run+'-stdout.log'),'utf8');
const sessions=[{name:run,text:log},...continuations.map(name=>({name,text:fs.readFileSync(path.join(logs,name+'-stdout.log'),'utf8')}))];
const font=String.raw`C\:/Windows/Fonts/segoeuib.ttf`;
const txt=(value,x,y,size,c='edf2f6')=>`drawtext=fontfile='${font}':text='${value}':fontsize=${size}:x=${x}:y=${h+y}:fontcolor=0x${c}`;
function bar(id,left,right,mark1,mark2){
 const n=width/2;
 return [`pad=${width}:${h+100}:0:0:color=0x101921`,
 `drawbox=x=0:y=${h}:w=${n}:h=4:color=0xffaa4d:t=fill`,
 `drawbox=x=${n}:y=${h}:w=${n}:h=4:color=0x58cac8:t=fill`,
 txt(mark1||`HIGHWATER     /     ${pad(id+1)}`,36,18,18,'ffb764'),txt(left,36,45,32),
 txt(mark2||'SATISFACTORY     /     VANILLA',n+36,18,18,'75dcdb'),txt(right,n+36,45,32)].join(',');
}
function probe(file,frames,chapters=0){
 const data=JSON.parse(exe('ffprobe',['-of','json','-show_streams','-show_chapters',file]));
 const s=data.streams[0];
 if(data.streams.some(v=>!['video','data'].includes(v.codec_type))||data.streams.filter(v=>v.codec_type==='video').length!==1||s.codec_name!=='h264'||s.pix_fmt!=='yuv420p'||s.width!==width||s.height!==h+100||Number(s.nb_frames)!==frames||data.chapters.length!==chapters||Math.abs(s.duration-frames/30)>.01)throw Error('Invalid encode '+file+JSON.stringify(data).slice(0,700));
}
const files=fs.readdirSync(raw).filter(f=>f.endsWith('.bgra'));
const segments=[];
for(const [id,b] of buildings.entries()){
 if(id>=Number(limit))break;
 if(process.env.HW_PREPARE&&id<Number(process.env.HW_PREPARE))continue;
 const models=walk?files.filter(f=>f.endsWith('-HWPlant'+b.id+'.bgra')).sort():[pad(id)+'-'+b.id+'.bgra'];
 for(const file of models){
  const origin=walk?sessions[0]:sessions.find(item=>item.text.includes('QA film recorded id='+pad(id)+' model='+b.id+' '));
  if(!origin&&process.env.HW_ARCHIVE){
   const prior=process.env.HW_ARCHIVE;
   if(!/^Compare\d+$/.test(prior))throw Error('Invalid archive');
   const prev=path.join(logs,prior+'-clips'),saved=JSON.parse(fs.readFileSync(path.join(prev,'comparisons.json'),'utf8'));
   const piece=saved.segments[id],key=path.parse(file).name;
   if(piece.key!==key||piece.high!==piece.frames||piece.stock<=0)throw Error('Missing complete archived clip');
   probe(path.join(prev,key+'.mp4'),piece.frames);
   fs.copyFileSync(path.join(prev,key+'.mp4'),path.join(clips,key+'.mp4'));
   fs.copyFileSync(path.join(prev,'Frames',key+'.jpg'),path.join(images,key+'.jpg'));
   segments.push({...piece,start:segments.reduce((n,k)=>n+k.frames,0),session:prior});
   console.log('Archived clip',key,prior,piece.stock,piece.frames);
   continue;
  }
  if(!origin)throw Error('No completed shot for '+file);
  const input=path.join(tmp,'HWPlay/Frames',origin.name,file), size=fs.statSync(input).size, frames=size/(width*h*4);
  if(!Number.isInteger(frames)||!frames)throw Error(file+' truncated');
  const key=path.parse(file).name;
  let right,mark1,mark2,meta={};
  if(walk){
   const [type,tier]=file.split('-');
   const action=type==='Hold'?'Hold forward through crest':type==='Span'?'Cross from a straight walkway':tier==='1'?'Climb to upper platform':'Climb to service deck';
   mark1='PIONEER VIEW     /     '+pad(id+1);
   mark2=type==='Hold'?'CONTINUOUS INPUT     /     UPPER LADDER':type==='Span'?'VANILLA WALKWAY     /     4 M':'NATIVE LADDER     /     '+(tier==='1'?'UPPER':'LOWER');
   right=action;meta={type,tier:+tier};
  }else{
   const match=origin.text.match(new RegExp(`recorded id=${pad(id)} model=${b.id} vanilla=(.+?) frames=(\\d+) high=(\\d+) stock=(\\d+)`));
   if(!match||(!process.env.HW_REHEARSAL&&+match[2]!==frames))throw Error('Recording incomplete for '+key);
   right=match[1];meta={session:origin.name,high:+match[3],stock:+match[4]};
   if(!process.env.HW_REHEARSAL&&(meta.high!==frames||!meta.stock))throw Error('Inactive ticks '+key);
   if(meta.stock!==frames)console.warn(key,'reference active',meta.stock,'of',frames);
   if(id>=17)mark2='SATISFACTORY     /     SCALE REFERENCE';
  }
  const filter=bar(id,b.title,right,mark1,mark2);
  const outFile=path.join(clips,key+'.mp4');
  const args=['-f','rawvideo','-pixel_format','bgra','-video_size',width+'x'+h,'-framerate','30','-i',input,'-an'];
  const picture=key+'.jpg';
  if(!walk&&!fs.existsSync(path.join(images,picture)))ff(...args,'-vf',filter,'-frames:v','1','-q:v','2',path.join(images,picture));
  if(!fs.existsSync(outFile))ff(...args,'-vf',filter,'-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',outFile);
  probe(outFile,frames);
  const start=segments.reduce((n,k)=>n+k.frames,0);
  segments.push({id,key,name:b.title,reference:right,start,frames,...meta});
  console.log(key,frames);
 }
}
if(+limit===19&&!process.env.HW_PREPARE){
 const total=segments.reduce((n,k)=>n+k.frames,0);
 if(segments.length!==(walk?37:19))throw Error('Missing shots');
 const last=sessions.at(-1);
 const recorded=segments.filter(s=>walk||s.session===last.name).reduce((n,s)=>n+s.frames,0);
 if(!last.text.includes('QA film complete '+recorded+' frames'))throw Error('Unverified final session');
 const video='Highwater '+(walk?'Access':'Comparison')+'.mp4';
 const chunks=path.join(clips,'clips.txt'), meta=path.join(clips,'chapter.txt');
 fs.writeFileSync(chunks,segments.map(s=>`file '${s.key}.mp4'\nduration ${(s.frames/30).toFixed(7)}\n`).join(''));
 fs.writeFileSync(meta,';FFMETADATA1\n'+segments.map(s=>`[CHAPTER]\nTIMEBASE=1/30\nSTART=${s.start}\nEND=${s.start+s.frames}\ntitle=${s.name} / ${s.reference}\n`).join(''));
 const dest=path.join(target,video);
 ff('-f','concat','-safe','0','-i',chunks,'-f','ffmetadata','-i',meta,'-map','0:v','-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',dest);
 probe(dest,total,segments.length);
 ff('-xerror','-i',dest,'-f','null','-');
 fs.writeFileSync(path.join(target,walk?'access.json':'comparisons.json'),JSON.stringify({run:[...new Set(segments.map(s=>s.session||run))].join(" + "),video,frames:total,fps:30,segments},null,2));
 console.log('Verified',dest,total);
}
