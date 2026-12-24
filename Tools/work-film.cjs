'use strict';
// One unretimed manufacturing pass per machine, with inventory-backed chapters.
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{execFileSync}=require('child_process');
const {buildings,recipes,items,fluids}=require('./catalog.cjs');
const root=path.resolve(__dirname,'../../..'),logs=path.join(root,'tmp/HWLogs'),dest=path.join(root,'output/Highwater-1.4.0');
const runs=process.argv.slice(2);
if(!runs.length||runs.some(name=>!/^Work\d+$/.test(name)))throw Error('Pass the capture names in order');
const clips=path.join(logs,'film-'+runs.join('-'));fs.mkdirSync(clips,{recursive:true});
const full=new Map(),shots=[];
const ffdir=process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13';
function tool(app,args){return execFileSync(path.join(ffdir,app+'.exe'),['-loglevel','error',...args],{windowsHide:true,encoding:'utf8',stdio:['ignore','pipe','pipe']})}
const ff=(...args)=>tool('ffmpeg',['-y',...args]);
const pad=x=>String(x).padStart(2,'0');
const label=k=>items.find(q=>q.n===k)?.title||require('./labels.cjs').name(k);
const bill=o=>Object.entries(o).map(([key,v])=>v+(fluids.includes(key)?' m³ ':' × ')+label(key)).join('  +  ');
const font=String.raw`C\:/Windows/Fonts/segoeuib.ttf`;
function verify(file,frames,count=0){
 const data=JSON.parse(tool('ffprobe',['-show_streams','-show_chapters','-of','json',file])),v=data.streams.find(s=>s.codec_type==='video');
 assert.equal(+v.nb_frames,frames);assert(Math.abs(+v.duration-frames/30)<.005);assert(!data.streams.some(s=>s.codec_type==='audio'));
 assert.equal(v.codec_name,'h264');assert.equal(data.chapters.length,count)
}
for(const run of runs){
 const data=fs.readFileSync(path.join(logs,run+'-stdout.log'),'utf8');
 for(const m of data.matchAll(/QA film recorded id=(\d+) model=(\w+) vanilla=None frames=(\d+) high=(\d+) stock=0/g)){
  const [,id,kind,f,on]=m,b=buildings[+id],frames=+f;
  assert.equal(kind,b.id);
  const recipeRows=[...data.matchAll(/QA film work id=(\d+) recipe=HWMake(\w+) frame=(\d+) producing=(\d) progress=([\d.]+) cycle=([\d.]+) wraps=(\d+)/g)].filter(a=>a[1]===id);
  const r=recipes.find(r=>r.id===recipeRows[0]?.[2]);
  const productRows=[...data.matchAll(/QA film product id=(\d+) frame=(\d+) item=(\w+) stored=(\d+) batch=(\d+)/g)].filter(a=>a[1]===id);
  const finish=recipeRows.find(x=>+x[7]>0);
  const proof=productRows.filter(x=>+x[4]>=+x[5]&&+x[5]>0&&+x[2]>0);
  const file=path.join(root,'tmp/HWPlay/Frames',run,id+'-'+kind+'.bgra');
  if(!finish||!r||new Set(proof.map(x=>x[3])).size!==Object.keys(r.o).length||fs.statSync(file).size!==frames*1440*810*4){
   console.warn('Incomplete',id,run,recipeRows.length,proof.length);continue;
  }
  assert.equal(r.machine,b.n);assert(recipeRows.every(x=>x[2]===r.id&&Math.abs(Number(x[6])-r.s)<.02));
  const progress=recipeRows.map(row=>({frame:+row[3],progress:+row[5],producing:!!+row[4],completed:+row[7]}));
  const products=productRows.map(row=>({frame:+row[2],item:row[3],stored:+row[4],amountPerCraft:+row[5]}));
  // Confirm the sampled production clock and compare both sides of the
  // completion frame to the recipe. A preloaded inventory cannot pass.
  assert.equal(+on,frames);
  assert.equal(+finish[3],r.s*30);
  for(const p of progress){
   assert(p.producing);
   assert(Math.abs(p.progress+p.completed-p.frame/(30*r.s))<.006);
  }
  for(const [key,amount] of Object.entries(r.o)){
   const item=items.find(x=>x.n===key);
   assert(item?.id);
   const expected=amount*(item.fluid?1000:1), rows=products.filter(x=>x.item==='HWPart'+item.id);
   assert(rows.some(x=>x.frame===0&&x.stored===0));
   assert(rows.some(x=>x.frame===+finish[3]&&x.amountPerCraft===expected&&x.stored===expected));
   assert(!rows.some(x=>x.frame<+finish[3]&&x.stored!==0));
  }
  full.set(+id,{file,id,run,model:kind,machine:b.title,recipe:r.title,duration:r.s,inputs:bill(r.i),outputs:bill(r.o),frames,active:+on,completeFrame:+finish[3],progress,products});
 }
}
let cursor=0;
for(const [id,a] of [...full.entries()].sort(([a],[b])=>a-b)){
 const {file,...row}=a;
 const args=['-f','rawvideo','-pixel_format','bgra','-video_size','1440x810','-framerate','30','-i',file,'-an'];
 const text=(title,x,y,size,col)=>`drawtext=fontfile='${font}':text='${title}':x=${x}:y=${y}:fontsize=${size}:fontcolor=0x${col}`;
 const filter=[`color=c=0x67dbd5:s=1440x6:r=30[fill];[in]pad=1440:922:0:0:color=0x111b24,drawbox=x=0:y=810:w=1440:h=6:color=0x35505e:t=fill[base];[base][fill]overlay=x='min(0,1440*(n-1)/${a.completeFrame}-1440)':y=810:shortest=1`,
 text('HIGHWATER     /     '+pad(id+1)+'      ·      '+a.duration+' s',32,836,18,'ffbb75'),text(a.machine,32,864,30,'faf6ef'),
 text(a.inputs,518,834,Math.min(20,Math.floor(1460/a.inputs.length)),'b2c5d1'),text('→   '+a.outputs,516,865,Math.min(29,Math.floor(1400/a.outputs.length)),'80e8dc')].join(',');
 const filename=path.join(clips,a.id+'-'+a.run+'-meter.mp4');
 if(!fs.existsSync(filename))ff(...args,'-vf',filter,'-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',filename);
 verify(filename,a.frames);
 console.log(a.id,a.machine,a.recipe,a.frames,'completion',a.completeFrame);
 shots.push({...row,start:cursor});cursor+=a.frames;
}
if(process.env.HW_PARTIAL)process.exit(0);
assert.equal(shots.length,17);
const file=path.join(dest,'Highwater Production.mp4'),meta=path.join(clips,'chapters.txt'),list=path.join(clips,'list.txt');
fs.writeFileSync(list,shots.map(s=>`file '${s.id}-${s.run}-meter.mp4'\nduration ${(s.frames/30).toFixed(7)}\n`).join(''));
fs.writeFileSync(meta,';FFMETADATA1\n'+shots.map(s=>`[CHAPTER]\nTIMEBASE=1/30\nSTART=${s.start}\nEND=${s.start+s.frames}\ntitle=${s.machine} / ${s.recipe}\n`).join(''));
ff('-f','concat','-safe','0','-i',list,'-f','ffmetadata','-i',meta,'-map','0:v','-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',file);
verify(file,cursor,17);
ff('-xerror','-i',file,'-f','null','-');
fs.writeFileSync(path.join(dest,'production.json'),JSON.stringify({version:'1.4.0',fps:30,frames:cursor,description:'Isolated Steam test world. Each chapter uses one actual production recipe. The HUD below the image gives nominal quantities. The blue bar runs from the first frame to the verified inventory update. Stored fluids use internal thousandths of a cubic metre. The camera and automatic ingredient supply are test code.',shots},null,2));
console.log('Verified',cursor,'frames, 17 completed recipes.');
