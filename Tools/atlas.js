const works=[...D.actions,...D.stock],lookup=new Map(works.map(r=>[r.key,r]));
const machine=id=>D.hardware.find(h=>h.kind==='plant'&&h.key===id);
const tech=id=>[...D.research,...D.stages].find(s=>s.key===id);
const kind=r=>r.stock?'stock':r.changed?'changed':'added';
const sourceName={stock:'Unchanged',changed:'Reworked',added:'New'};
const pic=(k,alt)=>{const i=el('img');i.src=D.pictures[k];i.alt=alt||machine(k).name;return i};
const barTitle=(p,title,sub)=>{const titlebar=el('div','','sectionTitle');titlebar.append(el('h2',title));if(sub)titlebar.append(el('small',sub));p.append(titlebar);return titlebar};
const names=['Return lines','Recipes','Construction','Elevator','Compare','Iron balance','Production map','Machines','MAM','Planners','Aluminum','Industries'];
const paths=['returns','recipes','construction','elevator','compare','iron','map','machines','research','steel','aluminum','industries'];
const order=[11,6,9,7,8,1,2,3,4];
const modal=el('dialog');document.body.append(modal);
modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
function popup(label,...content){
 const close=el('div','','bar closebar');close.append(el('b',label),btn('Close ×',()=>modal.close()));
 modal.setAttribute('aria-label',label);modal.replaceChildren(close,...content);if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function go(idx,k=''){
 if(modal.open)modal.close();
 const hash='#'+paths[idx]+(k?'/'+encodeURIComponent(k):'');
 if(location.hash!==hash)history.pushState(null,'',hash);
 show(idx,k);window.scrollTo(0,0);
}
function focusPart(k){go(6,k)}
function restore(){
 if(modal.open)modal.close();
 const [route,arg]=location.hash.slice(1).split('/');
 let k='';try{k=decodeURIComponent(arg||'')}catch{}
 const idx=paths.indexOf(route);
 show(idx===-1?11:idx,k);window.scrollTo(0,0);
 if(route==='machines'&&Object.hasOwn(D.cycles||{},k))clip(k);
}
window.addEventListener('hashchange',restore);
function tagrow(data,fn,tag=k=>k){
 const box=el('div','','compact');
 for(const id of data){let b=btn('',()=>fn(id));if(D.pics[id])b.append(img(id));b.append(tag(id));box.append(b)}return box
}
function recipePopup(r){
 const a=card(r,true);
 a.prepend(el('div',sourceName[kind(r)]+' recipe  /  per minute at 100%','label'));
 if(r.plant)a.append(btn('Explore '+machine(r.plant).name,()=>plantPopup(machine(r.plant)),'minor'));
 if(r.research)a.append(btn('Research '+tech(r.research).name,()=>researchPopup(tech(r.research)),'chip'));
 const d=el('details');d.append(el('summary','Quantities in one batch'),el('div','Ingredients','label'),list(r.i),el('div','Output','label'),list(r.o));
 a.append(d);popup('Recipe',a);
}
const viewing={
 Breaker:'Follow the dark bands on the ore as it drops into the jaws. Smaller pieces leave below the crushing faces.',
 Hearth:'Watch the iron fill the mould. The pusher advances once the surface has cooled.',
 Alloypot:'Watch the ladles tip into separate runners. The two pours meet at the die. The jaws open and the pins push the cooled casting onto rollers.',
 Kiln:'The gate above the cooling grate lifts. Follow the two charges down the incline.',
 Melttower:'The skip carries a charge up the front of the tower. Follow the holding bath as the skip empties.',
 Cylindermill:'Follow a registration mark past the nip rollers. The knife cuts three lengths. The supports retract after each cut and the lift lowers the finished stack for transfer.',
 Toolbench:'Follow the outside rim as the dividing plate turns. The cutter takes sixteen passes. The last gap opens just before the spindle lifts.',
 Mixer:'The dosing head lifts off its refill station and swings over the covered tank. Watch it seat before the piston moves. The jacket gauge follows the batch.',
 Washdeck:'Follow one pair of ore pieces along the vibrating screen. The first spray loosens the coating and the second rinses it away. The narrow ports reveal the settling tank below.',
 Still:'Follow the levels through the three sight tubes as the outlet valves open in sequence.',
 Rollstand:'After the shear cuts the strip, the clamp holds the web. Two hydraulic folding leaves lift the edges while the centre stays flat.',
 Fittingtable:'Follow the winding onto the shell, then watch the table advance by one station.',
 Gantry:'Follow the painted bolt on the travelling wheels. They reverse with the bridge as the lifting jaws return for another cartridge.',
 Shaker:'The two products go to separate lanes after the die opens.',
 Wetassembly:'Watch the edges spread as the platen closes. The pressed shape stays on the exit rollers.',
 Cleanbench:'Watch the tracks form under the head, then follow the inserts across the board.',
 Castingwheel:'The gate closes before the carousel moves. Follow the moulds past the cooling stations.'
};
modal.addEventListener('close',()=>modal.querySelector('video')?.pause());
// Fractions of the measured recipe duration. A click pauses on the nearest
// recorded frame. Both step controls then walk from that same position.
const moments={
 Mixer:[['Lift',.13],['Swing',.25],['Dose',.515],['Return',.785]],
 Washdeck:[['Feed',.22],['First spray',.36],['Rinse',.59],['Discharge',.78]],
 Rollstand:[['Cut',.467],['Clamp',.622],['Bend',.68],['Release',.792]],
 Alloypot:[['Tip',.206],['Pour',.366],['Cool',.688],['Eject',.89]],
 Gantry:[['Grip',.106],['Travel',.29],['Seat',.47],['Return',.784]],
 Cylindermill:[['Knife',.143],['First drop',.19],['Second drop',.414],['Third drop',.639],['Stack',.707],['Transfer',.849]],
 Toolbench:[['Blank',.167],['First cut',.236],['Midway',.515],['Finished',.905]]
};
function clip(key){
 const r=D.cycles?.[key];if(!r)return;
 const movie=el('video'),a=el('article','','film'),bar=el('div','','quick');
 const views=['Cycles/'+key+'.mp4'];if(r.angle)views.push('Cycles/'+r.angle);
 let view=r.startWide?1:0;
 movie.src=views[view];movie.controls=movie.loop=movie.playsInline=movie.muted=true;
 movie.setAttribute('aria-label',r.machine+' · '+r.product);
 movie.addEventListener('error',()=>movie.replaceWith(el('p','Keep the Cycles folder beside Highwater.html to play the in-game recordings.')));
 const rates=[.25,.5,1];
 rates.forEach(v=>bar.append(btn(v+'×',()=>{
  movie.playbackRate=v;
  [...bar.children].slice(0,3).forEach((b,i)=>b.classList.toggle('on',rates[i]===v));
  movie.play().catch(()=>{})
 },v===1?'on':'')));
 bar.append(btn('Restart',()=>{movie.currentTime=0;movie.play().catch(()=>{})}));
 const step=delta=>{
  movie.pause();
  const n=Math.round(movie.currentTime*30);
  movie.currentTime=Math.max(0,Math.min(r.frames-1,n+delta))/30;
 };
 bar.append(btn('−1 frame',()=>step(-1),'step'),btn('+1 frame',()=>step(1),'step'));
 if(r.angle){
  const camera=btn('Switch angle',()=>{
   const resume=!movie.paused,time=movie.currentTime,rate=movie.playbackRate;
   movie.pause();camera.disabled=true;
   view=1-view;
   movie.addEventListener('loadedmetadata',()=>{
    movie.playbackRate=rate;movie.currentTime=time;
    camera.disabled=false;
    camera.setAttribute('aria-pressed',String(view!==Number(!!r.startWide)));
    if(resume&&modal.open&&movie.isConnected)movie.play().catch(()=>{});
   },{once:true});
   movie.src=views[view];
  },'angle');
  camera.setAttribute('aria-pressed','false');bar.append(camera)
 }
 const row=el('div','','bar');row.append(btn('Machine details',()=>plantPopup(machine(key)),'chip'),btn('Open recipe →',()=>recipePopup(lookup.get(r.recipe)),'minor'));
 a.append(movie,bar,el('div','In game   /   '+r.product+'   /   '+r.seconds+' s at 100%','label'));
 if(moments[key]){
  const list=el('div','','inspection');list.append(el('small','Freeze frame'));
  for(const [label,pct] of moments[key]){
   const frame=Math.round(pct*r.frames);
   const seek=btn(label,()=>{movie.pause();movie.currentTime=frame/30});
   seek.title=(frame/30).toFixed(2)+' seconds';seek.dataset.frame=frame;list.append(seek)
  }
  const mark=()=>{for(const b of list.querySelectorAll('button'))b.classList.toggle('chosen',movie.paused&&Math.round(movie.currentTime*30)===+b.dataset.frame)};
  for(const event of ['seeked','pause','play'])movie.addEventListener(event,mark);
  a.append(list)
 }
 if(viewing[key])a.append(el('p',viewing[key]));
 a.append(row);popup(r.machine,a);movie.play().catch(()=>{});
}
function plantPopup(r){
 const a=card(r,false);
 a.querySelector('.launch')?.remove();a.prepend(el('div',r.desc,'hint'));
 const v=el('figure','','exhibit');v.append(pic(r.key));a.prepend(v);
 if(D.cycles?.[r.key])a.prepend(btn('▶  Watch a production cycle',()=>clip(r.key),'minor'));
 a.append(el('div',physical(r),'spec'));
 const made=D.actions.filter(j=>j.plant===r.key);
 if(made.length){a.append(el('div',made.length+' recipes','label'),tagrow(made.map(j=>j.key),id=>recipePopup(lookup.get(id)),id=>lookup.get(id).name))}
 popup(r.name,a)
}
function physical(r){
 const [power,bi,bo,pi,po]=r.ports;
 return r.area.join(' × ')+' m   ·   '+Math.abs(power)+' MW '+(power<0?'supply':'draw')+(bi+bo?'   ·   Belts '+bi+' in / '+bo+' out':'')+(pi+po?'   ·   Pipes '+pi+' in / '+po+' out':'')
}
function techCard(s){
 const a=el('article','','tech'),hd=el('div','','hdr'),t=el('div','','name');
 t.append(el('div',s.jobs.length?s.jobs.length+' recipe'+(s.jobs.length===1?'':'s'):'Instrument upgrade','label'),el('h3',s.name));
 hd.append(img(s.icon),t);a.append(hd,el('p',s.desc),el('div','Prerequisites','label'));
 a.append(tagrow(s.parents,id=>researchPopup(tech(id)),id=>tech(id).name));
 a.append(el('div','Research cost','label'),list(s.i));
 if(s.jobs.length)a.append(el('div','Unlocked recipes','label'),tagrow(s.jobs,id=>recipePopup(lookup.get(id)),id=>lookup.get(id).name));
 return a;
}
function researchPopup(s){
 if(s.tree!==undefined){popup('MAM research',techCard(s));return}
 const h=D.hardware.find(x=>x.unlock===s.key);
 popup('HUB unlocks',card(h,false))
}
function machinesPage(p,title){
 title('Machines','Choose a building to inspect its connections, power, construction bill and recipes. Two of the nineteen buildings generate power.');
 if(D.cycles){
  const picks=el('div','','quick showreel');
  picks.append(el('small','IN GAME'));
  for(let [key,n] of [['Mixer','Mix coolant'],['Washdeck','Wash bauxite'],['Rollstand','Bend channel'],['Alloypot','Cast bronze'],['Gantry','Lift a compressor'],['Cylindermill','Cut card'],['Toolbench','Cut a gear']])picks.append(btn('▶  '+n,()=>clip(key),'watch'));
  const reels=el('div','','reels');
  const photos=el('a','Compare with vanilla ↗');photos.href='Inspection.html';reels.append(photos);
  for(const [label,path] of [['Parts on belts','On the belts'],['Paper mill at half speed','Paper mill'],['Six machines','Six machines'],['All 17 production cycles','Highwater Works'],['1080p without labels','Highwater - Machine Animations']]){
   const link=el('a',label+' ↗');link.href=path+'.mp4';reels.append(link)
  }
  picks.append(reels);p.append(picks);
 }
 const bar=el('div','','quick'),grid=el('div','','grid');p.append(bar,grid);
 const plants=D.plants.map(machine).sort((x,y)=>x.tier-y.tier);
 const filters=[['All',m=>true],['Tiers 0–2',m=>m.tier<3],['Tiers 3–5',m=>m.tier>=3&&m.tier<=5],['Tiers 6–9',m=>m.tier>=6],['Pipes',m=>m.ports[3]+m.ports[4]>0],['Power',m=>m.ports[0]<0]];
 const paint=j=>{
   bar.replaceChildren(...filters.map(([t,f],i)=>btn(t+' · '+plants.filter(f).length,()=>paint(i),j===i?'on':'')));
   grid.replaceChildren();for(const r of plants.filter(filters[j][1])){
    const a=el('article','','imageTile'),b=btn('',()=>plantPopup(r)),v=el('div','','exhibit'),desc=el('div','','plate');
    const n=D.actions.filter(a=>a.plant===r.key).length;
    v.append(pic(r.key));desc.append(el('small',r.gate),el('h3',r.name),el('p',r.desc),el('div',physical(r),'spec'),el('div',n?'View '+n+' recipe'+(n===1?'':'s')+' and build cost →':'View build cost →','launch'));
    b.append(v,desc);a.append(b);if(D.cycles?.[r.key])a.append(btn("▶  "+D.cycles[r.key].product+"  ·  "+D.cycles[r.key].seconds+" s",()=>clip(r.key),"playcycle"));grid.append(a)
   }
 };paint(0)
}
function studiesPage(p,title){
 title('MAM research','These 23 optional projects unlock 49 recipes and six instrument upgrades. Choose a prerequisite to work backwards, or an ingredient to see where it comes from.');
 const bar=el('div','','quick'),grid=el('div','','grid');p.append(bar,grid);
 const groups=['All','Diagnostics','Fieldwork','Transport','Calibration','Alternate recipes','Return lines'];
 const paint=j=>{
  bar.replaceChildren(...groups.map((s,i)=>btn(s,()=>paint(i),j===i?'on':'')));
  grid.replaceChildren(...D.research.filter(s=>!j||s.tree===j-1).map(techCard))
 };paint(0)
}
function phasePopup(j){const a=el('article'),r=D.phases[j];a.append(el('h2',r.n),list(r.i),btn('Trace Phase '+r.index,()=>go(3,String(r.index)),'minor'));popup('Project Assembly',a)}
function recipesFor(key){
 const supply=works.filter(r=>r.o[key]),consume=works.filter(r=>r.i[key]);
 const costs=[...D.hardware,...D.research].filter(r=>r.i[key]),ship=D.phases.filter(r=>r.i[key]);
 return {supply,consume,costs,ship};
}
const tileCaption={
 'SpentLiquor':'One scrap refinery at half clock supplies a recovery mixer. Return the liquor to digestion or send it to the cement plant.',
 'Scrap':'A coil mill cuts steel off the slab. Remelt offcuts directly, blend them with swarf or reclaim them with a hard drive.',
 'Grindings':'Wet grinding gives back a sharpened broach. Its swarf can make sintered bearings or bearing steel.',
 'Creosote':'A second market for coal tar. The liquid fraction can feed cutters and the chemical works.',
 'SpentSolvent':'Reclamation returns 5 m³ per 6 m³ batch. Start with extra solvent for the pipes. Two refineries with short return lines stalled at 12 m³ and ran at 18 m³.',
 'Coke':'A single 60 coal line makes 30 foundry coke for 45 steel ingots per minute. Tar recovery changes that split.',
 'Strap':'The holes punched in the strip yield just enough material to make the rivets for a support frame.',
 'DriveShaft':'One dry machining center can supply a small site. A larger plant can send worn broaches to a washer.',
 'Kiln gas':'One clinker kiln supplies enough gas for a paper mill or a coolant mixer at full speed.',
 'Gear':'Your first rotors and your last slewing rings draw from the same gear line.',
 'Survey stamp':'A stamp buys a pair of alternate recipes. All seven projects can be researched separately.',
 'MineralSalt':'A by-product of copper filtration can feed a refinery making plastic and fuel.',
 'Cold head':'Oil and kiln gas meet here through separate coolant and optical sensor lines.',
 'Cloud engine':'Each engine needs two intake louvers. Each louver uses a control fin and a line condenser.',
 'Red sand':'The same sand can supply silica or the trim vanes for control fins.',
 'Contact':'Choose between copper and plated contacts as the electrical works expand.'
};
let wireObserver;
function mapPage(p,k){
 if(!Object.hasOwn(D.labels,k))k='SpentLiquor';
 const {supply,consume,costs,ship}=recipesFor(k);
 const head=el('div','','lead'),intro=el('div'),sel=el('select');
 intro.append(el('h1','Production map'),el('p','Pick a material to see who makes it and where it goes. Open any recipe to follow its ingredients.'));
 sel.setAttribute('aria-label','Trace a material');sel.id='material';
 for(const [label,keys] of [['Highwater parts and fluids',D.items],['Base game',Object.keys(D.labels).filter(x=>!D.items.includes(x))]]){
  const group=el('optgroup');group.label=label;for(const key of [...keys].sort((a,b)=>name(a).localeCompare(name(b))))group.append(new Option(name(key),key));sel.append(group)
 }
 sel.value=k;sel.onchange=()=>focusPart(sel.value);
 head.append(intro,sel);p.append(head);
 const quick=el('div','','quick');for(const key of ['Strap','Coke','Scrap','Grindings','Creosote','SpentSolvent','SpentLiquor','Kiln gas','Gear'])quick.append(btn(name(key),()=>focusPart(key),key===k?'on':''));
 p.append(quick);
 const box=el('div','','mapbox'),middle=el('div','','hub');
 const icon=D.pics[k]?img(k):el('div',D.fluid.includes(k)?'m³':'◆','big');
 middle.append(icon,el('div',D.pics[k]?'Highwater':'Base game','label'),el('h2',name(k)));
 if(tileCaption[k])middle.append(el('p',tileCaption[k]));
 middle.append(btn('All uses ↓',()=>$('outlets').scrollIntoView({block:'start'}),'minor'));
 const branch=(rows,dir)=>{
   const node=el('section','','branch'),items=el('div','','nodeList');
   node.append(el('small',(dir==='o'?'Made by':'Used by')+'   /   '+rows.length+' recipes'),items);
   if(!rows.length)items.append(el('p',dir==='o'?(k==='Cassiterite'?'Mine a tin deposit.':'No supplier in the included manufacturing recipes.'):(ship.length||costs.length?'See research, construction or delivery uses below.':'No consumer in the included manufacturing recipes.')));
   for(const r of rows){
    const b=btn('',()=>recipePopup(r),'recipeTile'),other=Object.keys(dir==='o'?r.i:r.o).find(a=>D.pics[a]),data=el('span'),rate=el('div',fmt(r[dir][k]*60/r.s),'dose');
    const mark=r.plant?pic(r.plant):other?img(other):el('div',r.stock?'BASE':r.changed?'EDIT':'NEW','phantom');
    data.append(el('b',(r.alternate?'HD · ':'')+r.name.replace('Alternate: ','')),el('small',r.station.split(' / ')[0]||'Standard production'));rate.append(el('i',unit(k)+' / min'));
    b.append(mark,data,rate);items.append(b)
   }
   return node
 };
 const left=branch(supply,'o'),right=branch(consume,'i');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('class','wiring');svg.setAttribute('aria-hidden',true);
 box.append(svg,left,middle,right);p.append(box);
 function draw(){
  if(!box.isConnected)return;
  svg.replaceChildren();if(!svg.clientWidth)return;
  const bounds=box.getBoundingClientRect(),hub=middle.getBoundingClientRect();
  const mid=(hub.left+hub.right)/2-bounds.left,ctr=hub.top-bounds.top+Math.min(96,hub.height/2);
  for(const [e,d] of [[left,1],[right,-1]]){
   const n=e.lastChild,rect=n.getBoundingClientRect();
   for(const a of n.querySelectorAll('.recipeTile')){
    const b=a.getBoundingClientRect(),row=(b.top+b.bottom)/2;
    if(row<rect.top||row>rect.bottom)continue;
    const start=(d===1?b.right:b.left)-bounds.left-1*d,y=row-bounds.top;
    const stop=mid-d*(hub.width*.30),w=(stop-start)*.52;
    const path=document.createElementNS(ns,'path');path.setAttribute('d','M '+start+' '+y+' C '+(start+w)+' '+y+', '+(stop-w)+' '+ctr+', '+stop+' '+ctr);path.setAttribute('stroke',d===1?'#6bc0af':'#f9b867');path.setAttribute('stroke-width','1.6');path.setAttribute('fill','none');
    svg.append(path)
   }
  }
 }
 wireObserver=new ResizeObserver(draw);wireObserver.observe(box);for(const section of [left,right])section.lastChild.onscroll=draw;
 draw();
 const note=el('div','','row hint');note.append(el('span','Rates show '+name(k)+' per machine at 100%. Each row is a separate recipe. Unchanged base recipes are included for context. Reworked hard drives are marked HD. Unchanged alternates are omitted.'));
 p.append(note);
 if(k==='Kiln gas')kilnSplit(p);
 if(['SpentLiquor','DigestLiquor','Caustic','Brine'].includes(k))p.append(btn('Plan an aluminum line →',()=>go(10),'minor'));
 if(['Scrap','Coke','MillScale','CokingCoal','Slab','StripCoil','CoalFines'].includes(k))p.append(btn('Plan a steelworks →',()=>go(9),'minor'));
 const last=whole.map(r=>r.need[k]||0).findLastIndex(v=>v>0);
 if(last>=0&&k!=='Kiln gas'){
   demand(p,k,last,whole[last]);
   p.append(el('p','One sample route per phase, starting from empty stores and rounding to whole batches. Select a phase to inspect demand. The Elevator tab shows each full calculation.','row hint'));
 }
 const uses=barTitle(p,'Other uses',costs.length+' bills · '+ship.length+' deliveries');uses.id='outlets';
 const out=el('div','','compact');
 for(const r of costs){
  const type=r.kind==='study'?'MAM':r.kind==='schematic'?'HUB':'Build';
  out.append(btn(type+' · '+r.name+' × '+fmt(r.i[k])+unit(k),()=>r.kind==='study'?researchPopup(r):r.kind==='plant'?plantPopup(r):popup(type,card(r,false))))
 }
 for(const r of ship)out.append(btn('Phase '+r.index+' · '+r.n+' × '+fmt(r.i[k])+unit(k),()=>phasePopup(r.index-1)));
 if(!out.childElementCount)out.append(el('p','No separate construction, milestone, Highwater research or delivery bill lists this material.','hint'));
 p.append(out);p.append(btn('Open recipe list for '+name(k)+' →',()=>go(1,k),'minor'));
 const heading=barTitle(p,'Parts and fluids','All '+D.items.length+' Highwater materials');
 const filter=el('input');filter.placeholder='Filter by name';filter.type='search';filter.style.width='min(250px,100%)';filter.setAttribute('aria-label','Filter Highwater materials');heading.append(filter);
 const index=el('div','','index');p.append(index);
 for(const id of D.items){let b=btn('',()=>focusPart(id));b.append(img(id),name(id));index.append(b)}
 filter.oninput=()=>{for(const b of index.children)b.hidden=!b.textContent.toLowerCase().includes(filter.value.trim().toLowerCase())};
}

function kilnSplit(p){
 const split=el('section','','assay');
 split.innerHTML='<div><label for="gas">One clinker kiln <span id="shareGas"></span></label><input type="range" id="gas" min="0" max="100" step="5" value="60" aria-label="Share of kiln gas sent to paper"><div class="bar"><small id="toPaper"></small><small id="toCool"></small></div></div><div><div class="bar"><b id="rolls"></b><b id="heads"></b></div><p class="hint">Rates assume separate mills for pulp, cardstock and felt, plus enough water, light oil, sensors, jackets and exchangers. The kiln also releases 30 clinker per minute.</p></div>';
 p.append(split);
 const rate=(a,key)=>a.o[key]*60/a.s;
 const gas='Kiln gas',available=rate(job('Clinker'),gas);
 function change(){
  const share=+$('gas').value/100,paper=available*share,cooling=available-paper;
  const pulp=paper*job('Mineralpulp').o['Mineral pulp']/job('Mineralpulp').i[gas];
  const required=['Felt','Cardstock'].reduce((a,id)=>{const r=job(id),y=Object.keys(r.o)[0];return a+job('Surveyroll').i[y]*r.i['Mineral pulp']/r.o[y]},0);
  const rolls=pulp/required*job('Surveyroll').o['Survey roll'];
  const heads=cooling*job('Coolant').o.Coolant/job('Coolant').i[gas]/job('Coldhead').i.Coolant*job('Coldhead').o['Cold head'];
  $('shareGas').textContent=fmt(available)+' m³ / min';
  $('toPaper').textContent='Paper · '+fmt(paper)+' m³';$('toCool').textContent=fmt(cooling)+' m³ · Cooling';
  $('rolls').textContent=fmt(rolls)+' survey rolls / min';$('heads').textContent=fmt(heads)+' cold heads / min';
 }
 $('gas').oninput=change;change()
}
// Work backwards once per selected supplier. When two demanded outputs
// share a supplier, a batch contributes both. Other sources receive no credit.
function requirements(idx,choice=''){
 const phase=D.phases[idx],route=D.paths[idx],need={},used={},made={},runs={},left={};
 const add=(o,k,n)=>o[k]=(o[k]||0)+n;
 for(const [k,n] of Object.entries(phase.i)){
  if(choice&&choice!==k)continue;
  need[k]=n;used[k]=[{name:'Elevator delivery',qty:n}];
 }
 for(const id of [...route.ids].reverse()){
  const r=lookup.get(id);
  const out=Object.keys(r.o).filter(k=>route.maker[k]===id);
  const count=Math.max(0,...out.map(k=>Math.ceil((need[k]||0)/r.o[k])));
  if(!count)continue;
  runs[id]=count;
  for(const [k,v] of Object.entries(r.o)){
    add(made,k,v*count);
    if(route.maker[k]!==id)add(left,k,v*count);
  }
  for(const [k,v] of Object.entries(r.i)){
   add(need,k,v*count);
   (used[k]??=[]).push({name:r.name,qty:count*v,id});
  }
 }
 for(const [k,n] of Object.entries(need)){
  const source=route.maker[k];if(!source)continue;
  const total=lookup.get(source).o[k]*runs[source];
  if(!(total>=n))throw Error('Cannot balance '+name(k)+' for phase '+phase.index);
  if(total>n)add(left,k,total-n);
 }
 return {need,used,made,runs,left}
}
const whole=D.paths.map((_,i)=>requirements(i));
function demand(p,k,idx,calc,choice=''){
 const usage=el('div','','usage'),chart=el('div','','hist'),notes=el('div','','needs');
 const quantities=whole.map(plan=>plan.need[k]||0),peak=Math.max(...quantities,1);
 const header=el('div','','bar');header.append(el('h3',name(k)+' across the campaign'),el('small','Full deliveries'));
 chart.append(header);
 for(let i=0;i<5;i++){
  const line=btn('',()=>{
   if(tab===3){
    go(3,String(i+1));const sel=$('budget');
    if(!Array.from(sel.options).some(x=>x.value===k))sel.add(new Option(name(k)+' · no demand',k));
    sel.value=k;sel.onchange();$('budget').scrollIntoView({block:'center'});
   }else usage.replaceWith(demand(null,k,i,whole[i]));
  },'cycleBar'+(i===idx?' active':''));
  const bg=el('span'),fill=el('i');fill.style.width=quantities[i]/peak*100+'%';bg.append(fill);line.append(el('small','PHASE '+(i+1)),bg,el('b',fmt(quantities[i])+unit(k)));chart.append(line)
 }
 notes.append(el('h3',choice?name(choice)+' · '+fmt(calc.need[k]||0)+unit(k):'Where Phase '+(idx+1)+' uses it'));
 const group=[...(calc.used[k]||[])].sort((a,b)=>b.qty-a.qty);
 for(const row of group){
  const line=btn('',()=>row.id?recipePopup(lookup.get(row.id)):phasePopup(idx),'line');line.append(el('span',row.name),el('b',fmt(row.qty)+unit(k)));notes.append(line)
 }
 if(!group.length)notes.append(el('p','This delivery route uses none directly.','hint'));
 usage.append(chart,notes);if(p)p.append(usage);return usage
}
function budget(p,j,plan,choice){
 const controls=barTitle(p,'Material demand');
 const sel=el('select');sel.setAttribute('aria-label','Inspect material demand');sel.id='budget';sel.style.maxWidth='280px';
 const keys=Object.keys(plan.need).sort((a,b)=>name(a).localeCompare(name(b)));
 for(const k of keys)sel.add(new Option(name(k),k));
 if(keys.includes('Gear'))sel.value='Gear';
 controls.append(sel);
 const canvas=el('div');p.append(canvas);
 sel.onchange=()=>canvas.replaceChildren(demand(null,sel.value,j,plan,choice));sel.onchange();
 const explain=el('details');explain.className='row hint';explain.append(el('summary','How quantities are calculated and what is left over'));
 explain.append(el('p','Each phase starts with empty stores. Work backwards from the selected delivery and round up to whole batches. When the same recipe supplies two ingredients, both count. Surplus from other recipes stays separate. No power, building or unlock costs are included. The selected route favours fewer production steps and can leave large surpluses. Amounts do not predict play time.'));
 if(Object.keys(plan.left).length)explain.append(el('div','Unallocated outputs','label'),list(plan.left));
 p.append(explain)
}
function deliveries(p,title,key){
 const j=/^[1-5]$/.test(key)?Number(key)-1:0;
 const phase=D.phases[j],path=D.paths[j],active=path.ids.map(id=>lookup.get(id));
 title('Project Assembly','Trace one possible supply chain for each delivery. Each route uses recipes available at that tier, with no optional Highwater research, hard drives or special tin deposits.');
 const tabs=el('div','','quick');D.phases.forEach((r,i)=>tabs.append(btn('0'+r.index+' · '+r.n,()=>go(3,String(r.index)),i===j?'on':'')));p.append(tabs);
 const top=el('div','','phaseTop'),bill=el('section','','drawing'),summary=el('div','','box');
 bill.append(el('small','PHASE 0'+phase.index+'  /  TOTAL DELIVERY'),el('h2',phase.n),list(phase.i));
 const wrap=el('div','','row'),sel=el('select');sel.setAttribute('aria-label','Trace inputs for one delivery');sel.id='target';
 sel.add(new Option('Entire delivery',''));for(const k of Object.keys(phase.i))sel.add(new Option(name(k),k));wrap.append(sel);
 const total=el('h2'),meter=el('div','','meter'),legend=el('div','','legend');
 summary.append(total,meter,legend,el('p','Each recipe is counted once, even if several machines use it. This excludes construction and research costs. Other routes can change the count.','hint'),wrap);top.append(bill,summary);p.append(top);
 const holder=el('div');p.append(holder);
 function render(){
  const seen=new Set(),need=new Set(),levels=new Map();
  function visit(k){
   if(seen.has(k))return;seen.add(k);
   const r=lookup.get(path.maker[k]);if(!r)return;
   need.add(r.key);Object.keys(r.i).forEach(visit)
  }
  for(const target of sel.value?[sel.value]:Object.keys(phase.i))visit(target);
  const steps=active.filter(r=>need.has(r.key));
  total.textContent=steps.length+' distinct recipes';meter.replaceChildren();legend.replaceChildren();
  for(const v of ['added','changed','stock']){
   const n=steps.filter(r=>kind(r)===v).length,seg=el('b','',v);seg.style.width=n/steps.length*100+'%';meter.append(seg);legend.append(el('span',n+' '+sourceName[v].toLowerCase(),v))
  }
  holder.replaceChildren();
  const groups=[];
  function level(r){
   if(levels.has(r.key))return levels.get(r.key);
   const parents=Object.keys(r.i).map(k=>lookup.get(path.maker[k])).filter(Boolean);
   const row=1+Math.max(0,...parents.map(level));levels.set(r.key,row);return row
  }
  for(const r of steps)(groups[level(r)]??=[]).push(r);
  const plan=requirements(j,sel.value);
  budget(holder,j,plan,sel.value);
  const raw=Array.from(seen).filter(k=>!Object.hasOwn(path.maker,k));barTitle(holder,'Raw inputs',raw.length+' resources');holder.append(tagrow(raw,focusPart,k=>name(k)+' · '+fmt(plan.need[k])+unit(k)));
  barTitle(holder,'From ore to delivery','Open a recipe to inspect its inputs and outputs');
  for(let n=1;n<groups.length;n++){
   if(!groups[n])continue;
   const row=el('div','','route'),heading=el('div','Step '+String(n).padStart(2,'0')+'   /   '+groups[n].length+' recipes','label row');holder.append(heading,row);
   for(const r of groups[n]){
    const b=btn('',()=>recipePopup(r),kind(r)),icon=Object.keys(r.o).find(k=>D.pics[k]);
    if(icon)b.append(img(icon));else if(r.plant)b.append(pic(r.plant));
    const txt=el('b',r.name);txt.append(el('small',sourceName[kind(r)]+' · '+r.station.split(' / ')[0]),el('small',fmt(plan.runs[r.key])+(plan.runs[r.key]===1?' batch':' batches')));b.append(txt);row.append(b)
   }
  }
 }
 sel.onchange=render;render()
}
