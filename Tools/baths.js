// The factory book embeds this file verbatim. Rates in the catalogue are
// amounts per batch, in pieces or cubic metres. Keep fractional machine
// loads until display so that internal return flows cancel exactly.
function bathBalance(get,ore,recovery,local,bleed,gypsum,smelt){
 const ids={digest:'Recipe_AluminaSolution_C',scrap:'Recipe_AluminumScrap_C',ingot:'Recipe_IngotAluminum_C'};
 const feeds={},products={},loads=[];
 function process(id,qty,key,side='o'){
  const r=get(id),size=r[side][key];
  if(!(size>0&&qty>=0&&isFinite(qty)))throw Error('Invalid aluminum flow '+id+' / '+key);
  const batches=qty/size;
  if(batches>1e-8){
   for(const [k,v] of Object.entries(r.i))feeds[k]=(feeds[k]||0)+v*batches;
   for(const [k,v] of Object.entries(r.o))products[k]=(products[k]||0)+v*batches;
   loads.push({r,batches,load:batches*r.s/60});
  }
  return batches;
 }
 const alumina='Desc_AluminaSolution_C',metal='Desc_AluminumScrap_C';
 process(ids.digest,ore,'Bauxite','i');
 process(ids.scrap,products[alumina],alumina,'i');
 const spent=products.SpentLiquor,back=spent*recovery,divert=spent-back;
 process('BayerReturn',back,'SpentLiquor','i');
 const demand=feeds.DigestLiquor,returned=products.DigestLiquor||0,fresh=demand-returned;
 process('BayerCharge',fresh,'DigestLiquor');
 const caustic=feeds.Caustic;
 if(local){
  process('ChlorAlkali',caustic,'Caustic');
  process('BrineLeach',feeds.Brine,'Brine');
  process('SaltRoast',feeds.MineralSalt,'MineralSalt');
  process('LimeBurn',feeds.Quicklime,'Quicklime');
 }
 if(bleed!=='export')process('BayerCement',divert,'SpentLiquor','i');
 if(gypsum)process('SetRetarder',products.Gypsum||0,'Gypsum','i');
 if(smelt)process(ids.ingot,products[metal],metal,'i');
 const input={},output={};
 for(const k of new Set([...Object.keys(feeds),...Object.keys(products)])){
  const a=feeds[k]||0,b=products[k]||0;
  if(k==='Water'&&bleed==='separate'){
   input[k]=a;if(b)output[k]=b;
  }else if(a-b>1e-7)input[k]=a-b;
  else if(b-a>1e-7)output[k]=b-a;
 }
 const start=demand/get('BayerCharge').o.DigestLiquor;
 return {input,output,feeds,products,loads,demand,returned,fresh,spent,back,divert,caustic,
  scrap:products[metal],water:input.Water,firstLoad:start*get('BayerCharge').s/60};
}

