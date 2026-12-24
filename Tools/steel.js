// The recipe book and this planner share one production catalogue. Amounts
// are measured per minute. Count a material once when it crosses the works
// boundary, with internal transfers listed in the equipment ledger.
function steelBalance(get,{nodes,purity,ore,power,tar,pipe,returns,fines,oil}){
 const ingot='Desc_SteelIngot_C',iron='Banded ore',bar='Desc_SteelPlate_C',tube='Desc_SteelPipe_C';
 const runs=[],inputs={},stock={};
 function move(k,n){stock[k]=(stock[k]||0)+n}
 function supply(k,n){if(n>1e-8){inputs[k]=n;move(k,n)}}
 function step(key,batches){
  if(batches<1e-8)return;
  const recipe=get(key);
  runs.push({recipe,batches});
  for(const [k,v] of Object.entries(recipe.i))move(k,-batches*v);
  for(const [k,v] of Object.entries(recipe.o))move(k,batches*v)
 }
 const screen=get('ScreenCoal'),steel=get('Recipe_IngotSteel_C'),crush=get('Crush'),hot=get('HotRoll'),cut=get('Skelp'),recycle=get('Remelt');
 const coal=nodes*purity,direct=coal*power/100,screened=coal-direct;
 supply('Coal',coal);
 step('ScreenCoal',screened/screen.i.Coal);
 const sized=stock.CokingCoal||0;
 step('BakeCoke',sized*(1-tar/100)/get('BakeCoke').i.CokingCoal);
 step('TarRecovery',sized*tar/100/get('TarRecovery').i.CokingCoal);
 const coalTar=stock.CoalTar||0,carbonFeed=get('SoftPitch').i;
 step('SoftPitch',Math.min(coalTar/carbonFeed.CoalTar,(stock.CoalFines||0)/carbonFeed.CoalFines));
 if(oil==='black')step('Lampblack',(stock.Creosote||0)/get('Lampblack').i.Creosote);
 if(fines==='fired'){
  const kiln=get('FiredConcrete').i,cycles=(stock.CoalFines||0)/kiln.CoalFines;
  supply('Limestone',kiln.Limestone*cycles);
  step('FiredConcrete',cycles)
 }else if(fines==='reclaim'){
  const press=get('PressFines').i;
  step('PressFines',Math.min((stock.CoalFines||0)/press.CoalFines,(stock.Pitch||0)/press.Pitch))
 }
 // Stock CL523335 generator. 300 MJ per coal, 75 MW nameplate and 10 L/MJ
 // of supplemental water. Reconstituted coal goes to power only.
 const burn=stock.Coal||0,reclaimed=burn-direct,gross=burn*300/60,water=gross*10*60/1000;
 supply('Water',water);move('Coal',-burn);move('Water',-water);
 const coke=stock.Coke||0,request=coke/steel.i.Coke*steel.i.Crush/crush.o.Crush;
 const requested=request*crush.i[iron],draw=Math.min(ore,requested);
 supply(iron,draw);
 step('Crush',draw/crush.i[iron]);
 step('Recipe_IngotSteel_C',Math.min(coke/steel.i.Coke,(stock.Crush||0)/steel.i.Crush));
 const fresh=stock[ingot]||0,pipeShare=pipe/100;
 // Solve the loop as a fixed point. Every remelted ingot passes through
 // the rolling line again. Remelting only the first cut understates output.
 const gain=hot.o.Slab/hot.i[ingot]*pipeShare*cut.o.Scrap/cut.i.Slab*returns/100*recycle.o[ingot]/recycle.i.Scrap;
 if(gain>=1)throw Error('Unbounded steel recovery');
 const rolled=fresh/(1-gain),remelt=rolled*gain;
 step('Remelt',remelt/recycle.o[ingot]);
 step('HotRoll',rolled/hot.i[ingot]);
 const slabs=stock.Slab||0;
 step('Recipe_SteelBeam_C',slabs*(1-pipeShare)/get('Recipe_SteelBeam_C').i.Slab);
 step('Skelp',slabs*pipeShare/cut.i.Slab);
 step('Recipe_SteelPipe_C',(stock.StripCoil||0)/get('Recipe_SteelPipe_C').i.StripCoil);
 for(const [k,v] of Object.entries(stock)){
  if(!Number.isFinite(v)||v<-.000001)throw Error('Unbalanced steel line for '+k);
  if(v<.000001)delete stock[k]
 }
 const {Coke=0,MillScale=0,Scrap=0,Pitch=0}=stock;
 const result={coke,coal,screened,sized,coalTar,direct,reclaimed,gross,water,requested,draw,fresh,remelt,rolled,spare:Coke,beams:stock[bar]||0,pipes:stock[tube]||0,scale:MillScale,scrap:Scrap,pitch:Pitch};
 for(const k in result)result[k]=Number(result[k].toFixed(8));
 return {result,runs,inputs,stock}
}

