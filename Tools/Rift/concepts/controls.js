const icons={
 play:'M6 4l13 8-13 8Z',pause:'M7 5v14M17 5v14',prev:'M5 5v14M19 5l-10 7 10 7Z',next:'M19 5v14M5 5l10 7-10 7Z',
 pulse:'M14 2L4 14h7l-1 8 10-12h-7Z',replay:'M4 4v6h6M4 10a8 8 0 1 1 1 7',help:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2M12 17v.1',
 light:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',snap:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 solo:'M6 18L18 6m-9 0h9v9',compare:'M2 5h20v14H2ZM9 5v14m6 0V5',mix:'M4 7h6m4 0h6M4 17h11m4 0h1M10 4h4v6h-4ZM15 14h4v6h-4Z'
}
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[n]+'"/></svg>'
const toggle=(el,b)=>el.setAttribute('aria-pressed',String(b))
const phases=['Outpost','Receiver','Coupler','Relay','Supports','Induction','Power','Cooling','Aperture']
const labels=['Landing platform','Signal receiver','First coupling','Relay array','Load transfer','Induction core','Power tunnels','Cooling banks','Focusing crown']
const lensNames=['Full view','Receiver','Power tunnels','Cooling','Crown','Crane','Dock']
const brief=['Side-loading cannon','Segmented accelerator','Split launch rails']
const durations=[0,22,22,22,30,30,40,40,46]
const modeNames=['Compare','Foundry','Helix','Lance','Mix']
const stageH=[12,5,7,10,16,34,96,175,320]
let mode=0,level=8,elapsed=46,direction=1,playing=false,auto=false,lens=0,angle=.54,elev=.196,zoom=1,dy=0,dx=0,night=false
let prevTS=0,needs=true,activeUntil=0,pulseAt=-1e9,quiet=true,revision=0
let mix=[0,0,1,2]
try{const pref=JSON.parse(localStorage.getItem('rift-mix-v2'));if(pref?.length===4&&pref.every(n=>[0,1,2].includes(n)))mix=pref}catch{}
const letters='ABC'
const frameTitles=['Receiver','Power tunnels','Cooling banks','Emitter & crown']
const duration=()=>durations[level]
const dirty=(motion=false)=>{needs=true;if(motion)activeUntil=performance.now()+190}
const button=(target,html,fn,title='')=>{
 const el=document.createElement('button');el.innerHTML=html;el.onclick=fn;el.title=title;$(target).append(el);return el
}
const info=s=>{clearTimeout(info.t);$('notice').hidden=false;$('notice').textContent=s;info.t=setTimeout(()=>$('notice').hidden=true,1600)}
function updateModes(){
 for(let i=0;i<5;i++)toggle($('modes').children[i],i===mode)
 $('mixbox').hidden=mode!==4
 $('labels').replaceChildren()
 for(const v of (mode===0?[0,1,2]:[mode-1])){
  const el=document.createElement('div');el.className='panel'
  const b=document.createElement('button');b.className='nameplate'
  b.style.setProperty('--accent',colors[v]||'#ddd')
  b.innerHTML='<b>'+(letters[v]||'+')+'</b><div><em>'+(names[v]||'My Rift')+'</em><small>'+(brief[v]||'Choose each section')+'</small></div>'+(mode===0?icon('solo'):'')
  b.title=mode===0?'Inspect '+names[v]:'Compare all three'
  b.onclick=()=>changeMode(mode===0?v+1:0)
  el.append(b);$('labels').append(el)
 }
 dirty()
}
function changeMode(n){mode=n;updateModes()}
function choices(){
 $('choices').replaceChildren()
 for(const [i,title] of frameTitles.entries()){
  const p=document.createElement('p');p.textContent=title
  const row=document.createElement('div');row.className='cluster'
  $('choices').append(p,row)
  for(let a=0;a<3;a++){
   const b=document.createElement('button');row.append(b);b.textContent=letters[a]
   b.title=title+' · '+names[a];b.setAttribute('aria-label',b.title);b.style.setProperty('--c',colors[a]);toggle(b,mix[i]===a)
   b.onclick=()=>{mix[i]=a;try{localStorage.setItem('rift-mix-v2',JSON.stringify(mix))}catch{}choices();if(!playing&&level>=[1,6,7,8][i])focus(i+1);dirty()}
  }
 }
}
function update(){
 $('play').innerHTML=icon(playing?'pause':'play')
 $('phase').textContent='Phase 0'+level+' / 08'
 $('current').textContent=labels[level]
 for(const [i,b] of [...$('stages').children].entries())toggle(b,i===level)
 for(const [i,b] of [...$('lenses').children].entries()){toggle(b,i===lens);b.disabled=level<[0,1,6,7,8,0,0][i]}
 toggle($('run'),auto);toggle($('light'),night)
 $('scrub').disabled=!level
 updateTime();dirty()
}
function updateTime(){
 const t=duration()?elapsed/duration():0
 $('scrub').value=t*10000;$('scrub').style.setProperty('--p',t*100+'%')
 $('stamp').textContent=elapsed.toFixed(1)+' / '+duration()+'s'
}
function focus(n=0){
 lens=n;angle=[.52,.47,.38,.49,.52,-1.67,3.11][lens];elev=[.19,.26,.11,.07,.18,.235,.29][lens]
 zoom=1;dx=dy=0;update()
}
function jump(n){
 level=clamp(n,0,8);elapsed=duration();auto=playing=false;direction=1;focus()
}
function replay(){
 if(!level)level=1
 auto=false;elapsed=0;direction=1;playing=true;update()
}
function step(d){
 auto=false
 if(d===1){
  if(elapsed>=duration()-.001||!level){
   if(level===8)return
   level++;elapsed=0
  }
 }else{
  if(!level)return
  if(elapsed<=.001){level--;elapsed=duration()}
  if(level===8)elapsed=Math.min(elapsed,40)
 }
 playing=!!level;direction=d
 if(lens&&level<[0,1,6,7,8,0,0][lens])focus()
 update()
}
function play(){
 if(!playing&&direction===1&&elapsed>=duration()-.001){
  if(level===8)replay()
  else step(1)
  return
 }
 playing=!playing;update()
}
function run(){level=1;elapsed=0;auto=playing=true;direction=1;focus()}
function scrub(x){
 playing=auto=false;direction=1
 elapsed=clamp(x,0,duration());update();dirty(true)
}
function pulse(){pulseAt=performance.now();dirty()}
function bind(){
 for(const k of ['prev','next','replay','pulse','help','light','full','snap','play']){
  $(k).innerHTML=icon(k);$(k).setAttribute('aria-label',$(k).title)
 }
 for(const [i,s] of modeNames.entries())button('modes',(i===0?icon('compare'):i===4?icon('mix'):'')+s,()=>changeMode(i))
 for(const [i,s] of phases.entries())button('stages','<b>0'+i+'</b><span>'+s+'</span>',()=>jump(i),'Show completed '+labels[i])
 for(const [i,s] of lensNames.entries())button('lenses',s,()=>focus(i))
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('play').onclick=play
 $('replay').onclick=replay;$('pulse').onclick=pulse;$('run').onclick=run
 $('scrub').oninput=e=>scrub(Number(e.target.value)*duration()/10000)
 $('help').onclick=()=>$('guide').showModal()
 $('light').onclick=()=>{night=!night;update()}
 $('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else try{await document.documentElement.requestFullscreen()}catch{info('Use the browser fullscreen control')}}
 $('copy').onclick=async()=>{
  const msg='My Rift — '+frameTitles.map((s,i)=>s+' '+letters[mix[i]]+' ('+names[mix[i]]+')').join(' · ')
  try{await navigator.clipboard.writeText(msg);info('Choices copied')}catch{window.prompt('Your combination',msg)}
 }
 $('snap').onclick=()=>{
  render(false)
  const save=document.createElement('a');save.download='Rift-'+modeNames[mode]+'-'+level+'-'+Math.round(elapsed*10)+'.png';save.href=canvas.toDataURL('image/png');save.click()
 }
 window.addEventListener('keydown',e=>{
  if($('guide').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.target.tagName==='SELECT'&&e.code.startsWith('Arrow'))return
  const actions={Space:play,Home:()=>jump(0),End:pulse,F10:run,Insert:replay,PageDown:()=>step(-1),PageUp:()=>step(1),KeyL:()=>$('light').click(),KeyR:()=>focus(),KeyC:()=>changeMode(0),KeyM:()=>changeMode(4),Digit1:()=>changeMode(1),Digit2:()=>changeMode(2),Digit3:()=>changeMode(3),ArrowLeft:()=>scrub(elapsed-.1),ArrowRight:()=>scrub(elapsed+.1),Slash:()=>$('guide').showModal()}
  if(actions[e.code]){e.preventDefault();if(!e.repeat||e.code.startsWith('Arrow'))actions[e.code]()}
 })
 const pointers=new Map()
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);document.activeElement?.blur()}
 canvas.onpointermove=e=>{
  const old=pointers.get(e.pointerId);if(!old)return
  const deltaX=e.clientX-old[0],deltaY=e.clientY-old[1]
  if(pointers.size===2){
   const other=[...pointers.values()].find(p=>p!==old)
   zoom=clamp(zoom*Math.hypot(old[0]-other[0],old[1]-other[1])/Math.max(1,Math.hypot(e.clientX-other[0],e.clientY-other[1])),.018,4)
  }else if(e.buttons===2||e.shiftKey||e.buttons===4){
   dx-=deltaX*lastSpan/canvas.clientHeight;dy+=deltaY*lastSpan/canvas.clientHeight
  }else{angle-=deltaX*.006;elev=clamp(elev+deltaY*.005,-1.25,1.5)}
  pointers.set(e.pointerId,[e.clientX,e.clientY]);dirty(true)
 }
 canvas.onpointerup=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0011),.018,4);dirty(true)}
 canvas.ondblclick=()=>focus()
 window.onresize=()=>dirty(true)
 choices();updateModes();update()
}
let lastSpan=0
const target=new T.Vector3()
function camera(aspect,stage,t){
 const top=stageH[stage],last=stageH[Math.max(0,stage-1)]
 const blend=stage&&level===stage?ramp(t,.015,stage>=6?.94:.84):1
 const rise=stage<=1?top:lerp(last,top,blend)
 const wide=Math.max(1,.62/aspect)
 
 // Interpolate the actual framing, including the start and end of the hatch release.
 const field=i=>Math.max([81,14,16,20,28,56,159,283,460][i],[104,21,21,23,26,45,95,109,186][i]/aspect)
 const path=stage===1?ramp(t,0,.32):stage===6?ramp(t,.02,.452):stage===7?ramp(t,.0,.225):stage===8?ramp(t,.005,.435):stage===5?ramp(t,.015,.463):ramp(t,0,.72)
 let span=lerp(field(Math.max(0,stage-1)),field(stage),path)
 let height=lerp(stage<=1?2:last*.50,stage===0?2:top*.50,path)
 if(lens===1){height=stage>=5?17:rise*.48;span=stage>=5?50:Math.max(15,rise*1.53+2,21/aspect)}
 if(lens===2){height=level===6?lerp(34,65,ramp(t,0,.46)):65;span=98}
 if(lens===3){height=level===7?lerp(96,135,ramp(t,0,.22)):135;span=110}
 if(lens===4){height=level===7?lerp(96,170,ramp(t,.05,.6)):lerp(170,247,ramp(t,0,.48));span=level===7?77:Math.max(191,183/aspect)}
 if(level>stage&&lens>=2&&lens<5){height=lens===2?(level===6?34:65):lens===3?(level===7?96:143.5):level===7?96:170}
 if(lens&&lens!==4)span*=wide
 const service=ramp(phaseNow,1.52,4.6)*(1-ramp(phaseNow,5,5.96))
 let dock
 if(lens===5){span=Math.max(18+14*service,17/aspect);height=7.5+6.3*service}
 if(lens===6){dock=rigPoint('Socket3');height=dock[1];span=Math.max(15,18/aspect)}
 span*=zoom
 const tilt=lens?elev:clamp(elev+.302*(1-ramp(phaseNow,3,6)),-1.25,1.5)
 const dist=span*.5/Math.tan(16*PI/180),ca=Math.cos(angle),sa=Math.sin(angle)
 if(!lens)height+=.012*span
 target.set(dx*ca,height+dy,-dx*sa)
 if(lens===5)target.add(new T.Vector3(-10.9,0,3.3))
 if(lens===6)target.add(new T.Vector3(dock[0],0,dock[2]))
 if(mode===4)target.addScaledVector(new T.Vector3(ca,0,-sa),-span*.115)
 view.position.set(sa*Math.cos(tilt)*dist,Math.sin(tilt)*dist,ca*Math.cos(tilt)*dist).add(target)
 view.near=Math.max(.028,dist*.05);view.far=dist+880
 view.aspect=aspect;view.lookAt(target);view.updateProjectionMatrix();view.updateMatrixWorld()
 sunCam.position.copy(target).addScaledVector(light,620)
 const range=Math.max(8,span*.72)
 sunCam.left=sunCam.bottom=-range;sunCam.right=sunCam.top=range
 sunCam.lookAt(target);sunCam.updateProjectionMatrix();sunCam.updateMatrixWorld()
 sunVP.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)
 uniforms.span.value=lastSpan=span
}
function render(fast){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const mult=Math.min(devicePixelRatio||1,1.65,2600/w)
 const W=Math.round(w*mult),H=Math.round(h*mult)
 if(W!==canvas.width||H!==canvas.height)renderer.setSize(W,H,false)
 const n=mode===0?3:1,opening=!!level&&elapsed<4
 const actual=opening?level-1:level
 const f=opening?elapsed/4:level?(elapsed-4)/(duration()-4):1
 const pulseStrength=ramp(performance.now()-pulseAt,0,1450)*(1-ramp(performance.now()-pulseAt,1450,2950))
 uniforms.clockT.value=elapsed
 pose(actual,f,opening,pulseStrength)
 camera(W/n/H,actual,opening?1:level===8?Math.min(1,f*42/36):f)
 for(let i=0;i<n;i++){
  const v=n===3?i:mode===4?mix[0]:mode-1
  design(v,mode===4?mix:null)
  let x=Math.round(i*W/n),end=Math.round((i+1)*W/n)
  draw(x,end-x,H,fast?(n===3?.74:.86):Math.min(2.12,2690/H,4200/W),fast,night)
 }
 revision++
 canvas.dataset.frame=revision
}
function advance(dt){
 elapsed+=dt*direction*Number($('speed').value)
 if(elapsed>=duration()){
  if(level<8&&auto){elapsed=0;level++;update()}
  else{playing=auto=false;elapsed=duration();update()}
 }else if(elapsed<=0&&direction<0){
  const prior=level-1;jump(prior)
 }
 updateTime()
}
function tick(ts){
 const dt=clamp((ts-prevTS)/1000,0,.125);prevTS=ts
 if(playing&&!document.hidden)advance(dt)
 const flashing=ts-pulseAt<3000
 const fast=playing||ts<activeUntil
 if(needs||fast||!quiet||flashing){
  render(fast);quiet=!fast;needs=false
 }
 requestAnimationFrame(tick)
}
$('progress').textContent='Loading 8 transitions and 3 sets of machinery'
await data()
$('progress').textContent='Lighting the assembly'
bind()
render(false)
$('loader').hidden=true
requestAnimationFrame(tick)
