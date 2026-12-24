'use strict';
const db=require('./database.cjs'), assert=require('assert/strict');
module.exports=d=>{
 const {recipes,buildings,schematics,items,stock}=d;
 d.industrialProducts=require('./parts701.cjs');
 const get=(a,id)=>{let x=a.find(x=>x.id===id);assert(x,id);return x};
 const drop=new Set(['HandPick','MarlBreak','Directiron','Copper','ShaleBreak']);
 d.retiredJobs=[...drop];
 recipes.splice(0,recipes.length,...recipes.filter(x=>!drop.has(x.id)));
 const rename=(id,title)=>Object.assign(get(recipes,id),{title,name:title});
 for(const [id,title] of Object.entries({Meal:'Ground Chalk',WireRod:'Copper Rod',CopperBreak:'Crushed Chalcopyrite',QuartzBreak:'Quartz Sand',GoldBreak:'Caterium Concentrate',VioletBreak:'SAM Concentrate',SulfurBreak:'Refined Sulfur',GreenWash:'Uranium Concentrate'}))rename(id,title);
 get(items,'Shale').note='Use as boiler fuel or screen it into coking coal and fines.';
 get(buildings,'Hearth').desc='Smelt crushed siderite directly into iron billets or feed enriched iron concentrate. Crushed chalcopyrite yields blister copper.';
 get(items,'CuRod').title='Copper Rod';
 get(items,'LimeMeal').title='Ground Chalk';
 get(items,'Copper').title='Blister Copper';
 get(items,'Marl').note='Soft carbonate rock. Grind chalk for concrete or feed it directly to the kiln.';
 get(items,'Chalcopyrite').note='Crush for blister copper production or roast with flux to recover copper matte.';
 get(items,'Quartzite').note='Crush for quartz sand or grade for additional silica grit.';
 const canonical=d.canonical={Desc_Coal_C:'Shale',Desc_OreIron_C:'Siderite',Desc_Stone_C:'Marl',Desc_IronIngot_C:'Iron',Desc_CopperIngot_C:'Copper'};
 const key=k=>canonical[d.raw[k]?.split('/').at(-1)+'_C']||canonical[k]||k;
 const remap=b=>{let r={};for(let [k,n] of Object.entries(b))r[key(k)]=(r[key(k)]||0)+n;return r};
 for(const x of [...recipes,...stock,...buildings,...schematics,...d.phases]){
  for(const side of ['i','o'])if(x[side])x[side]=remap(x[side]);
  for(const f of ['name','title','text','desc'])if(x[f])x[f]=x[f].replace(/ground limestone/gi,'Ground Chalk').replace(/limestone/gi,'chalk').replace(/crushed iron ore/gi,'crushed siderite').replace(/iron ore/gi,'siderite').replace(/copper ore/gi,'crushed chalcopyrite').replace(/copper wire rod/gi,'copper rod');
 }
 get(stock,'Recipe_IngotIron_C').o={Iron:1};
 get(stock,'Recipe_Concrete_C').i={LimeMeal:3};
 get(recipes,'Meal').i={Marl:6};get(recipes,'Meal').o={LimeMeal:3};
 // One input lane at the mixer. Keep six chalk per pair of blocks.
 get(stock,'Recipe_Concrete_C').title='Chalk Concrete';
 get(stock,'Schematic_1-1_C').i={Sheet:30,Channel:20,Desc_Cement_C:60};
 get(stock,'Schematic_1-2_C').i={Sheet:40,Gear:8,CuRod:20};
 get(stock,'Schematic_1-3_C').i={Core:3,Spindle:10,CuRod:12,Rivets:24};
 get(stock,'Schematic_2-1_C').i={Trestle:6,Casing:6,Flywheel:8,Loom:4};
 require('./recipe-review.cjs')(d);
 require('./copper-works.cjs')(d);
 get(items,'Aluminium').title='Aluminium-Copper Alloy';
 const move=(no,code,jobs,plants=[])=>{
   const x=get(stock,'Schematic_'+code+'_C');assert(!x.grant);x.grant='Hub'+no;
   schematics.push({id:x.grant,n:x.title,stock:x.path,t:Number(code[0]),i:x.i,icon:x.icon,title:x.title,text:x.text,parent:[],recipes:[],builds:[]});
   for(const job of jobs)get(recipes,job).gate=x.grant;
   for(const plant of plants)get(buildings,plant).gate=no;
 };
 move(11,'1-3',['MountSection','QuartzBreak','GoldBreak','SulfurBreak','VioletBreak']);
 move(12,'3-1',['ScreenCoal','CoalSteam','CokeSteam','ExpandSteam','RecoverWater','AshCement','CureAsh','CastPanel'],['Boiler','SteamTurbine']);
 move(13,'3-3',recipes.filter(r=>r.gate==='Hub4'&&r.id.startsWith('Lift')).map(r=>r.id).concat(['RimTurn','Strand']),['Ropeway']);
 move(14,'3-2',['MineStone','MineCopper','MineIron','MineCoal'],['MineHead']);
 move(15,'5-4',[],['Filler']);
 move(16,'8-1',['GreenWash']);
 move(17,'9-2',['PrintedServo','PrecisionDrive','PhotoServo']);
 get(schematics,'Petrology').parent.push('Hub11');
 for(const x of stock.filter(x=>x.kind==='schematic')){
  x.title=db.steps[x.id].title;
  if(x.grant){
   const s=get(schematics,x.grant);
   Object.assign(s,{title:x.title,n:x.title,i:x.i||{},recipes:recipes.filter(r=>r.gate===s.id).map(r=>r.id),builds:buildings.filter(b=>'Hub'+b.gate===s.id).map(b=>b.id)});
   x.text=s.text='Unlocks '+[...s.builds.map(id=>get(buildings,id).title),...s.recipes.map(id=>get(recipes,id).title)].slice(0,6).join(', ')+'.';
  }
 }
 for(const site of d.siteKits){site.after=remap(site.after);site.description=site.description.replace(/limestone/gi,'chalk')} for(const a of items){
  a.makes=recipes.filter(x=>x.o[a.n]).map(x=>x.machine);
  a.uses=recipes.filter(x=>x.i[a.n]).map(x=>x.name);
  a.stockUses=stock.filter(x=>x.i?.[a.n]).map(x=>x.title);
 }
};