function steelPage(p,title){
 title('Coal and steel','Split a coal supply between the power station and the foundry. Offcuts can go back into the mill, and kiln tar can take the fines that would otherwise fill a second belt.');
 const settings=el('div','','grid'),fields={};
 const column=(text,key)=>{
   const col=el('div','','box'),label=el('div','','hdr'),i=img(key);
   i.width=48;i.height=48;label.style.minHeight='48px';label.append(i,el('h3',text));col.append(label);settings.append(col);return col
 };
 function control(col,id,text,choices,init,step){
   const label=el('label','','bar'),f=el(step?'input':'select'),v=el('b');
   f.id='steel'+id;label.htmlFor=f.id;label.append(text);
   if(step){f.type='range';f.min='0';f.max=choices;f.step=step;label.append(v)}
   else for(const [value,t] of choices)f.add(new Option(t,value));
   f.value=init;fields[id]={f,v};col.append(label,f);return f
 }
 const feed=column('Supply','CokingCoal');
 control(feed,'Nodes','Coal nodes',[[1,'1 node'],[2,'2 nodes'],[3,'3 nodes'],[4,'4 nodes']],1);
 control(feed,'Purity','Each Miner Mk.1',[[30,'Impure · 30 coal / min'],[60,'Normal · 60 coal / min'],[120,'Pure · 120 coal / min']],60);
 control(feed,'Ore','Iron ore available',360,60,15);
 const works=column('Steelworks','StripCoil');
 control(works,'Power','Coal to power',100,0,5);
 control(works,'Pipe','Slabs for pipe',100,50,5);
 control(works,'Return','Remelt offcuts',100,0,5);
 const chemistry=column('Carbon products','Pitch');
 control(chemistry,'Tar','Sized coal to tar kilns',100,0,5);
 control(chemistry,'Fines','Remaining coal fines',[['store','Send to storage'],['fired','Make concrete'],['reclaim','Press with pitch for power']],'store');
 control(chemistry,'Oil','Creosote',[['keep','Keep for cutting fluid'],['black','Make carbon black and fuel']],'keep');
 const examples=el('div','','quick');
 function preset(label,values){
  const b=btn(label,()=>{
   for(const [id,{f}] of Object.entries(fields))f.value=values[id];
   update();
  });examples.append(b)
 }
 const base={Nodes:1,Purity:60,Ore:60,Power:0,Pipe:50,Return:0,Tar:0,Fines:'store',Oil:'keep'};
 preset('One coal node',base);
 preset('Pipe mill',{...base,Pipe:100,Return:100,Fines:'fired'});
 preset('Tar and power',{...base,Nodes:2,Power:25,Tar:50,Fines:'reclaim',Oil:'black',Ore:60});
 preset('Iron shortage',{...base,Ore:15,Tar:100,Pipe:0});
 const flow=el('section','','drawing'),note=el('p'),head=el('div','','bar'),meter=el('div','','meter'),summary=el('div','','bar');
 flow.id='steelFlow';flow.style.marginTop='15px';flow.setAttribute('aria-live','polite');
 meter.style.margin='6px 22px';meter.style.borderRadius='3px';
 flow.append(head,meter,summary,note);
 const details=el('div','','grid'),equipment=el('details','','section'),ledger=el('div','','grid');
 equipment.style.marginTop='14px';equipment.append(el('summary','Machine loads and recipe rates'),ledger);
 p.append(examples,settings,flow,details,equipment,
  el('p','All rates are per minute at steady state. Select a product for its production map. Store or consume every remaining output. A full belt or pipe will stop its machine.','row hint'),
  el('p','One standard coal generator burns 15 coal and uses 45 m³ of water per minute for 75 MW. Figures show gross output before machine and pump demand. Spare coal from briquettes goes to generators only. Fuel stays in storage.','row hint'),
  el('p','The dry route opens with Basic Steel Production. The tar kiln and pitch lines need Oil Processing. Allow for enough belts, pipes, power and equipment. Recycling needs a first load of offcuts to reach its steady rate.','row hint'));
 const group=(title,values,empty)=>{
  const a=el('article');a.append(el('h3',title),Object.keys(values).length?list(values):el('p',empty,'hint'));return a
 };
 function update(){
  const options={};
  for(const [id,{f,v}] of Object.entries(fields)){
   const key=id==='Return'?'returns':id.toLowerCase(),val=f.value;
   options[key]=['fines','oil'].includes(key)?val:+val;
   if(f.type==='range')v.textContent=val+(id==='Ore'?' / min':'%')
  }
  const {result:r,runs,inputs,stock}=steelBalance(k=>lookup.get(k),options);
  Object.assign(flow.dataset,r);
  head.replaceChildren(el('h3',fmt(r.coal)+' coal / min'),el('small',fmt(r.direct)+' direct to power   ·   '+fmt(r.screened)+' to screening'));
  meter.replaceChildren();
  for(const [amt,c] of [[r.direct,'#ffb15d'],[r.screened,'#63c9b4']]){
    const bar=el('b');bar.style.width=(amt/r.coal*100)+'%';bar.style.background=c;meter.append(bar)
  }
  summary.replaceChildren(el('h3',fmt(r.gross)+' MW gross'),el('h3',fmt(r.beams)+' beams / min'),el('h3',fmt(r.pipes)+' pipes / min'));
  const hints=[];
  if(!r.screened)hints.push('The entire coal belt feeds generators. No iron ore is drawn.');
  else{
   hints.push(fmt(r.sized)+' sized coal gives '+fmt(r.coke)+' foundry coke. '+fmt(r.fresh)+' new ingots and '+fmt(r.remelt)+' remelted ingots feed the rolling line.');
   if(r.spare)hints.push('Iron supply leaves '+fmt(r.spare)+' coke unused. Processing all of it would take '+fmt(r.requested)+' iron ore per minute in total.');
   else if(options.ore>r.draw)hints.push(fmt(options.ore-r.draw)+' iron ore per minute remains available elsewhere.');
   if(r.coalTar)hints.push('Distillation takes '+fmt(r.coalTar)+' m³ of coal tar per minute.');
   if(options.fines==='reclaim')hints.push(r.reclaimed?'Briquettes add '+fmt(r.reclaimed)+' coal per minute to power.':'The press needs both spare fines and binder pitch. Try an even split between dry furnaces and kilns.');
  }
  note.textContent=hints.join(' ');
  const finished={},other={};
  for(const [k,v] of Object.entries(stock)){
   if(['Desc_SteelPlate_C','Desc_SteelPipe_C','Desc_Cement_C','Desc_LiquidFuel_C','CarbonBlack'].includes(k))finished[k]=v;
   else other[k]=v
  }
  details.replaceChildren(group('Feed per minute',inputs,''),group('Products per minute',finished,'No finished products leave the line.'),group('Other outlets per minute',other,'All intermediate streams have a destination.'));
  ledger.replaceChildren();
  for(const {recipe,batches} of runs){
   const eq=batches*recipe.s/60,units=Math.max(1,Math.ceil(eq-1e-8));
   const a=el('article'),row=btn(recipe.name+' →',()=>recipePopup(recipe),'launch');
   row.style.marginTop='0';
   a.append(el('small',recipe.station.split(' / ')[0]),row,el('h3',units+' × '+fmt(eq*100/units)+'%'),el('div','Draws / min','label'),list(recipe.i,batches),el('div','Releases / min','label'),list(recipe.o,batches));
   ledger.append(a)
  }
  if(r.gross){
   const a=el('article'),count=Math.ceil(r.gross/75-1e-8);a.append(el('small','Coal generator'),el('h3',count+' × '+fmt(r.gross/75/count*100)+'%'),el('div','Draws / min','label'),list({Coal:r.direct+r.reclaimed,Water:r.water}),el('div','Gross supply','label'),el('b',fmt(r.gross)+' MW'));ledger.append(a)
  }
 }
 for(const {f} of Object.values(fields))f[f.type==='range'?'oninput':'onchange']=update;
 update()
}
