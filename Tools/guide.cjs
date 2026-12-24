'use strict';
// Compile a self-contained, printable reference straight from the shipping bills.
const fs=require('fs'),path=require('path'),{items,buildings,recipes,schematics,phases,fluids}=require('./catalog.cjs');
const {name,labels,prose}=require("./labels.cjs");
const {layout}=require('./Art/access.cjs');
function deckNotes(b){
 const d=layout(b);
 if(!d)return '';
 return '<p><b>Walkway</b> &nbsp; 4 m'+(d.ladders.length===2?' · Upper landing '+d.ladders[1][3]/100+' m':'')+'</p>'
}
const src=path.resolve(__dirname,'../Design'),root=path.resolve(src,'../../..'),out=path.join(root,'output/Highwater-1.4.0'),read=k=>fs.readFileSync(path.join(src,k),'utf8');
const plans=JSON.parse(read('checks.json')).goals,starts=JSON.parse(read('startup.json'));
fs.mkdirSync(out,{recursive:true});
const fmt=v=>Math.round(100*v)/100,alias=name;
const bill=(a,f=1)=>Object.entries(a).map(([n,v])=>`${fmt(v*f)}${fluids.includes(n)?' m³':''} ${alias(n)}`).join(' + ');
const entry=k=>schematics.find(s=>s.id===k);
const png=k=>fs.readFileSync(path.join(root,'tmp/HWArt11/Raw/I_'+k+'.png')).toString('base64');
const icon=(k,b=false)=>`<img alt="" width="72" height="72" src="data:image/png;base64,${png(b?k:'P_'+items.find(p=>p.n===k).id)}">`;
const table=(titles,rows)=>`<div class="scroll"><table><thead><tr>${titles.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
const grid=(a,fn)=>'<div class="grid">'+a.map(fn).join('')+'</div>';
const breakdown=require('./intake.cjs');
const intake=fs.readFileSync(path.join(__dirname,'intake.html'),'utf8').replace('/*FLOWS*/',()=>JSON.stringify(breakdown)).replace('/*ROWS*/',()=>breakdown.branchesByItem.map(o=>'<div class="route"><img src="data:image/png;base64,'+png('P_'+o.id)+'" alt=""><div><strong>'+o.title+'</strong><small>'+o.machine+'</small></div><div><span class="use"></span><div class="flow"><i></i></div></div><span class="links"></span></div>').join(''));
const title=(num,n,id)=>`<h2 id="${id}"><small>${num} &nbsp; / &nbsp; HIGHWATER</small>${n}</h2>`;
const keys=[...items.map(i=>i.n),...Object.keys(require('./catalog.cjs').raw)].sort((a,b)=>b.length-a.length);
function schedule(row){return row.replace(new RegExp('\\b('+keys.join('|')+')(?! Ore)\\b','g'),name)}
const note=[
 'Run ten shapes in parallel. Three support frames and three cable drums become three hoists. Three valves split between one pump and its two spares.',
 'Keep the hoists. Bolt on one governor apiece. An Ore Separator takes the original belt and feeds 75 Iron Concentrate and 15 Tin Concentrate per minute into separate furnaces.',
 'Bolt a compressor to each winch. Leave the kiln gas outlet accessible. Mineral paper can take the gas now and save 24 copper ore per minute with both patents active.',
 'Each traction unit takes a cold head. Split light oil between seals and coolant. If the paper hall is already drawing kiln gas, reserve space for a gas top-up kiln.',
 'Wash bauxite. Both alumina and red sand have a home in trim vanes. Pair a sky rudder with each line condenser, then send three intake louvers and one original pump kit to the last gantry.'
];
const voice=JSON.parse(read('radio.json')),wave=JSON.parse(read('audio.json'));
const library=Object.entries(voice).map(([key,lines])=>{
 const phase=phases[Number(key.at(-1))-1],s=entry(key);
 return {key,name:s?s.title:phase.n,group:s?s.t?'HUB':s.tree===4?'Patents':'MAM':key.startsWith('Order')?'Deliveries':'Trials',
 caption:lines.join(' '),duration:Math.ceil(wave[key].seconds),data:fs.readFileSync(path.join(__dirname,'../Resources/Voice',key+'.wav')).toString('base64')};
});
const manual=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Highwater · Field guide</title>
<style>
*{box-sizing:border-box}html{scroll-padding-top:72px}body{background:#f6f5ee;color:#163439;margin:0;font:16px/1.55 "Segoe UI",system-ui,sans-serif}header{background:#10343a;color:#fcf6df}main,header>div,nav>div{max-width:1160px;margin:auto;padding:0 4vw}header>div{padding-block:52px;display:flex;align-items:center;gap:4vw}header img{width:clamp(130px,25vw,290px);height:auto;filter:drop-shadow(0 22px 14px #091f25b0)}header p{max-width:580px;font-size:19px;color:#c2e7df}h1{font-size:clamp(44px,8vw,104px);letter-spacing:-.065em;line-height:1.05;margin:14px 0}nav{position:sticky;top:0;background:#df6431;z-index:1}nav>div{display:flex;gap:23px;overflow:auto;padding-block:12px}nav a{font-weight:700;text-decoration:none;color:#152b2c;font-size:14px;white-space:nowrap}nav a:hover{text-decoration:underline}main{padding-bottom:80px}main>p,li{max-width:790px}h2{font-size:clamp(30px,4vw,44px);line-height:1.2;letter-spacing:-.04em;margin:60px 0 20px}small{display:block;color:#18645e;font:700 12px/1.4 Consolas,monospace;letter-spacing:1.3px;margin-bottom:8px;text-transform:uppercase}header small{color:#ffb286}h3{margin:0 0 6px;font-size:21px;letter-spacing:-.02em;line-height:1.25}h4{font-size:18px;margin:28px 0 8px}.scroll{overflow:auto}table{border-collapse:collapse;width:100%;background:#fffef8;font-size:14px;margin:8px 0 18px;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:10px;border-bottom:1px solid #d7e2da}th{background:#1b474a;color:#fffef8;white-space:nowrap}td:first-child{font-weight:600}td{min-width:72px}td:nth-child(2){min-width:130px}tr:hover{background:#e7f2e9}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:14px}article,details{background:#fffef9;border:1px solid #d5dfd6;padding:20px;break-inside:avoid}article img,summary img{float:right;margin:0 0 6px 14px}article p{margin:8px 0;font-size:15px}details{margin:10px 0}details[open]{border-left:4px solid #df6431}summary{cursor:pointer;color:#17575a;font-weight:700}code{overflow-wrap:anywhere;font-size:14px}blockquote{background:#dbede3;border-left:4px solid #13726b;margin:25px 0;padding:17px 22px}em{color:#935525;font-style:normal}a{color:#125d64}.step{border-top:2px solid #195458;padding-top:24px;margin-top:30px}.step>img{float:right; width:110px;height:110px;margin-left:14px}.step h3{font-size:27px}.step p{max-width:750px}input{padding:12px;border:1px solid #34736e;font:inherit;width:100%;margin-bottom:12px}span.tag{display:block;color:#42736b;font-size:12px}@media(max-width:580px){header>div{padding-block:29px}header img{display:none}td,th{padding:8px}.step>img{width:75px;height:75px}}@media print{nav,input{display:none}body{background:white;font-size:11pt}h2{break-after:avoid}tr{break-inside:avoid}.scroll{overflow:visible}table{font-size:9pt}header{background:#fff;color:#163439}header p{color:#163439}header img{filter:none}details{break-inside:auto}th{color:#163439}small{letter-spacing:0}}
audio{width:100%;margin:12px 0}select{padding:12px;font:inherit;background:#fffef8;width:100%;color:#163439}#call{color:#a24620}#broadcast{margin-top:16px;border-top:4px solid #14554c}#spoken{font-size:18px;max-width:680px}summary{min-height:28px}nav a{flex-shrink:0}@media(max-width:620px){nav>div{gap:6px 14px;flex-wrap:wrap;padding-block:7px}nav a{font-size:13px}h2{scroll-margin-top:5px}td,th{font-size:13px}}@media print{#s7,#broadcast,select,audio{display:none}}
${fs.readFileSync(path.join(__dirname,'panel.css'),'utf8')}</style><header><div><section><small>Field guide &nbsp; / &nbsp; Steam Win64 &nbsp; / &nbsp; 1.4.0</small><h1>Highwater</h1><p>Build a hoist, a pump and the factory that will still be making them when you send a cloud engine into orbit.</p></section>${icon('Hearth',true)}</div></header>
<nav><div>${['First shift','Landings','Orders','HUB','Works','Research','Recipes','Radio'].map((n,i)=>`<a href="#s${i}">${n}</a>`).join('')}<a href="#plan">Planner</a></div></nav><main>
${title('01','First shift','s0')}
<p>Close Satisfactory. Use the Steam build 1.2.6 CL 523335 on Windows with SML 3.12.1. Extract the <b>Highwater</b> folder from the Steam ZIP into <code>Satisfactory/FactoryGame/Mods/</code>. Check that <code>Mods/Highwater/Highwater.uplugin</code> exists. Keep a separate mod profile for this campaign.</p>
<blockquote><b>Start a fresh save.</b> Highwater changes all five Space Elevator orders whenever it is loaded. Keep Satisfactory Plus and other progression overhauls in separate profiles. Switch back to the original profile before opening old saves.</blockquote>
<ol><li>Finish the normal HUB tutorial or skip onboarding. Buy <b>Basic Metalworking</b> in Tier 1 for 5 vanilla iron plates and 5 rods. Use the normal construction, logistics and mining milestones alongside these orders.</li>
<li>Use the Crushed Iron Ore and Wrought Iron Ingot recipes at the Craft Bench. One Ore Crusher and two Smelting Furnaces take 20 Iron Sheets and 16 Iron Channels. Crush 64 ore and smelt 63. You’ll have one unit of crushed ore and one ingot left over.</li>
<li>Build a Wind Turbine Mk.1 with 12 vanilla plates, 8 rods and 20 wire. Feed one Ore Crusher from one normal node or two impure nodes. Share its output between the two Smelting Furnaces. Use power poles to connect the three loads. A separate line for construction stock keeps the elevator line running.</li>
<li>Use 12 more Iron Sheets and 8 Iron Channels to unlock Structural Parts. If underclocking is unavailable, let full output belts stop machines. Keep room for the ingot splitter, six Rolling Mills, four Machining Centers and six Mechanical Assemblers.</li></ol>
<h4>Power before expansion</h4>
<p>The starter uses 12 MW for the machines and up to 10 MW for two Mk.1 miners. One 24 MW turbine covers these loads. The full Intake line has 19 machines. With every dial at 100% they can draw 94 MW before mining. Reserve five turbines for 120 MW. Once underclocking is available the scheduled machines use about 51.5 MW before mining, so three turbines cover that line and two miners.</p>
<h4>Shopping list from a fresh start</h4>
<p>Each row is a cumulative total. Keep the vanilla plates, rods and wire separate from the Iron Ore going into Highwater. The list excludes regular infrastructure, belts, miners, power poles, MAM research and the Space Elevator building.</p>
${table(['Target','Iron Ore','Iron Plates','Iron Rods','Wire'],require('./first-shift.cjs').rows)}
<p>Use <b>F8</b> with the menus closed to check your next HUB bill against your backpack. <b>F7</b> shows rated outputs, seconds per batch and missing inputs after Machine Diagnostics. At Ore Processing, connect a Mk.2 belt to the separator’s 75/min concentrate port before splitting it. The 15/min tin port fits a Mk.1.</p>
<p><a href="Highwater%20Parts.html">Compare the 80 parts and see where they go</a> &nbsp; · &nbsp; <a href="Highwater%20Model%20Viewer.html">Inspect the models in 3D</a></p>
${intake}
<h4>Read the plant at a glance</h4><p>A luminous ring travels between three bands by the corner of every machine. The top band means the plant is running, the middle means it is waiting, and the bottom indicates standby or a power loss. The drive slows to a stop when the line stalls. Press F7 after researching Machine Diagnostics for a closer diagnosis.</p>
<p>Iron Ore is the input called “Banded ore” in the original design notes. Highwater uses Wrought Iron Ingots. Vanilla Iron Ingots still supply your existing equipment recipes. Warm white lamps mark belt inputs. Cyan lamps mark outputs. Power plugs sit along the long edge.</p>
${title('02','Choose a landing','s1')}
<p>The test world contained 19 tagged starts. The ranges below measure horizontal distance in metres to enough ore for each order. They account for node purity and the 60/min Mk.1 belt limit. They omit cliffs, hostile wildlife, caves and walking routes.</p>
${table(['Area','Starts','Intake iron','Add copper','Nearest coal','Nearest bauxite'],[['Grass Fields',5,'209–300','209–504','311–794','1,468–1,821'],['Rocky Desert',3,'229–375','235–600','816–951','402–1,033'],['Northern Forest',2,'363–390','363–390','999–1,031','1,185–1,376'],['Dune Desert',9,'27–260','177–372','41–655','1,826–2,762']])}
<p><b>Grass Fields</b> is a good first build. Merge two impure belts if that saves a walk. The <b>Rocky Desert</b> pays off when you need bauxite. In the <b>Northern Forest</b>, build the iron line below the cliffs and reserve a coal corridor. In the <b>Dune Desert</b>, reserve space for freight from the west before covering the sand with foundations.</p>
<p>Look for cassiterite near iron country. The survey checks eight areas when you approach. It needs relatively flat ground, away from ore nodes and buildings. A Smelting Furnace can reduce it directly to tin. You can complete the campaign using only the original iron nodes for both metals.</p>
${title('03','Keep the old lines running','s2')}
${fs.readFileSync(path.join(__dirname,'planner.html'),'utf8').replace('/*SOLVER*/',()=>read('works.js')).replace('/*TITLES*/',()=>JSON.stringify({...labels,...Object.fromEntries(recipes.map(r=>[r.name,r.title])),...Object.fromEntries([...items,...buildings,...schematics].map(b=>[b.n,b.title]))}))}
<h4>Run a two-minute trial</h4><p>Press <b>F8</b> to see the elevator order and the last 120 seconds of output from all Highwater factories. Each of the first four trials requires six of its main product and two pump kits in the same rolling window. Cloudbreak needs two cloud engines. No special belt, menu or delivery is required. Finishing a trial earns a permanent mark and a radio call. You can still fill the elevator at any speed.</p>
<p>The tally counts fresh machine output. Opening crates, moving inventory and crafting by hand earn no credit. The window starts empty after loading a save. A trial mark stays on the board when you change factory layouts.</p>
<p>These are default production targets. The listed MW cover processing at the planned clocks. Add power for extraction, pumps, transport and startup. Cold starts are simulations with empty buffers, instant transport, continuous power and room for excess material.</p>
${phases.map((p,i)=>{
 let z=plans[i],s=starts[i].done,rows=read('factory-schedules.csv').replace(/Banded ore/g,'Iron Ore').split(/\r?\n/).filter(x=>x.startsWith('"'+(i+1)+'",')).map(x=>x.slice(1,-1).split('","').slice(1,7)).map(x=>[name(x[0]),name(x[1]),x[2],fmt(+x[3])+'%',schedule(x[4]),schedule(x[5])]);
 return `<section class="step">${icon(Object.keys(p.i)[0])}<small>Order 0${i+1} / ${z.shops} machines / ${Math.ceil(z.MW)} MW</small><h3>${p.n}</h3><b>${bill(p.i)}</b><p>${prose(note[i])}</p><p><b>Supply per minute</b> &nbsp; ${bill(z.ratios)}<br>Simulated cold start &nbsp; ${Math.floor(s/60)} min ${s%60} s</p><details><summary>Open the machine schedule</summary>${table(['Job','Building','Count','Each','Total in / min','Total out / min'],rows)}</details></section>`
}).join('')}
${title('04','HUB milestones','s3')}
${grid(schematics.filter(s=>s.t),s=>`<article>${icon(s.icon)}<small>Tier ${s.t}</small><h3>${s.title}</h3><p><b>${bill(s.i)}</b></p><p>${s.text}</p></article>`)}
${title('05','The works','s4')}
<p>On the larger machines, look for the gap in the yellow rail above the operator panel. Aim a walkway at the centre of that edge, 4 m above the foundation. Leave room below for the ladder. Heights below are measured from the machine base.</p>
${grid(buildings,b=>`<article>${icon(b.id,true)}<small>${b.w/800} × ${b.l/800} foundations &nbsp; / &nbsp; ${b.h/100} m high &nbsp; / &nbsp; ${b.ports[0]<0?'+':''}${Math.abs(b.ports[0])} MW</small><h3>${b.title}</h3><p>${b.desc}</p><p><em>${entry('Hub'+b.gate).title}</em> · ${bill(b.i)}</p><p>Belts ${b.ports[1]} in / ${b.ports[2]} out &nbsp; Pipes ${b.ports[3]} in / ${b.ports[4]} out</p>${deckNotes(b)}</article>`)}
${title('06','MAM research','s5')}
<p>Research Machine Diagnostics, then point at a machine and press <b>F7</b>. The panel follows your aim. Tracking restarts when you look away. Later studies add stock counts, downtime, elevation and a tin locator.</p>
<p>For one survey stamp, exchange three hoists and a pump kit at a Mechanical Assembler. One hard drive makes two stamps in a Machining Center and is consumed. Later, use paper or inspection records. Each patent opens a pair of recipes. The originals remain available.</p>
<h4>When is a patent worth a rebuild?</h4>
<p>These changes assume both recipes in a single patent are active at the default delivery rate. Values are per minute. You can also use just one recipe.</p>
${table(['Order','Patent','Savings','Extra supply'],[
 ['Incline','Mountain haulage','12 copper, 24 limestone, 15 coal, 24 m³ water','14.4 iron ore'],
 ['Incline','Mineral paper','24 copper, consumes all 15 m³ of spare kiln gas','30 limestone and 30 m³ water'],
 ['Cold front','Mineral paper','24 copper','60 limestone, 15 coal and 30 m³ water'],
 ['Cold front','Dry cooling','60 m³ water','15 coal and 30 m³ crude oil. Handle 15 spare resin.'],
 ['Cloudbreak','Airframe shop','54 bauxite, 6 quartz, 17 coal and 48 m³ water','20 iron ore. Allow six more machines.']
])}
<blockquote><b>Leave a branch on the gas line.</b> During Incline the clinker kiln makes 15 m³ of gas every minute. The paper mill can take the lot. At Cold front those same 15 m³ will make exactly the coolant for three cold heads. Keep the paper mill by adding two Rotary Kilns running Kiln Gas Recovery at 75% each, or bring back 24 copper ore per minute and switch the paper line off.</blockquote>
${['Factory Diagnostics','Fluid Processing','Freight Logistics','Quality Control','Alternate Recipes'].map((n,j)=>`<h4>${n}</h4>${table(['Study','Requires','Cost','Result'],schematics.filter(s=>s.tree===j).map(s=>[s.title,s.parent.map(k=>entry(k).title).join(' + '),bill(s.i),s.text+' '+s.recipes.map(k=>recipes.find(r=>r.id===k).title).join(' · ')]))}`).join('')}
${title('07','All 102 processes','s6')}
<p>All quantities are per batch. The seconds refer to one machine at 100%. Check the HUB or MAM entry in the last column for the unlock.</p>
<input type="search" aria-label="Filter recipes" placeholder="Find a part, building or unlock" id="lookup">
<div id="jobs">${table(['Recipe','Building','Seconds','Inputs','Outputs','Unlock'],recipes.map(r=>[r.title,r.station+(r.hand?'<span class="tag">Also by hand</span>':''),r.s,bill(r.i),bill(r.o),entry(r.gate).title]))}</div>

${title('08','ADA radio archive','s7')}
<p>Highwater has 40 original voice lines. The game queues them around other story messages and respects the master and dialogue volumes. Use <b>Ctrl + F8</b> to repeat the last line or <b>Alt + F8</b> to clear incoming calls. Turning off narrative messages suppresses these calls.</p>
<article id="broadcast"><small>Offline player / includes late-game spoilers</small>
<select aria-label="Choose a call" id="station">${library.map((v,i)=>'<option value="'+i+'">'+v.group+' / '+v.name+' ('+v.duration+' s)</option>').join('')}</select>
<audio controls preload="none" id="call" aria-label="Voice preview"></audio><p id="spoken"></p>
</article><p>Google Cloud Text-to-Speech · US English WaveNet C · Original Highwater scripts. Press play to hear the selected recording. The radio works offline.</p>
<p>Field guide 1.4.0 · Windows Steam · Single-player</p>
<script>const library=${JSON.stringify(library)},station=document.getElementById('station'),player=document.getElementById('call');
function tune(){player.pause();const v=library[+station.value];document.getElementById('spoken').textContent=v.caption;player.src='data:audio/wav;base64,'+v.data}
station.addEventListener('change',tune);tune()</script>
</main><script>document.querySelector('#lookup').oninput=e=>{for(let tr of document.querySelectorAll('#jobs tbody tr'))tr.hidden=!tr.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim())}</script></html>`;
fs.writeFileSync(path.join(out,'Highwater Field Guide.html'),manual);
for(let k of ['factory-schedules.csv','landing.csv'])fs.writeFileSync(path.join(out,k),k==='landing.csv'?read(k).replaceAll('Banded ore','Iron Ore'):read(k).split(/\r?\n/).map((row,i)=>!i||!row?row:row.split('\",\"').map((v,j)=>j===1||j===2?name(v):j===5||j===6?schedule(v):v).join('\",\"')).join('\n'));
