'use strict';
const db=require('./database.cjs'),{seams}=require('./seams.cjs'),assert=require('node:assert/strict');
module.exports=function expedition(d){
 const {items,recipes,schematics,stock,raw,buildings}=d;
 const by=(xs,id)=>{const x=xs.find(y=>y.id===id);assert(x,id);return x};
 const r=id=>by(recipes,id),s=id=>by(schematics,id),b=id=>by(buildings,id);
 const job=(id,title,plant,gate,sec,i,o,hand=false,motion='')=>{
  const a=b(plant);
  recipes.push({id,title,name:title,gate,s:sec,i,o,hand,machine:a.n,station:a.title});
  if(motion)d.motionAliases.push({id:'HWMake'+id,to:plant,motion});
 };
 // A vein is an input. A sorted lot is an industrial commodity. The latter
 // retains the stock class so unrelated production and delivery checks work.
 for(const [source,id,title] of seams){
  const path=db.pathOf[source],ore=Object.keys(raw).find(k=>path.endsWith(raw[k]))||source;
  if(!raw[ore])raw[ore]=path;
  by(items,id).host=ore;
  const mine=recipes.find(x=>x.node===ore);
  if(mine){mine.node=id;mine.title=mine.name=title+' Extraction';mine.o=Object.fromEntries(Object.entries(mine.o).map(([k,n])=>[k===ore?id:k,n]));}
  for(const line of d.ropeways.filter(l=>l.send===ore)){
   line.send=id;line.title=title;
   for(const k of line.jobs){
    const x=r(k);for(const side of [x.i,x.o])if(side[ore]){side[id]=side[ore];delete side[ore];}
    x.title=x.name=x.title.replace(/Iron Ore|Copper Ore|Limestone|Coal|Raw Quartz|Quartz|Bauxite/,title);
   }
  }
 }
 r('Crush').i={Siderite:4};r('Crush').title='Crushed Siderite';
 job('HandPick','Selected Iron Ore','Toolbench','Hub0',5,{Siderite:3},{'Banded ore':2},true,'Spindle');
 job('CopperBreak','Copper Ore','Breaker','Hub0',4,{Chalcopyrite:4},{'Copper ore':4},true,'Crush');
 job('MarlBreak','Limestone','Breaker','Hub0',3,{Marl:3},{Limestone:3},true,'Crush');
 job('ShaleBreak','Graded Coal','Breaker','Hub0',4,{Shale:4},{Coal:4},true,'Crush');
 job('QuartzBreak','Quartz Fragments','Breaker','Hub0',5,{Quartzite:4},{Quartz:3},true,'Crush');
 job('SulfurBreak','Sulfur Crystals','Toolbench','Hub0',5,{Brimstone:3},{Desc_Sulfur_C:2},true,'Spindle');
 job('GoldBreak','Caterium Ore','Breaker','Hub0',6,{Auriferite:4},{Desc_OreGold_C:3},true,'Crush');
 job('VioletBreak','SAM Nodules','Toolbench','Hub0',8,{Breccia:4},{Desc_SAM_C:3},true,'Spindle');
 job('BauxiteScreen','Laterite Screening','Shaker','Hub6',6,{Laterite:6},{Bauxite:5,Grit:2},false,'Gravitysplit');
 job('GreenWash','Uraninite Separation','Washdeck','Hub8',8,{Veinstone:8,Water:12},{Desc_OreUranium_C:8,Gangue:2});
 // With 60/min of siderite there is a choice between 60 crushed, or
 // 70 crushed + 20 screenings. At 100% one classifier takes this whole bleed.
 job('ScreenIron','Siderite Classification','Shaker','Hub1',6,{Siderite:6},{Crush:7,Gangue:2},false,'Gravitysplit');
 job('WindSand','Air Classification','Shaker','Hub1',9,{Gangue:3},{Grit:2,BlackSand:1},false,'Gravitysplit');
 job('PanTin','Tin Sand','Shaker','Hub4',12,{BlackSand:2},{Cassiterite:1,Grit:1},false,'Gravitysplit');
 job('QuartzSort','Quartz Grading','Shaker','Study10',6,{Quartzite:5},{Quartz:6,Grit:1},false,'Gravitysplit');
 job('RoastMatte','Copper Matte','Kiln','Hub4',8,{Chalcopyrite:8,Flux:2},{CopperMatte:6},false,'Clinker');
 job('CleanCopper','Matte Separation','Washdeck','Hub4',8,{CopperMatte:6,Water:8},{'Copper ore':10,BlackSand:1});
 job('KilnFlux','Flux Granules','Fittingtable','Hub1',6,{Grit:2,Limestone:3},{Flux:4},false,'Trestle');
 job('FireLiner','Liner Firing','Kiln','Hub4',12,{Flux:4,Grit:2},{Liner:3},false,'Clinker');
 job('LinerReclaim','Reline a Casting Case','Fittingtable','Reface',9,{SpentCase:1,Liner:1,Rivets:4},{Casing:2},false,'Drum');
 job('CableEnds','Crimped Leads','Fittingtable','Hub2',6,{Cable:2,Rivets:2},{Lead:4},true,'Checkvalve');
 job('TieLoom','Loom Assembly','Fittingtable','Hub2',9,{Lead:6,Gauze:2},{Loom:2},true,'Checkvalve');
 job('BackplaneFrame','Relay Backplane','Fittingtable','Hub4',18,{Loom:2,'Switch block':2,Channel:2,Contact:4},{Rack:1},false,'Drum');
 job('CutCore','Cut a Core Sample','Toolbench','Hub0',6,{Siderite:4},{Core:1},true,'Spindle');
 job('MountSection','Mount a Polished Section','Fittingtable','Hub1',9,{Core:2,Grit:2,Sheet:1},{Section:2},true,'Drum');
 job('ReadCore','Log a Drill Run','Fittingtable','Petrology',12,{Section:2,'Copper ore':3,Wire:4},{Log:1},true,'Drum');
 job('IndexJig','Indexing Jig','Fittingtable','Hub3',12,{Spindle:2,Channel:2,Spring:4},{Jig:1},true,'Drum');
 job('TracePattern','Punch a Pattern Card','Fittingtable','Archive',12,{Log:1,Jig:1,'Survey stamp':1},{Pattern:3},true,'Drum');
 job('PhotoPattern','Expose a Pattern Sheet','Cleanbench','Family7',18,{Log:2,'Card stock':4,Foil:2},{Pattern:8});
 job('JigGear','Indexed Gears','Fittingtable','Family1',12,{Jig:1,Iron:6,Rivets:2},{Gear:6},false,'Drum');
 job('RackRewire','Prewired Switchboard','Fittingtable','Family2',12,{Loom:1,Contact:4,Spring:4},{'Switch block':3},false,'Drum');
 job('GoldWash','Calaverite Flotation','Washdeck','Cycle3',8,{Auriferite:6,Water:10},{Desc_OreGold_C:7,BlackSand:1});
 job('Redox','Sulfur Recovery','Kiln','Exchange',12,{Brimstone:8,Flux:2},{Desc_Sulfur_C:9},false,'Clinker');
 job('CoreRead','Fluorite Sorting','Shaker','OpticalSort',10,{Breccia:8},{Desc_SAM_C:10,BlackSand:2},false,'Gravitysplit');
 // Recipes needed from the bench must be craftable before power and before
 // the first delivery. Sample prep is optional for the main campaign.
 for(const id of ['Sheet','Rivets','Crush','Gear','Spindle','Channel'])r(id).hand=true;
 const research=(id,title,tree,x,y,icon,parent,i,text)=>schematics.push({n:title,id,t:0,i,parent,text,icon,tree,x,y,recipes:[],builds:[],title});
 for(const t of schematics)if(t.tree===3)t.y++;
 research('Petrology','Core Library',3,2,0,'Section',['Hub1'],{Section:3,Chalcopyrite:8},'Log a polished section against a copper witness sample. Bring the log to the drawing office or use it to qualify an instrument.');
 s('Petrology').core=true;
 s('Family1').x=2;s('Family4').x=4;
 research('Archive','Recovered Drawings',4,3,0,'Pattern',['Petrology','Study10'],{'Hard Drive':1,Log:2,Jig:1},'Recover the drawing archive from one crash-site drive. Punch three pattern cards at a time with a log, a drill jig and a survey stamp.');
 for(let j=1;j<=7;j++){
  const f=s('Family'+j);f.y++;delete f.i['Survey stamp'];f.i.Pattern=[1,1,2,1,2,3,2][j-1];
  if([1,2,4].includes(j))f.parent.push('Archive');
 }
 for(const [id,cost] of Object.entries({Study01:{Lead:4},Study02:{Loom:2},Study10:{Log:1,Jig:2},Study11:{Rack:1,Section:4},Study12:{Log:6},Cycle1:{Jig:3},Cycle3:{CopperMatte:6},Brick:{Flux:4},Mortar:{Liner:3},HoistTest:{Jig:2},Switchgear:{Rack:2},Certification:{Log:3},OpticalSort:{Section:5}}))Object.assign(s(id).i,cost);
 s('Study10').parent.push('Petrology');
 Object.assign(s('Study12'),{title:'Tin Prospecting',text:'The field instrument locates the nearest tin-bearing siderite. Classify the ore, then pan heavy sand for cassiterite.'});
 for(const [id,cost] of Object.entries({MineHead:{Jig:2},Gantry:{Loom:4},Reactor:{Liner:4},Fractionator:{Liner:6},SteamTurbine:{Loom:2},Accelerator:{Rack:3},Imprinter:{Rack:6},HighMast:{Loom:8},Transmuter:{Rack:4}}))Object.assign(b(id).i,cost);
 b('Breaker').desc='Breaks siderite for the furnace. Also dresses copper, stone, coal, quartz and caterium ores.';
 b('MineHead').desc='Anchor within 24 m of a matching seam. Supply tools and process fluid. Both product belts must be clear. Output follows node purity.';
 by(items,'Crush').title='Crushed Siderite';
 by(items,'Refractory').title='Furnace Brick';r('LiningBrick').title='Furnace Brick';
 const hub=require('./contracts.cjs');
 hub(d);
 for(const t of schematics)t.recipes=recipes.filter(x=>x.gate===t.id).map(x=>x.id);
 for(const rows of [items,recipes,schematics])assert.equal(new Set(rows.map(x=>x.id.toLowerCase())).size,rows.length);
 for(const a of items){
  a.makes=recipes.filter(x=>x.o[a.n]).map(x=>x.machine);
  a.uses=recipes.filter(x=>x.i[a.n]).map(x=>x.name);
  a.stockUses=stock.filter(x=>x.i?.[a.n]).map(x=>x.title);
 }
};
