'use strict';
// Screen the cooked game data in the test world. Only the BGRA frames from
// the test camera enter the plates. The catalogue icons are a separate bake.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{execFileSync}=require('child_process');
const {items,buildings}=require('./catalog.cjs'),geo=require('../Design/geometry.json');
const root=path.resolve(__dirname,'../../..'),dest=path.join(root,'output/Highwater-3.3.0'),photos=path.join(dest,'Inspection'),logs=path.join(root,'tmp/HWLogs');
const [pairs='Pairs33',parts='Trays33',belt='Belts33']=process.argv.slice(2);
const ffdir=process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13';
const cli=(app,args)=>execFileSync(path.join(ffdir,app+'.exe'),app==='ffprobe'?args:['-nostdin',...args],{windowsHide:true});
function capture(run,count){
 assert(/^\w+$/.test(run));
 const a=fs.readFileSync(path.join(logs,run+'-stdout.log'),'utf8');
 assert(a.includes('Highwater: 3.3.0')&&a.includes('-nosound')&&a.includes('-RenderOffScreen'));
 assert(!/LogHighwater: Error:|Fatal error:|Unhandled Exception| OK=0 /.test(a),run);
 assert.equal(+(a.match(/QA film complete (\d+) frames/)||[])[1],count,run);
 return a
}
function encode(run,f,out,w=1920,frames=1){
 const h=w*9/16,original=path.join(root,'tmp/HWPlay/Frames',run,f+'.bgra');
 assert.equal(fs.statSync(original).size,frames*w*h*4,f);
 const base=['-v','error','-xerror','-y','-f','rawvideo','-pixel_format','bgra','-video_size',w+'x'+h,'-framerate','30','-i',original,'-an','-threads','3','-frames:v',String(frames)];
 const jpg=['-q:v','2','-pix_fmt','yuvj444p','-update','1'];
 const movie=['-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart'];
 cli('ffmpeg',[...base,...(frames>1?movie:jpg),out]);
 if(frames>1){
  const [v]=JSON.parse(cli('ffprobe',['-v','error','-show_streams','-of','json',out])).streams;
  assert.equal(+v.nb_frames,frames);assert.equal(+v.duration,frames/30);
  cli('ffmpeg',['-v','error','-xerror','-i',out,'-f','null','-'])
 }
}
const id=i=>String(i).padStart(2,'0');
const n=items.length/4,m=items.filter(i=>!i.fluid).length;
assert(Number.isInteger(n));
const machines=capture(pairs,buildings.length),trays=capture(parts,n),conveyors=capture(belt,900);
assert(trays.includes('QA parts loaded='+items.length+'/'+items.length));
assert(conveyors.includes('QA belt lookup unique='+m+' indices='+m+' slots='+m+' known='+m+' chain='+m));
assert(conveyors.includes(' input=0 output='+m+'\n')||conveyors.includes(' input=0 output='+m+'\r'));
fs.mkdirSync(photos,{recursive:true});
const plates=[];
for(const [i,b] of buildings.entries()){
 const prefix='QA film recorded id='+id(i)+' model='+b.id+' vanilla=';
 const entry=machines.split(prefix)[1]?.split(' frames=1 high=')[0];assert(entry?.length<50);
 const image=id(i)+'-'+b.id;
 encode(pairs,image,path.join(photos,image+'.jpg'));
 plates.push({image,title:b.title+'  /  '+entry,group:0,names:[b.title,entry]});
}
let worst=0;
for(let i=0;i<n;i++){
 const image='Tray-'+id(i);
 assert(trays.includes('QA part row='+i+' slot=0 mesh=SM_IronPlate'));
 const names=['Iron Plate'];
 for(let j=0;j<4;j++){
  const item=items[i*4+j],key='P_'+item.id,box=geo[key];
  const prefix='QA part row='+i+' slot='+(j+1)+' mesh=SM_'+key+' ';
  const line=trays.split(prefix)[1]?.split('\n')[0],a=line?.match(/size=X=([0-9.]+) Y=([0-9.]+) Z=([0-9.]+)/);
  assert(a,'Descriptor or mesh missing for '+key);
  worst=Math.max(worst,...box.max.map((x,k)=>Math.abs(x-box.min[k]-Number(a[k+1]))));
  names.push(item.title);
 }
 encode(parts,image,path.join(photos,image+'.jpg'));
 plates.push({image,title:names.slice(1).join('  /  '),group:1,names});
}
console.log(plates.length,'views, largest bounds difference in cm',worst);
assert(worst<.15,'Part bounds outside tolerance');
encode(belt,'Conveyors',path.join(dest,'On the belts.mp4'),1280,900);
const audit={version:'3.3.0',machinePairs:buildings.length,trays:n,items:items.length,worstAxisCm:+worst.toFixed(4),solidProducts:m,received:m,lanes:6,plates};
fs.writeFileSync(path.join(dest,'inspection.json'),JSON.stringify(audit,null,2)+'\n');
fs.writeFileSync(path.join(dest,'Inspection.html'),fs.readFileSync(path.join(__dirname,'compare33.html'),'utf8').replace('/*PHOTOS*/',()=>JSON.stringify(plates).replace(/</g,'\\u003c')));
console.log('Verified all',m,'solid products, with a slot and conveyor chain entry for each.');
