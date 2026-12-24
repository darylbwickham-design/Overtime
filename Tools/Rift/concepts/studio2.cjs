const fs=require('fs'),path=require('path')
const {root,cache,read}=require('./bake.cjs')
const lib=path.join(root,'tmp/BroodReference/motion-tools/node_modules/three')
const dir=path.join(root,'output/Overtime-Dev/Rift-Studies')
const f=s=>read(path.join(__dirname,s))
const site=f('../site.cjs'),a=f('stage.js')
const cut=(src,from,to)=>{const i=src.indexOf(from),j=to?src.indexOf(to,i+1):src.length;if(i<0||j<i)throw Error(from+'/'+to);return src.slice(i,j)}
const kit='function workshop(T,mats){\n'+cut(site,' const {Group',' root.name=')+cut(site,' const get=',' function round(')+'return {T,group,part,box,cyl,ball,hoop,beam,pipe,PI,ramp,lerp}}\n'
const engine=[
 f('shaders.js').replace('c=env;', 'c+=env;'),cut(a,'const $=','async function data()').replace("['Vault','Tidal','Vector']","['Foundry','Helix','Lance']").replaceAll('1024*24','1024*NUM_ROWS').replace('1024,24','1024,NUM_ROWS').replace('const matrices=', 'const NUM_ROWS=24;const matrices='),
 cut(a,'function batch(','function merge('),cut(a,'const m4=','// Telescoping load paths'),
 cut(a,'// Native beam','function pose('),cut(a,'function draw('),
 kit,...['foundry.js','helix.js','lance.js','gantry.js','bearings.js','seams.js','stroke.js','assembly.js','controls.js'].map(f)
].join('\n')
const version='Rift Studio II'
const source=f('viewer.html').replaceAll('Rift Studio',version).replace('Vault, Tidal or Vector','Foundry, Helix or Lance')
.replace('/* DATA */',()=>['metadata','variants'].map(n=>'const '+n+'='+read(path.join(cache,n+'.json'))).join('\n'))
.replace('/* VIEWER */',()=>engine)
.replace('<!-- PAYLOAD -->',()=>['three.core','three.module','native','clips'].map((n,i)=>'<script id="'+n+'" type="application/octet-stream">'+fs.readFileSync(i<2?path.join(lib,'build',n+'.js'):path.join(cache,n+'.bin')).toString('base64')+'</script>').join('\n'))
.replace('<!-- LICENSE -->',()=>'<!--\n'+read(path.join(lib,'LICENSE'))+'\n-->')
const filename=path.join(dir,version+'.html')
fs.writeFileSync(filename,source)
console.log(filename,Math.round(source.length/1048576)+' MiB')
