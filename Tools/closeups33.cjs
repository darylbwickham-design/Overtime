'use strict';
// Same simulation instants and framing. Retain 1:1 pixels in the new column.
const {execFileSync}=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'../../..'),base=path.join(root,'output/Highwater-3.2.0'),dest=path.join(root,'output/Highwater-3.3.0');
const ff=path.join(process.env.FFMPEG_BIN||'C:/Program Files/Tracktion/Waveform 13','ffmpeg.exe');
const views=[
 ['Mixer',60,396,150],
 ['Washdeck',54,8,220],
 ['Rollstand',48,140,202],
 ['Angles/Gantry',60,636,8]
];
const flags=['-v','error','-xerror','-nostdin','-y'],g=[],out=[];
const ink='0x14262a',font="C\\:/Windows/Fonts/segoeuib.ttf";
const write=(caption,x,c)=>"drawtext=fontfile='"+font+"':text='"+caption+"':fontcolor=0x"+c+":fontsize=29:x="+x+":y=24";
for(const [key,t,x,y] of views){
 for(const [j,folder] of [base,dest].entries()){
  flags.push('-threads','2','-i',path.join(folder,'Cycles',key+'.mp4'));
  const scale=[1,1.5][j],idx=out.length;
  const rect=[640,288,x,y].map(n=>n*scale).join(':');
  g.push('['+idx+":v]select='eq(n,"+t+")',setpts=PTS-STARTPTS,crop="+rect+',scale=960:432:flags=lanczos,setsar=1[f'+idx+']');
  out.push('[f'+idx+']');
 }
}
const layout=out.map((a,i)=>((i%2)*966)+'_'+(Math.floor(i/2)*438)).join('|');
g.push(out.join('')+'xstack=inputs='+out.length+':layout='+layout+':fill='+ink+',pad=iw:ih+86:0:74:color='+ink+','+
 write('HIGHWATER   /   3.2     ·     720p',26,'e2e7dd')+','+write('HIGHWATER   /   3.3     ·     1080p',992,'ffb75f')+'[page]');
execFileSync(ff,[...flags,'-filter_complex_threads','3','-filter_complex',g.join(';'),'-map','[page]','-frames:v','1','-threads','2','-update','1',path.join(dest,'Close-ups.png')],{windowsHide:true});
