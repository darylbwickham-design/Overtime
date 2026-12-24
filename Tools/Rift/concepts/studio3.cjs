const fs=require('fs'),path=require('path')
const {root,cache,read}=require('./bake.cjs')
const lib=path.join(root,'tmp/BroodReference/motion-tools/node_modules/three')
const dir=path.join(root,'output/Overtime-Dev/Rift-Studies')
const f=s=>read(path.join(__dirname,s))
const site=f('../site.cjs'),a=f('stage.js')
const cut=(src,from,to)=>{const i=src.indexOf(from),j=to?src.indexOf(to,i+1):src.length;if(i<0||j<i)throw Error(from+'/'+to);return src.slice(i,j)}
const kit='function workshop(T,mats){\n'+cut(site,' const {Group',' root.name=')+cut(site,' const get=',' function round(')+cut(site,' function band(',' function vents(').replace('});return part','});return part')+cut(site,' function skin(',' function iris(').replace('part(p,mesh,c','return part(p,mesh,c').replace('12,-angle/2','Math.max(4,Math.ceil(angle*13)),-angle/2').replace('let pts=', 'const b=Math.min(.04,(y1-y0)*.2,thick*.25);let pts=').replaceAll('.042','b').replaceAll('.043','b').replaceAll('.044','b')+'return {T,group,part,box,cyl,ball,hoop,beam,pipe,PI,band,skin,ramp,lerp}}\n'
const engine=[
 f('shaders.js').replace('c=env;', 'c+=env;'),cut(a,'const $=','async function data()').replace("['Vault','Tidal','Vector']","['Lance']").replaceAll('1024*24','1024*NUM_ROWS').replace('1024,24','1024,NUM_ROWS').replace('const matrices=', 'const NUM_ROWS=24;const matrices='),
 cut(a,'function batch(','function merge('),cut(a,'const m4=','// Telescoping load paths'),
 cut(a,'// Native beam','function pose('),cut(a,'function draw(').replace('const res=fast?1024:2048','const res=fast?1024:2048'),
 kit,...['cells.js','thrust.js','conduits.js','jacket.js','accelerator.js','gantry.js','works.js','docks.js','field.js','seams.js','contact.js','machine.js','pilot.js'].map(f)
].join('\n')
const version='Rift Studio III'
const payload=require('./payload.cjs')(cache)
const source=f('viewer.html').replaceAll('Rift Studio',version).replace(/<dt>1 \/ 2 \/ 3.*<\/dd>/,'<dt>1 / 2 / 3</dt><dd>Full view, lift drive or HUB fans</dd><dt>C</dt><dd>Follow the crane</dd>')
.replace('Switch concepts at any time to keep the current camera and playhead.', 'Choose Lift drive during phases 04–08 to follow the moving rack. Select HUB fans to inspect the impellers.')
.replace('Interactive Overtime Rift concepts','Lance · articulated Rift')
.replace('<div id="labels"></div>','')
.replace(/<section id="mixbox".*<\/section>/,'')
.replace('id="modes"></div>', 'id="modes"><span style="font:600 12px var(--mono);letter-spacing:2px;color:#ffbc67;padding:8px 18px">LANCE &nbsp; / &nbsp; 03</span></div>')
.replace('</style>', '#lenses{max-width:97%;overflow:auto}#lenses button{flex-shrink:0}#keysHint{display:none}@media(max-width:700px){#modes{display:none}}</style>')
.replace('/* DATA */',()=>['metadata','variants'].map(n=>'const '+n+'='+(n==='metadata'?JSON.stringify(payload.metadata):JSON.stringify({palette:JSON.parse(read(path.join(cache,n+'.json'))).palette}))).join('\n'))
.replace('/* VIEWER */',()=>engine)
.replace('<!-- PAYLOAD -->',()=>['three.core','three.module','native','clips'].map((n,i)=>'<script id="'+n+'" type="application/octet-stream">'+(i<2?fs.readFileSync(path.join(lib,'build',n+'.js')):payload[n]).toString('base64')+'</script>').join('\n'))
.replace('<!-- LICENSE -->',()=>'<!--\n'+read(path.join(lib,'LICENSE'))+'\n-->')
const filename=path.join(dir,version+'.html')
if(require.main===module){
 fs.writeFileSync(filename,source)
 console.log(filename,Math.round(source.length/1048576)+' MiB')
}
module.exports={engine,payload,lib,cache,root}