function bathPage(p,title){
 title('Aluminum circuit','Send spent liquor back to the mixers or turn it into concrete. Both routes keep the scrap line moving. The split determines what you need from the rest of the factory.');
 const ui=el('section','','bath');
 ui.innerHTML=`
 <style>
 .bath .layout{align-items:stretch;margin:14px 0}.bath .drawing{min-width:0}
 .bath .drawing h3{font-size:1.3rem}.bath .drawing .bar{padding:15px 20px}
 .bath .diagram{min-height:0;flex:1;padding:16px 16px 0;align-items:center}
 .bath .node img{width:min(100%,142px)}.bath .node small{margin-top:4px}
 .bath .node{line-height:1.24;overflow-wrap:anywhere}
 .bath .node b{font:600 1.13rem Consolas,monospace;color:#fcbb74;margin-top:6px}
 .bath .split{margin:17px 22px 20px;display:grid;grid-template-columns:1fr 1fr;gap:10px}
 .bath .split div{text-align:left;font-size:.91rem}.bath .split div:last-child{text-align:right}
 .bath .split b{font-size:1.04rem;color:#fac484}.bath .split div:last-child b{color:#91f3d9}
 .bath .mix{display:flex;grid-column:1/-1;background:#ffb15d;height:11px;border-radius:2px;overflow:hidden;justify-content:flex-end}
 .bath .mix i{background:#6bbfac}.bath .drawing p{font-size:.94rem;padding:13px 21px 17px}
 .bath .box{gap:10px;min-width:0}.bath .box label.bar{font-weight:600;gap:6px}
 .bath .box label b{color:#155e50;font-family:Consolas,monospace}.bath .box input[type=range]{margin:4px 0 10px}
 .bath .box select{font-size:.94rem;padding:8px}.bath .box .big{font-size:1.8rem}
 .bath .pick{display:flex;align-items:center;gap:8px;cursor:pointer;font-size:.93rem}
 .bath .pick input{accent-color:var(--patina);width:17px;height:17px;margin:0;flex-shrink:0}
 .bath .rateCard{display:flex;align-items:center;gap:12px}.bath .rateCard img{width:53px;height:53px;object-fit:contain}
 .bath .rateCard b{font-size:1.35rem;line-height:1.1;color:#175e53}
 .bath .rateCard div{display:grid;gap:3px}.bath .stream{display:flex;align-items:center;gap:5px;justify-content:space-between}
 .bath .stream b{white-space:nowrap;color:#125c53}
 .bath .loadGroup{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,295px),1fr));gap:9px;margin-top:13px}
 .bath .plantRate{display:grid;gap:4px;background:#f9f9f2;border:1px solid #c5d0c8;border-radius:4px;padding:12px 14px}
 .bath .plantRate:hover{opacity:1;border-color:#167768}
 .bath .plantRate span{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:.95rem}
 .bath .plantRate strong{color:#11594f;white-space:nowrap;font-family:Consolas,monospace}
 .bath .plantRate i{display:block;height:5px;background:#d8e5df;border-radius:2px;overflow:hidden}
 .bath .plantRate i b{display:block;height:100%;background:#39887a}
 .bath .plantRate small{font-weight:500}.bath .flag{margin-top:18px}
 @media(max-width:825px){.bath .box{order:-1}.bath .diagram{padding:12px 6px 0}.bath .node b{font-size:.94rem}
 .bath .node small{font-size:.7rem}.bath .split{margin:13px}.bath .split div{font-size:.8rem}.bath .split b{font-size:.87rem}}
 </style>
 <div class="layout">
  <section class="drawing">
   <div class="bar"><h3>Liquor flow</h3><small>m³ / min</small></div>
   <div id="bathDiagram" class="diagram"></div>
   <div class="split">
    <span class="mix" aria-hidden="true"><i id="bathMeter"></i></span>
    <div>Fresh liquor &nbsp;<b id="bathFresh"></b></div>
    <div>Regenerated &nbsp;<b id="bathReturn"></b></div>
   </div>
   <p id="bathNote"></p>
  </section>
  <aside class="box">
   <div class="label">Aluminum scrap per minute</div>
   <div class="big" id="bathScrap" aria-live="polite"></div>
   <label for="bathOre" class="bar">Bauxite feed <b id="bathFeed"></b></label>
   <input type="range" id="bathOre" min="30" max="480" step="30" value="120">
   <label for="bathRecover" class="bar">Spent liquor returned <b id="bathPct"></b></label>
   <input type="range" id="bathRecover" min="0" max="100" step="5" value="100">
   <label for="bathBleed" class="label">Remaining spent liquor</label>
   <select id="bathBleed"><option value="reuse">Slag cement · reuse water</option><option value="separate">Slag cement · export water</option><option value="export">Pipe to another factory</option></select>
   <label class="pick"><input type="checkbox" id="bathLocal" checked>Make chemicals on site</label>
   <label class="pick"><input type="checkbox" id="bathGypsum">Turn gypsum into concrete</label>
   <label class="pick"><input type="checkbox" id="bathSmelt">Smelt all scrap into ingots</label>
  </aside>
 </div>
 <section class="grid">
   <article><div class="rateCard" id="bathCausticIcon"><div><span class="label">Caustic Soda</span><b><span id="bathCaustic"></span> m³ / min</b></div></div><p class="hint" id="bathChemNote"></p></article>
   <article><div class="rateCard" id="bathWaterIcon"><div><span class="label">Fresh water</span><b><span id="bathWater"></span> m³ / min</b></div></div><p class="hint" id="bathWaterNote"></p></article>
   <article><div class="rateCard" id="bathOutletIcon"><div><span class="label" id="bathOutletLabel"></span><b id="bathOutlet"></b></div></div><p class="hint" id="bathOutletNote"></p></article>
 </section>
 <div class="sectionTitle"><h2>What crosses the site boundary</h2><small>PER MINUTE</small></div>
 <section class="grid">
   <article><h3>Bring in</h3><div id="bathIn"></div></article>
   <article><h3>Ship out or use nearby</h3><div id="bathOut"></div></article>
 </section>
 <div class="sectionTitle"><h2>Machine settings</h2><small id="bathCount"></small></div>
 <p class="hint">Choose a recipe to inspect its bill. Each group shares its load equally. Values assume steady flow, enough power and uninterrupted outlets.</p>
 <div id="bathLoads" class="loadGroup"></div>
 <p id="bathStart" class="flag"></p>`;
 p.append(ui);
 const q=id=>ui.querySelector('#bath'+id),put=(id,v)=>{q(id).textContent=v};
 const station=(key,id,caption)=>{
  const tile=btn('',key?tap(key):()=>recipePopup(lookup.get('BayerReturn')),'node'),n=el('b');n.id='bath'+id;
  tile.append(key?img(key):pic('Mixer'),caption,n,el('small','m³ / min'));return tile
 };
 q('Diagram').append(station('DigestLiquor','Demand','Digestion liquor'),el('span','→','arrow'),
  station('SpentLiquor','Spent','Spent liquor'),el('span','→','arrow'),
  station(null,'Back','To regeneration'));
 q('CausticIcon').prepend(img('Caustic'));
 q('WaterIcon').prepend(img('Brine'));
 q('OutletIcon').prepend(img('Gypsum'));
 function update(){
  const ore=+q('Ore').value,recovery=+q('Recover').value/100;
  const local=q('Local').checked,gypsum=q('Gypsum').checked,smelt=q('Smelt').checked,bleed=q('Bleed').value;
  const v=bathBalance(id=>lookup.get(id),ore,recovery,local,bleed,gypsum,smelt);
  const reused=bleed==='reuse'?(v.products.Water||0):0;
  put('Feed',fmt(ore)+' / min');put('Pct',fmt(100*recovery)+'%');
  for(const id of ['Scrap','Demand','Spent','Back','Fresh','Caustic','Water'])put(id,fmt(v[id.toLowerCase()]));
  put('Return',fmt(v.returned));q('Meter').style.width=(100*v.returned/v.demand)+'%';
  q('Bleed').disabled=v.divert<1e-7;
  const fraction=fmt(v.returned/v.demand*100);
  const reward=v.divert<1e-7?'The entire spent stream goes back to the mixers.':fmt(v.divert)+' m³/min of spent liquor '+(bleed==='export'?'must leave by pipe.':'feeds the slag cement line.');
  put('Note',reward+' Regeneration covers '+fraction+'% of the digestion liquor demand.');
  put('ChemNote',local?'Electrolysis produces '+fmt(v.products.Bleach)+' bleaching powder per minute. Divert it to etching or paper production.':'Import the caustic soda and any salts and quicklime for the return line. Their upstream machines are excluded.');
  put('WaterNote',reused>0?'Slag cement returns '+fmt(reused)+' m³/min toward a total of '+fmt(v.feeds.Water)+' m³/min. Give the return priority over pump water.':(v.output.Water?'Route '+fmt(v.output.Water)+' m³/min from the slag line to a separate water consumer.':'Water goes into fresh liquor'+(local?', brine':'')+(recovery>0?' and regeneration.':'.')));
  const cement=v.output.Desc_Cement_C||0,plaster=v.output.Gypsum||0;
  put('OutletLabel',cement?'Concrete':'Gypsum');put('Outlet',fmt(cement||plaster)+' / min');
  put('OutletNote',cement?'Allow '+fmt(v.input.Clinker)+' clinker per minute for cement.'+(plaster?' The site also releases '+fmt(plaster)+' gypsum per minute.':''):plaster?'Use the gypsum with clinker at an Assembler or ship it to a concrete plant.':'No gypsum or concrete leaves this layout.');
  q('In').replaceChildren(list(v.input));q('Out').replaceChildren(list(v.output));
  const loads=q('Loads');loads.replaceChildren();
  let count=0;
  for(const {r,load} of v.loads){
   const machines=Math.max(1,Math.ceil(load-1e-9)),clock=100*load/machines;count+=machines;
   const b=btn('',()=>recipePopup(r),'plantRate'),row=el('span'),bar=el('i'),fill=el('b');
   row.append(el('b',r.name),el('strong',machines+' × '+fmt(clock)+'%'));
   fill.style.width=clock+'%';bar.append(fill);
   b.append(row,el('small',r.station.split(' / ')[0]),bar);loads.append(b)
  }
  put('Count',count+' MACHINES');
  const prime=Math.ceil(v.firstLoad-1e-9),per=100*v.firstLoad/prime;
  put('Start','Start with fresh liquor. At this feed rate, '+prime+' fresh '+(prime===1?'mixer':'mixers')+' at '+fmt(per)+'% can supply the entire line while the pipes fill. '+(v.returned?'Once the return is flowing, reduce the fresh supply to '+fmt(v.fresh)+' m³/min. ':'')+'Keep room for every second output. Rate calculations exclude pipe fill and transport delays.');
 }
 for(const key of ['Ore','Recover','Bleed','Local','Gypsum','Smelt'])q(key).addEventListener('input',update);
 update()
}
