'use strict';
const fs=require('fs'),{schematics}=require('./catalog.cjs');
const cpp=fs.readFileSync(__dirname+'/../Source/Highwater/Private/WorksCatalog.cpp','utf8');
const trees=Array.from(cpp.matchAll(/->Layout\(TEXT\("([^"]+)"/g),m=>m[1]);
const X=x=>90+x*128,Y=(x,y)=>80+(y*2-x%2)*42;
let count=0,edges=0;
const charts=trees.map((name,i)=>{
 const nodes=schematics.filter(s=>s.tree===i);
 let paths='',boxes='';
 for(const n of nodes){
  count++;
  for(const parent of n.parent){
   const p=nodes.find(z=>z.id===parent);if(!p)continue;
   let {x,y}=p,points=[[X(x),Y(x,y)+42]];
   while(x!==n.x){y+=1-x%2;x+=Math.sign(n.x-x);points.push([X(x),Y(x,y)+42])}
   points.push([X(n.x),Y(n.x,n.y)]);edges++;
   paths+='<polyline points="'+points.join(' ')+'"/>';
  }
  const label=n.title.split(' '),lines=label.length===1?label:[label.slice(0,-1).join(' '),label.at(-1)];
  boxes+='<g transform="translate('+X(n.x)+' '+Y(n.x,n.y)+')"><title>'+n.text.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</title><rect x="-58" y="-21" width="116" height="42" rx="5" fill="'+(n.parent.some(id=>nodes.some(p=>p.id===id))?'#344654':'#a64c06')+'"/>'+lines.map((l,j)=>'<text y="'+(5+15*(j-(lines.length-1)/2))+'">'+l+'</text>').join('')+'</g>';
 }
 const lo=Math.min(...nodes.map(n=>X(n.x)))-80,hi=Math.max(...nodes.map(n=>X(n.x)))+80;
 return '<section><h2>'+name+'</h2><svg width="'+(hi-lo)+'" viewBox="'+lo+' 0 '+(hi-lo)+' '+(Math.max(...nodes.map(n=>Y(n.x,n.y)))+42)+'"><g fill="none" stroke="#86bdc5" stroke-width="5">'+paths+'</g>'+boxes+'</svg></section>';
});
if(trees.length!==9)throw Error('Missing research trees');
const output=process.argv[2]||'output';fs.mkdirSync(output,{recursive:true});fs.writeFileSync(output+'/Overtime-MAM.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Overtime · MAM</title><style>body{background:#10161c;color:#f4f6fa;font:16px system-ui;margin:3%}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,560px),1fr));gap:20px}section{background:#1b252d;padding:18px;text-align:center;border-radius:10px}svg{max-width:100%}text{fill:white;text-anchor:middle;font:600 13px system-ui}h2{color:#ffad61;font-size:18px;margin:4px}p{color:#becdd5}</style><h1>Overtime · MAM</h1><p>Orange marks the start of a branch. Lines show prerequisites within each tree. Hover for research details. This diagram uses the game coordinates.</p><main>'+charts.join('')+'</main>');
console.log(count,edges);

