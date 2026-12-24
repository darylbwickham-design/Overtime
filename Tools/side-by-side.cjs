'use strict';
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process'),assert=require('assert/strict');
const root=path.resolve(__dirname,'../../..'),dest=path.join(root,'output/Highwater-3.3.0');
const [run]=process.argv.slice(2);assert(/^(Blend|Belts)\d+$/.test(run));
const mix=run.startsWith('Blend'),raw=path.join(root,'tmp/HWPlay/Frames',run,mix?'12-Mixer.bgra':'Conveyors.bgra');
const log=fs.readFileSync(path.join(root,'tmp/HWLogs',run+'-stdout.log'),'utf8');
const count=Number(log.match(/QA film complete (\d+) frames/)?.[1]),w=mix?1440:1920,h=w*9/16;
assert(count&&fs.statSync(raw).size===count*w*h*4);
assert(!/LogHighwater: Error|Fatal error:|Unhandled Exception:/.test(log));
// Compare the empty and laden centre of every belt. Counters can pass
// while camera distance or bounds leave every part out of the movie.
function compareLanes(pathname){
 const fd=fs.openSync(pathname,'r'),frame=1920*1080*4;
 function read(n){let p=Buffer.alloc(frame);assert.equal(fs.readSync(fd,p,0,frame,n*frame),frame);return p;}
 const start=read(0),full=read(417);
 fs.closeSync(fd);
 return [150,280,425,580,750,936].map(y=>{
  let seen=0;
  for(let yy=y-45;yy<y+45;yy++)for(let x=540;x<1380;x++){
   const i=(yy*1920+x)*4;
   if(Math.abs(start[i]-full[i])+Math.abs(start[i+1]-full[i+1])+Math.abs(start[i+2]-full[i+2])>105)seen++;
  }
  return seen;
 });
}
let stats;
if(mix){
 const m=log.match(/QA film recorded id=12 model=Mixer vanilla=Blender frames=(\d+) high=(\d+) stock=(\d+)/);
 assert(m&&Number(m[1])===count&&Number(m[2])>0&&Number(m[3])>0);
 stats={frames:count,mixerProducing:+m[2],blenderProducing:+m[3],skippedAudioEvents:Number(log.match(/QA muted stock Blender components=\d+ audioEvents=(\d+)/)?.[1]),notes:'Single camera at 30 simulation fps. Both machines were primed. Their recipe durations differ. A test-only filter skipped Blender sound effects for this no-audio run.'};
}else{
 const series=[...log.matchAll(/QA belt time=(\d+) input=(\d+) output=(\d+)/g)].map(m=>({t:+m[1],source:+m[2],destination:+m[3]}));
 assert(series.at(-1).destination===98&&series.at(-1).source===0);
 assert.equal(count,780);assert(!log.includes(' OK=0 '));
 assert(log.includes('QA belt lookup unique=95 indices=95 slots=95 known=95 chain=95'));
 assert(log.includes('LogConveyorItemSubSystem: Initialized 312 conveyor items'));
 const changedPixels=compareLanes(raw);assert(changedPixels.every(n=>n>8000));
 stats={run,frames:count,series,changedPixels,notes:'Six Mk.1 conveyor belts between pairs of storage containers. There is one of each solid and four vanilla Iron Plates in the input. Total delivered counts are measured at the receiving containers.'};
}
const ffd=process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13';
const font="C\\:/Windows/Fonts/segoeuib.ttf";
const file=path.join(dest,mix?'Mixer and Blender.mp4':'Highwater Conveyors.mp4');
const left=mix?'HIGHWATER     /     Industrial Mixer':'HIGHWATER     /     94 solid parts     +     4 vanilla Iron Plates';
const right=mix?'SATISFACTORY     /     Blender':'6 × Conveyor Belt Mk.1';
const filter='pad='+w+':'+(h+82)+':0:0:color=0x101c24,drawtext=fontfile=\''+font+'\':text=\''+left+'\':fontsize=25:fontcolor=0xffbc67:x=30:y='+ (h+24)+',drawtext=fontfile=\''+font+'\':text=\''+right+'\':fontsize=25:fontcolor=0x82ebe2:x=w-text_w-30:y='+(h+24);
const ff=(...args)=>execFileSync(path.join(ffd,'ffmpeg.exe'),['-y','-loglevel','error',...args],{windowsHide:true});
ff('-f','rawvideo','-pixel_format','bgra','-video_size',w+'x'+h,'-framerate','30','-i',raw,'-vf',filter,'-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',file);
ff('-xerror','-i',file,'-f','null','-');
const meta=JSON.parse(execFileSync(path.join(ffd,'ffprobe.exe'),['-loglevel','error','-show_streams','-of','json',file],{windowsHide:true}));assert.equal(+meta.streams[0].nb_frames,count);
fs.writeFileSync(path.join(dest,mix?'mixer.json':'belts.json'),JSON.stringify(stats,null,2));
console.log(run,count,'frames verified');
