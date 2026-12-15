'use strict';
const c=require('./catalog.cjs');
const path=require('path'),url=require('url'),assert=require('assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PATH||path.join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking']});
 try{
 const p=await b.newPage({offline:true});p.setDefaultTimeout(5000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const local=url.pathToFileURL(path.resolve(__dirname,'../../../output/Highwater-6.0.0/Highwater.html')).href;
 await p.goto(local);await p.waitForSelector('#plan');
 const layouts=await p.locator('#plan option').allTextContents();
 const sample=layouts.indexOf('Prefab yard');
 const mam=c.schematics.filter(s=>!s.stock);
 const roots=new Map(c.schematics.map(s=>[s.id,s]));
 const branches=new Set(mam.map(s=>s.tree));
 assert(layouts.length>=35&&sample>=0);
 assert.equal(branches.size,9);
 assert.equal(new Set(layouts).size,layouts.length);
 const expected=new Map([
  ['Gear die return',['Gear',30]],['Quench racks',['Bearing set',30]],
  ['Copper and resin',['Desc_CopperIngot_C',90]],['Motor cell exchange',['Desc_Motor_C',20]],
  ['Pressure plates from kiln gas',['Pressure bed',15]],['Survey certification',['Survey stamp',5]],
  ['Canisters from flue gas',['Desc_FluidCanister_C',60]],['Ridge waterworks',['Bearing set',60]],
  ['Firebrick yard',['Saggar',20]],['Chain hardening',['LeafChain',40]],['Brine recovery',['SoftWater','120 m³']],
  ['Porcelain terminals',['Bushing',60]],['Capacitor winding',['Capacitor',120]],['Drive assembly',['DrivePack',9]],
  ['Vacuum chamber works',['VacuumBench',7.5]],['Mirror coating',['Mirror',30]],
  ['Spectrum laboratory',['Assay',36]],['Certified pins',['HardenedPin',216]]
 ]);
 for(const title of expected.keys())assert(layouts.includes(title),title);
 const paths=ids=>{
  const seen=new Set(ids);
  for(const id of seen)for(const key of roots.get(id).parent)seen.add(key);
  return seen
 };
 const prices=async ids=>{
  const want={};
  for(const id of paths(ids)){
   const r=roots.get(id);
   if(r.stock)continue;
   for(const [key,n] of Object.entries(r.i)){
    const k=c.raw[key]?c.raw[key].split('/').at(-1)+'_C':key;
    want[k]=(want[k]||0)+n
   }
  }
  const actual=await p.locator('#total-bill [data-part]').evaluateAll(list=>list.map(el=>[el.dataset.part,parseFloat(el.textContent.replaceAll(',',''))]));
  assert.equal(actual.length,Object.keys(want).length,'Duplicate payments '+ids);
  assert.deepEqual(Object.fromEntries(actual),want,'Shared ancestors billed once '+ids)
 };
 const screen=async()=>{assert.equal(errors.length,0,errors.join('\n'));assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+p.viewportSize().width+' '+p.url()+' '+await p.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(x=>x.getBoundingClientRect().right>innerWidth+1).map(d=>d.tagName+'.'+d.className).slice(0,7).join(' ')));assert(!/NaN|undefined|Infinity|\bDesc_\w+_C/.test(await p.innerText('main')),'invalid label '+p.url())};
 for(let width of [1440,800,375]){
  await p.setViewportSize({width,height:953});
  await p.goto(local+'#lines/0');await p.waitForSelector('#plan');
  for(let j=0;j<layouts.length;j++){
   await p.selectOption('#plan',String(j));
   await p.waitForFunction(j=>+document.querySelector('#plan').value===j&&document.querySelector('h1').textContent===document.querySelector('#plan').selectedOptions[0].textContent,j);
   await screen();
   if(j===8){
    assert((await p.innerText('aside')).includes('120 m³'));
    // Run in memory so a release test cannot overwrite older review images.
    await p.locator('#split').press('End');assert(!(await p.innerText('aside')).includes('Rubber'));await p.locator('#split').press('Home');assert(!(await p.innerText('aside')).includes('Plastic'))
   }
   if(j===13||j===14){assert((await p.innerText('aside')).includes('150 MW'));assert((await p.innerText('aside')).includes('20 m³'))}
   if(j===15)assert((await p.innerText('aside')).includes('450 MW'));
   if(expected.has(layouts[j])){
    const [key,value]=expected.get(layouts[j]);
    const product=c.items.find(i=>i.n===key)?.title||require('./database.cjs').by[key].mDisplayName;
    const flow=p.locator('aside section').last().locator('.net').filter({hasText:product});
    assert.equal(await flow.locator('b').textContent(),String(value),layouts[j]);
    assert.equal(await p.locator('aside a[href^="#research/"]').count(),1)
   }
   await p.selectOption('#qty','2');await screen()
  }
  await p.selectOption('#plan',String(sample));await p.waitForFunction(()=>document.querySelector('h1').textContent==='Prefab yard');
  await p.click('#copy');await p.waitForSelector('#insert');await screen();
  assert.equal(await p.locator('[data-pos]').count(),6);await p.reload();await p.waitForSelector('#insert');
  assert.equal(await p.locator('[data-pos]').count(),6);
  await p.goto(local+'#build/Recipe_Concrete_C~1');await p.waitForFunction(()=>document.querySelectorAll('[data-pos]').length===1);
  await p.click('[data-flow=LimeMeal]');await p.selectOption('#operation','Meal');await p.click('#insert');
  assert.equal(await p.locator('[data-pos]').count(),2);assert.equal(await p.locator('[data-flow=LimeMeal]').count(),0);await screen();
  await p.fill('[data-pos="1"]','0.5');await p.locator('[data-pos="1"]').press('Enter');await p.locator('[data-pos="1"]').blur();await p.waitForSelector('[data-flow=LimeMeal]');
  await p.click('[data-remove="0"]');assert.equal(await p.locator('[data-pos]').count(),1);await screen();
  for(const [tab,locator,n] of [['machines','.machine',c.buildings.length],['research','[data-study]',mam.length],['orders','article',c.phases.length],['jobs','.card',36]]){
   await p.locator('nav [href="#'+tab+'"]').click();await p.waitForFunction(([q,v])=>document.querySelectorAll(q).length===v,[locator,n]);assert.equal(await p.locator(locator).count(),n);await screen()
  }
  await p.fill('#find','Naphtha');await p.selectOption('#side','o');assert(await p.locator('.card').count()>=2);await p.selectOption('#clock','0');await screen();
  await p.fill('#find','');await p.selectOption('#side','both');while(await p.locator('#more').isVisible())await p.click('#more');
  assert.equal(await p.locator('.card').count(),c.recipes.length+c.redirects.length);await screen();
  await p.locator('nav [href="#machines"]').click();await p.waitForSelector('.machine');await p.locator('.machine a').first().click();await p.waitForSelector('.heroimg');await screen();
  if(width===1440){
   for(const machine of c.buildings){
    await p.goto(local+'#jobs/'+machine.id);
    const href='Machinery/'+machine.id+'.png';
    const link=p.locator('.machine-photo[href="'+href+'"]');
    await link.waitFor();
    const result=await link.evaluate(async a=>{
     const image=new Image();image.src=a.href;await image.decode();
     const thumb=a.querySelector('img');await thumb.decode();
     return [image.naturalWidth,image.naturalHeight,thumb.naturalWidth,thumb.naturalHeight]
    });
    assert(result[0]>=1440&&result[1]>=1440&&result[0]>result[2]&&result[1]>result[3],machine.id+' '+result);
    assert.equal(await link.getAttribute('target'),'_blank');
    assert((await link.getAttribute('aria-label')).includes(machine.title));await screen()
   }
   const popup=p.waitForEvent('popup');
   await p.click('.machine-photo');
   const full=await popup;
   await full.waitForLoadState('load');
   assert.equal(full.url(),new URL('Machinery/'+c.buildings.at(-1).id+'.png',local).href);
   await full.close()
  }
  await p.click('nav [href="#infrastructure"]'); await p.waitForSelector('#lane');await screen();
  assert.equal(await p.locator('#lane option').count(),c.ropeways.length);
  for(const line of c.ropeways){
   await p.selectOption('#lane',line.key);await screen();
   const trips=await p.innerText('#trips');
   assert(trips.includes('30 s')&&trips.includes(line.capacity*2+' / min')&&trips.includes(line.returnCapacity*2+' / min'),line.key+' '+trips);
  }
  await p.selectOption('#lane','Iron');
  for(const [s,a,b] of [['120,90','16 s','13 s'],['120,-90','13 s','16 s']]){
   await p.locator('[data-span="'+s+'"]').click();
   assert.deepEqual(await p.locator('#trips .num').allTextContents(),[a,b,'29 s']);await screen()
  }
  for(const [d,z,ok] of [['35','0',false],['35','20',false],['100','81',false],['100','-81',false],['100','80',true],['36','0',true],['480','360',true],['600','1',false],['','0',false]]){
   await p.fill('#distance',d);await p.fill('#rise',z);assert.equal(await p.locator('#trips .bad').count(),ok?0:1);await screen();
  }
  await p.click('#utilities [href="#infrastructure/mine"]');await p.waitForSelector('#seam');
  for(const r of c.recipes.filter(r=>r.node)){
   await p.selectOption('#seam',r.id);
   for(const grade of [.5,1,2]){
    await p.selectOption('#grade',String(grade));await screen();
    assert.equal(await p.locator('#draw .num').nth(0).textContent(),String(grade*r.nodeAmount*60/r.s));
    assert((await p.innerText('#draw')).includes(grade*180+' / min'));
   }
  }
  await p.click('#utilities [href="#infrastructure/steam"]');await p.waitForSelector('.flowset [href="#lines/13"]');
  assert((await p.innerText('#utility')).includes('150 MW'));await screen();
  await p.click('#utilities [href="#infrastructure/yard"]');await p.waitForSelector('#utility kbd');
  assert((await p.innerText('#utility')).includes('Ctrl + F6'));await screen();
  await p.goto(local+'#build/LiftIronLoad~1+MineIron~1');await p.waitForSelector('[data-seam=MineIron]');
  assert.equal(await p.locator('[data-pos]').count(),1);
  assert.equal(await p.locator('#operation option[value=LiftIronLoad]').count(),0);
  assert((await p.innerText('[data-seam]')).includes('200 / min'));await screen();
  await p.goto(local+'#jobs/Ropeway');await p.waitForSelector('#results a[href*="infrastructure/ropeway"]');
  assert.equal(await p.locator('.card').count(),c.ropeways.length*2);await screen();
  await p.goto(local+'#jobs/SteamTurbine');await p.waitForSelector('#results a[href="#jobs/SteamTurbine"]');
  assert((await p.innerText('main')).includes('150 MW output'));await screen();
  await p.click('nav [href="#research"]');await p.waitForSelector('#research-query');
  assert.equal(await p.locator('.branch').count(),branches.size);
  assert.equal(await p.locator('#branch option').count(),branches.size+1);
  for(const value of ['required','optional']){
   await p.selectOption('#scope',value);
   assert.deepEqual(new Set(await p.locator('[data-study]').evaluateAll(v=>v.map(a=>a.dataset.study))),
     new Set(mam.filter(s=>(s.core===true)===(value==='required')).map(s=>s.id)));await screen()
  }
  await p.selectOption('#scope','all');
  for(const tree of branches){
   await p.selectOption('#branch',String(tree));
   assert.equal(await p.locator('[data-study]').count(),mam.filter(s=>s.tree===tree).length);await screen()
  }
  await p.selectOption('#branch','');await p.fill('#research-query',mam[0].title);
  await p.click('[data-study="'+mam[0].id+'"]');await p.waitForSelector('[data-step]');
  for(const r of c.schematics){
   await p.goto(local+'#research/'+r.id);await p.waitForSelector('[data-goal="'+r.id+'"]');
   const steps=await p.locator('[data-step]').evaluateAll(v=>v.map(a=>a.dataset.step));
   assert.deepEqual(new Set(steps),paths([r.id]),r.id);assert.equal(steps.length,new Set(steps).size);
   for(const id of steps)for(const parent of roots.get(id).parent)assert(steps.indexOf(parent)<steps.indexOf(id),id);
   assert.equal(await p.locator('[data-step="'+r.id+'"] .arcs a').count(),r.parent.length);
   assert.equal(await p.locator('[data-goal] .tag.required').count(),+(!r.stock&&r.core===true));
   if(width===1440)await prices([r.id]);
   await screen()
  }
  const ridge=layouts.indexOf('Ridge waterworks');
  await p.goto(local+'#lines/'+ridge);await p.waitForSelector('aside [href^="#research/"]');
  await p.click('aside [href^="#research/"]');await p.waitForSelector('[data-goal]');
  const ids=[...new Set(c.recipes.filter(r=>['Mistcollection','TurnRace','LoadTray','Immerse'].includes(r.id)).map(r=>r.gate))];
  assert.deepEqual(new Set(await p.locator('[data-goal]').evaluateAll(v=>v.map(a=>a.dataset.goal))),new Set(ids));
  assert.deepEqual(new Set(await p.locator('[data-step]').evaluateAll(v=>v.map(a=>a.dataset.step))),paths(ids));
  assert((await p.locator('#total-bill .pill').count())>0);await prices(ids);await screen();
  await p.locator('.arcs a').first().click();await p.waitForFunction(()=>document.querySelectorAll('[data-goal]').length===1);await screen();
  await p.click('nav [href="#orders"]');
  for(const key of ['Chain','Switchgear','Pump','Window','Emission']){
   await p.waitForSelector('.materials [href="#research/'+key+'"]')
  }
  await p.locator('.materials [href="#research/Emission"]').first().click();
  await p.waitForSelector('[data-goal="Emission"]');
  await prices(['Emission']);await screen();
  await p.goto(local+'#research/unknown');await p.waitForFunction(()=>!document.querySelector('[data-goal]'));
  assert.equal(await p.locator('[data-study]').count(),mam.length)
 }
 console.log('Verified '+layouts.length+' layouts, '+(c.recipes.length+c.redirects.length)+' settings, '+c.buildings.length+' machines, '+c.ropeways.length+' routes, 3 mine grades, '+mam.length+' MAM studies across '+branches.size+' branches, all milestones and orders at 3 widths.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
