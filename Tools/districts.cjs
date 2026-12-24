'use strict';
function notes(file){return Object.fromEntries(require('fs').readFileSync(require('path').join(__dirname,'../Design/district-'+file+'.txt'),'utf8').trim().split(/\r?\n/).map(l=>[l.split(' ')[0],l.slice(l.indexOf(' ')+1)]))}
const machines=notes('machines'),descriptions=notes('notes');
const p=require('../Design/industry-plan.json'),db=require('./database.cjs'),assert=require('node:assert');
const trees=[
 ['Mineral Dressing','Shaker','M_FIELD M_WORKSHOP M_SORT M_TIN'],
 ['Steelworks','Rollstand','M_STEEL M_FURNACE M_HEAVY M_OXYGEN'],
 ['Building Materials','Kiln','M_LIME M_CEMENT M_GLASS M_FIBRE'],
 ['Forest Products','Cylindermill','C_FIELD C_GROW C_PAPER C_RESIN C_PULPING'],
 ['Water Treatment','Settler','C_WATER C_BOILER_FEED C_BRINE C_ALKALI'],
 ['Smelting and Chemicals','Reactor','C_CARBON M_COPPER C_ACID C_OIL C_POLYMER'],
 ['Instrumentation','Cleanbench','A_field A_controls A_instruments A_switchgear A_laminate'],
 ['Site Engineering','Gantry','U_Field U_Water U_Steam U_Freight A_assembly_1 A_assembly_2'],
 ['Heat and Gas','Boiler','U_Cooling U_Heat U_Swing']
];
const id=k=>'DP'+k.split('_').map(x=>x[0].toUpperCase()+x.slice(1).toLowerCase()).join('');
module.exports=d=>{
 const names=Object.fromEntries(d.items.map(i=>[i.id,i.n])),keys=Object.keys;
 const map={siderite:'Siderite',crushed_siderite:'Crush',iron_ingot:'Iron',iron_sheet:'Sheet',iron_rod:'Iron Rod',iron_channel:'Channel',fastener:'Rivets',shaft:'Spindle',gear:'Gear',machine_housing:'Casing',iron_pipe:'Tube',heavy_sand:'BlackSand',lime:'Quicklime',steel_billet:'Steel',steel_section:'Girder',mill_scale:'MillScale',spring:'Spring',coke:'Coke',flux:'Flux',steel_scrap:'Scrap',chalcopyrite:'Chalcopyrite',copper_ingot:'Copper',copper_rod:'CuRod',copper_wire:'Wire',copper_scrap:'CuTrim',copper_strip:'Ribbon',copper_tube:'CuTube',copper_matte:'CopperMatte',smelter_gas:'SmelterGas',copper_mesh:'CuMesh',resin:'Resin',solvent:'Solvent',spent_solvent:'SpentSolvent',cassiterite_concentrate:'Tinfines',cassiterite_ore:'Cassiterite',tin_ingot:'Tin',bronze_ingot:'Bronze',bearing:'Bearingset',solder:'SolderWire',chalk:'Marl',chalk_fines:'LimeMeal',water:'Water',concrete:'Desc_Cement_C',mineral_filler:'Mineralfiller',clay:'Clay',clinker:'Clinker',gypsum:'Gypsum',insulator:'Insulator',refractory_brick:'Refractory',quartzite:'Quartzite',silica:'Desc_Silica_C',calaverite:'Auriferite',fluorite:'Veinstone',bituminous_coal:'Shale',native_sulfur:'Brimstone',spent_acid:'SpentEtchant',raw_brine:'Brine',crude_oil:'Crude oil',wood_cutting:'Desc_Wood_C',fibre_cutting:'Desc_Leaves_C',light_oil:'Lightoil',steam:'Steam',condensate:'Condensate',tar:'CoalTar',creosote:'Creosote',pitch:'Pitch',activated_carbon:'ActivatedCarbon',caustic_soda:'Caustic',coolant:'Coolant',carbon_black:'CarbonBlack',seal:'Seal',pump:'Liftpump',valve:'Checkvalve',pallet:'Pallet',trestle:'Trestle',wheelset:'Wheelset',wire_rope:'HaulRope',motor:'Motor',pressure_gauge:'Gauge',contact:'Contact',wound_coil:'Coil',etched_panel:'EtchedPanel',relay:'Triprelay',trip_unit:'Tripplate',control_board:'Desc_CircuitBoard_C',paper:'Cardstock',plastic:'Desc_Plastic_C',rubber:'Desc_Rubber_C',repair_kit:'ServiceKit',acid:'Desc_SulfuricAcid_C'};
 for(const k of ['Desc_Wood_C','Desc_Leaves_C'])d.raw[k]=db.pathOf[k];
 const branches=trees.flatMap(t=>t[2].split(' ')),gate=[0,1,3,4,5,6];
 const rs=structuredClone(p.recipes.filter(r=>r.era<=5&&branches.includes(r.branch)&&keys(r.outputs).length&&r.power_mw<=0&&!/^(A_(chainsaw|scanner|rebar.*|basher|black_powder|zipline|runners)|C_(FOOD.*|ALIEN.*|Propagate_food|SUGAR.*|DNA)|U_(HandWater|Intake|RespiratorUse|FoodSeed.*|Geo|BootstrapPower|CoalWorkshop|BarkWorkshop)|M_(I01|HandRod|HandWire|P06|P07|P08))$/.test(r.id)));
 const add=(key,title,branch,building,inputs,outputs)=>rs.push({id:key,title,branch,building,inputs,outputs,era:p.branches.find(b=>b.id===branch).era,power_mw:-8});
 add('HX','Steam heating','U_Cooling','Surface Condenser',{steam:60,water:60},{exhaust_steam:60,warm_cooling_water:60});
 add('Filter','Intake filtration','U_Water','Air Compressor',{filter_cloth:1},{compressed_air:60,spent_filter_cloth:1});
 for(const r of rs){
  if(['C_COAL','C_SULFUR'].includes(r.id))r.branch='C_GROW';
  if(r.id==='M_L03')r.branch='M_LIME';
  if(['U_AcidDrum','U_AcidUnload'].includes(r.id))r.branch='C_ALKALI';
  if(r.id==='C_ACID_NEUTRAL')r.branch='C_POLYMER';
  if(r.inputs.raw_air)delete r.inputs.raw_air;
  if(r.id==='U_Air')r.inputs={fibre:3};
  if(r.id==='C_FIELD_WOOD')r.inputs.wood_cutting=10;
  if(r.id==='C_FIELD_FIBRE')r.inputs.fibre_cutting=20;
  if(r.id==='C_DESALT'){r.inputs={heavy_fraction:120,process_water:12};r.title='Wash atmospheric residue';r.outputs.desalted_crude=118;map.heavy_fraction='Desc_HeavyOilResidue_C'}
  if(r.id==='M_T09')r.branch='U_Freight';
  if(r.id==='C_DESICCANT_REGEN')r.branch='U_Heat';
  if(r.id==='U_ExhaustVent')r.branch='U_Cooling';
  if(r.id==='M_K07'||r.id==='M_K08')r.branch='U_Steam';
  if(r.id==='B_Heat_turpentine')r.branch='C_RESIN';
 }
 add('Carbonation','Carbonated lime filler','C_ALKALI','Process Reactor',{carbon_dioxide:3,hydrated_lime:6},{mineral_filler:6,water:2});
 add('Blanket','Bright annealed wire','U_Swing','Coil Winder',{nitrogen:18,copper_rod:12},{copper_wire:22,copper_scrap:1});
 add('Pneumatic','Pneumatic riveting','U_Heat','Contact Press',{dry_instrument_air:27,iron_rod:8},{fastener:32});
 add('Composite','Glass laminate layup','C_POLYMER','Laminate Press',{glass_fibre:12,epoxy:6,copper_strip:6},{clad_panel:6});
 add('Foundations','Precast retaining walls','U_Freight','Precast Bed',{precast_section:6,roadbed_fill:6,rebar:3},{precast_kit:3});
 add('Track','Ballasted track panels','U_Freight','Rail Service Depot',{rail_panel:4,treated_timber:8,roadbed_fill:8},{structural_kit:4});
 add('Panel','Weatherproof switch cabinets','A_assembly_1','Switchgear Assembly Bay',{switch_panel:2,waterproof_sheet:4,structural_kit:2},{relay_panel:2});
 add('Drain','Drainage kit assembly','U_Freight','Workshop Bench',{ceramic_pipe:6,hydrated_lime:3,precast_kit:1},{utility_kit:2});
 for(const r of rs){
   if(r.id==='A_contact'){r.title='Fine contact blanking';r.inputs={copper_strip:30};r.outputs={contact:46,copper_scrap:7}}
   const titles={B_HandRod:'Bench casting of iron rods',B_HandWire:'Bench drawing of copper wire',M_L17:'Synthetic gypsum',C_START_COMPOST:'Timber and fibre compost',C_PLANT_LUBE:'Vegetable lubricant',U_Condensate:'Condensate polishing',U_LiningReturn:'Strip worn furnace linings',U_AirFilter:'Carbon air filter',U_BearingTest:'Bearing endurance test'};
   r.title=titles[r.id]||r.title;
   if(r.id==='C_DISTILL')r.title='Vacuum distillation of washed residue';
   if(r.id==='C_CRACK')r.title='Steam cracking';
   if(r.id==='Panel'){r.title='Weatherproof load controls';r.outputs={freight_interlock:2}}
   if(r.id==='U_Wagon')r.inputs.cargo_frame=4;
   if(r.id==='U_TankWagon')r.inputs.cargo_frame=4;
   if(r.id==='A_instrument')r.inputs.glass_tube=2;
   if(r.id==='A_load_module')r.inputs.switch_panel=1;
   if(r.id==='A_automated_load')r.inputs.alternator=1;
   if(r.id==='U_Trailer')r.inputs.belt_section=4;
   if(r.id==='U_DesiccantUse')r.title='Instrument air drying';
   if(r.id==='U_SurveyTools'){delete r.inputs.iron_rod;r.inputs.survey_compass=1}
   if(r.id==='C_ALKALI')r.title='Brine electrolysis';
   if(r.id==='U_Air')r.title='Air compression with fibre intake filters';
   if(r.id==='M_C09')r.title='Fire refining and casting';
 }
 const available=new Set(keys(map));let n;
 do{n=available.size;for(const r of rs)if(keys(r.inputs).every(k=>available.has(k)))keys(r.outputs).forEach(k=>available.add(k))}while(n!==available.size);
 const jobs=rs.filter(r=>keys(r.inputs).every(k=>available.has(k)));
 d.skipped=rs.filter(r=>!jobs.includes(r)).map(r=>[r.id,keys(r.inputs).filter(k=>!available.has(k))]);
 const used=new Set(jobs.flatMap(r=>keys({...r.inputs,...r.outputs})));
 const mat=k=>p.materials.find(m=>m.id===k),title=k=>mat(k).title.replace(/\b[a-z]/g,x=>x.toUpperCase());
 for(const k of used){
  if(map[k]){map[k]=names[map[k]]||map[k];assert(d.raw[map[k]]||d.items.some(i=>i.n===map[k]),k);continue}
  const fluid=mat(k).unit!=='item',a=id(k),first=jobs.find(r=>r.outputs[k]),next=jobs.find(r=>r.inputs[k]&&!r.outputs[k]);
  const desc=descriptions[k];assert(desc&&desc.endsWith('.'),k);
  d.items.push({id:a,n:a,title:({wood:'Sawn Timber',coal:'Stoker Coal',sulfur:'Crushed Native Sulfur',blister_copper:'Converter Copper Bars',naphtha:'Cracker Feed',liquid_fuel:'Blended Distillate',desalted_crude:'Washed Residue',demin_water:'Demineralised Water',iron_scrap:'Iron Offcuts',rubber_scrap:'Rubber Trimmings',glass:'Annealed Glass',hot_glass:'Float Glass Ribbon',steel_plate:'Heavy Steel Plate',precious_concentrate:'Gold Concentrate',ceramic:'Fired Ceramic',ceramic_pipe:'Vitrified Pipe',tire:'Tyre',fibre:'Plant Fibre',seed_packet:'Tree Seed Packet',inert_residue:'Filter Press Residue'}[k]||title(k)),district:k,fluid,optional:true,description:desc,uses:[],makes:[],stockUses:[]});
  if(fluid)d.fluids.push(a);map[k]=a;
 }
 const fluid=k=>d.fluids.includes(map[k])||mat(k)?.unit!=='item';
 const bill=(o,q=1)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[map[k],Math.round(v*q)]));
 const plans=new Map(),studies={};
 d.districtTrees=trees.map(([name,icon,list],j)=>{
  const group=list.split(' ');
  for(const [y,k] of group.entries()){
   const b=p.branches.find(a=>a.id===k),g=gate[b.era],cost=bill(Object.fromEntries(Object.entries(b.cost).filter(([key])=>map[key]&&used.has(key)&&!fluid(key))));
   if(!keys(cost).length)cost.Sheet=8;
   const icon=jobs.filter(r=>r.branch===k).flatMap(r=>keys(r.outputs)).map(x=>map[x]).find(x=>d.items.some(i=>i.n===x))||'Gear';
   const s={id:id(k),n:b.title,title:b.title,t:0,tree:9+j,x:3,y,parent:['Hub'+g,...new Set([...b.prerequisites,...(y?[group[y-1]]:[])].map(id))],i:cost,icon,text:'',recipes:[],builds:[],district:k};
   studies[k]=s;d.schematics.push(s);
  }
  return [name,group.map(k=>studies[k].title).join(', ')+'.',icon];
 });
 const links={M_FIELD:['C_FIELD'],M_TIN:['C_GROW'],M_FURNACE:['U_Water','C_CARBON'],M_OXYGEN:['U_Swing'],M_CEMENT:['M_SORT'],M_GLASS:['C_WATER'],M_FIBRE:['C_RESIN'],C_RESIN:['C_WATER'],C_CARBON:['M_LIME','C_PAPER'],M_COPPER:['U_Water'],C_ACID:['M_LIME'],C_ALKALI:['M_LIME','C_ACID','U_Freight'],C_OIL:['C_ALKALI'],C_POLYMER:['U_Freight','M_FIBRE'],A_field:['M_FIELD'],A_controls:['M_LIME'],A_instruments:['C_RESIN','M_GLASS','M_TIN'],A_laminate:['M_CEMENT','C_ACID'],U_Field:['M_FIELD'],U_Water:['C_WATER','M_LIME'],U_Steam:['C_RESIN','M_FURNACE'],U_Freight:['M_HEAVY'],U_Heat:['U_Freight','C_ALKALI','A_instruments']};
 for(const [k,s] of Object.entries(studies)){
  const parents=[...new Set([...s.parent,...(links[k]||[]).map(id)])];
  s.parent=parents.filter(a=>!studies[k]||!Object.values(studies).some(t=>t.id===a&&t.tree===s.tree&&t.y<s.y-1));
  if(['C_GROW','M_LIME','M_TIN','M_STEEL','U_Water','U_Field'].includes(k))s.parent[0]='Hub4';
 }
 for(const r of jobs){
  const ports=[r.inputs,r.outputs].flatMap(o=>[false,true].map(v=>keys(o).filter(k=>fluid(k)===v).length)),need=[ports[0],ports[2],ports[1],ports[3]];
  const b=d.buildings.find(b=>b.title===r.building&&!b.base&&b.gate<=gate[r.era]&&need.every((v,j)=>v<=b.ports[j+1]));
  if(b){r.machine=b;continue}
  if(!plans.has(r.building))plans.set(r.building,[]);
  plans.get(r.building).push({r,need});
 }
 for(const [role,rows] of plans){
  const spec=p.buildings.find(b=>b.title===role),stage=Math.min(...rows.map(x=>x.r.era)),g=gate[stage],a='DP'+role.replace(/\W/g,'');
  const ports=[Math.max(2,...rows.map(x=>-x.r.power_mw)),...[0,1,2,3].map(j=>Math.max(...rows.map(x=>x.need[j])))].map(Math.ceil);
  const b={id:a,n:a,district:role,title:a==='DPErectionGantry'?'Prefab Gantry':d.buildings.some(b=>b.title===role)?({'Industrial Mixer':'Slurry Mixer','Assembly Gantry':'Heavy Assembly Bay','Hydraulic Press':'Forming Press','Water-Tube Boiler':'Steam Generator','Settling Tank':'Clarifier','Feed Heater':'Feedwater Evaporator','Paper Mill':'Sheet Former','Ore Washer':'Wash Drum','Solvent Still':'Extraction Still','Rolling Mill':'Reversing Mill','Machining Center':'Turning Center','Mechanical Assembler':'Assembly Line','Ore Crusher':'Impact Crusher','Ore Separator':'Three-Way Screen','Smelting Furnace':'Cupola Furnace','Process Reactor':'Reaction Train','Rotary Kiln':'Calcining Kiln','Alloy Furnace':'Crucible Furnace','Continuous Caster':'Billet Caster','Precision Assembler':'Electronics Line','Filling Station':'Drum Rack','Fractionating Column':'Vacuum Column'}[role]||'Continuous '+role):role,desc:machines[a.slice(2)],gate:g,ports,l:Math.max(1600,spec.footprint_m.length*100),w:Math.max(1600,Math.ceil((Math.max(ports[1]+ports[3],ports[2]+ports[4])*275+300)/400)*400),h:Math.max(1100,spec.footprint_m.height*100),i:{Sheet:12+stage*4,'Iron Rod':8+stage*4,...(stage>=2?{Gear:4}:{}),...(stage>=3?{Tube:8}:{}),...(stage>=4?{[names.Steel]:10}:{}),...(stage>=5?{[names.Motor]:4}:{})},singleYield:true};
  // Capital goods must predate the workshop that consumes them.
  const stock=['iron_ingot iron_sheet iron_rod copper_wire concrete chalk fastener iron_channel shaft gear','machine_housing iron_pipe spring pump valve trestle','copper_strip copper_tube rebar','steel_billet steel_section steel_plate ceramic refractory_brick motor insulator bearing seal glass process_instrument filter_cloth','switch_panel pressure_shell utility_kit structural_kit gearbox cargo_frame'];
  const allowed=new Set(stock.slice(0,stage).join(' ').split(' '));
  const costs=Object.entries(spec.installation_bill).filter(([k])=>allowed.has(k)&&used.has(k)).map(([k,v])=>[map[k],Math.max(1,Math.ceil(v*(stage===1?.4:.6)))]);
  const base=Object.fromEntries(costs);
  if(costs.length<3)Object.assign(base,{Sheet:8+4*stage,'Iron Rod':6+2*stage});
  if(/Furnace|Kiln|Boiler|Smelter|Converter/.test(role))base[stage>=4?names.Refractory:names.Marl]??=stage*8;
  if(/Pump|Reactor|Tank|Scrubber|Still|Condenser|Column|Mixer/.test(role)&&stage>=2)base[names.Tube]??=stage*4;
  if(stage>=4)base[names.Steel]??=stage*3;
  b.i=base;
  d.buildings.push(b);for(const x of rows)x.r.machine=b;
 }
 for(const r of jobs){
  const s=studies[r.branch],b=r.machine,values=Object.values({...r.inputs,...r.outputs});
  let seconds=1;while(seconds<600&&(seconds<3||!values.every(v=>Math.abs(v*seconds/60-Math.round(v*seconds/60))<1e-7)))seconds++;
  const a={id:id(r.id),district:r.id,title:r.title,name:r.title,machine:b.n,station:b.title,gate:s.id,s:seconds,i:bill(r.inputs,seconds/60),o:bill(r.outputs,seconds/60),hand:false};
  assert(!d.recipes.some(t=>t.id===a.id),a.id);
  d.recipes.push(a);s.recipes.push(a.id);
  if(!b.district)d.motionAliases.push({id:'HWMake'+a.id,to:b.id,motion:d.recipes.find(t=>t.machine===b.n).id});
 }
 // Keep siblings on separate columns, with room for the final vertical road tile.
 const fork=(root,left,right,merge)=>{
  const [r,l,h,m]=[root,left,right,merge].map(k=>studies[k]);
  l.x=2;l.y=r.y+1;h.x=4;h.y=l.y;
  h.parent=h.parent.filter(k=>k!==l.id);if(!h.parent.includes(r.id))h.parent.push(r.id);
  m.x=3;m.y=l.y+2;if(!m.parent.includes(l.id))m.parent.push(l.id);
 };
 fork('M_LIME','M_CEMENT','M_GLASS','M_FIBRE');
 // Reassign individual operations only where an existing inlet bank can take the full bill.
 for(const [key,station] of Object.entries({C_SEED_OIL:'FilterPress',C_PLANT_LUBE:'FilterPress',C_TURPENTINE:'SolventStill',C_LIGHT_FUEL:'ProcessReactor',C_COKE_FINISH:'MechanicalAssembler',U_Condensate:'FeedHeater',U_DryCooling:'AirCondenser'})){
  const a=d.recipes.find(r=>r.district===key),b=d.buildings.find(t=>t.id==='DP'+station);a.machine=b.n;a.station=b.title;
 }
 for(const [k,inputs] of Object.entries({U_Swing:{air_filter:4},U_Steam:{protective_clothing:2,survey_tool:1},M_HEAVY:{precious_concentrate:4},U_Freight:{haul_tractor:1,cargo_trailer:1,ropeway_carrier:2},A_switchgear:{coated_paper:12},C_BRINE:{gypsum_board:10},C_POLYMER:{dust_suppressant:4},M_FIBRE:{glass_tube:8}}))Object.assign(studies[k].i,bill(inputs));
 for(const [k,more] of Object.entries({U_Water:['A_field'],C_BRINE:['C_ACID']}))studies[k].parent.push(...more.map(id));
 const rework=(key,branch,station,title,i,o,seconds)=>{
  const s=studies[branch],b=d.buildings.find(t=>t.id===station),a={id:'DPRework'+key,title,name:title,gate:s.id,machine:b.n,station:b.title,hand:false,s:seconds,i:bill(i),o:bill(o),district:'Rework'+key};
  d.recipes.push(a);s.recipes.push(a.id)
 };
 rework('Sludge','C_OIL','DPFilterPress','Metal sludge dewatering',{metal_sludge:6,filter_cloth:1},{inert_residue:4,spent_filter_cloth:1,waste_water:2},12);
 rework('Scale','C_BOILER_FEED','DPOreCrusher','Mineral scale milling',{mineral_scale:6},{mineral_filler:4},12);
 rework('Waste','C_ALKALI','DPIndustrialMixer','Residue encapsulation',{hazardous_residue:2,cement:4,water:2},{inert_residue:6},12);
 rework('Fill','C_ACID','DPIndustrialMixer','Bound fill',{inert_residue:6,aggregate:3,water:1},{roadbed_fill:6},12);
 rework('Cloth','C_WATER','DPOreWasher','Deep clean filter fabric',{contaminated_cloth:3,water:9},{filter_cloth:2,waste_water:9},15);
 rework('Slab','A_laminate','DPIndustrialMixer','Bound etch solids',{stabilised_etch_residue:2,cement:2,water:1},{inert_residue:3},12);
 for(const k of ['M_OXYGEN','C_PULPING','C_POLYMER']){
  studies[k].parent.push('Archive');studies[k].i.Pattern=k==='C_PULPING'?1:2;
 }
 for(const s of Object.values(studies))s.text='New processes include '+s.recipes.slice(0,3).map(key=>d.recipes.find(r=>r.id===key).title.toLowerCase()).join(', ')+'.';
 for(const [phase,k,count] of [[2,'load_handling_module',10],[2,'utility_kit',10],[2,'site_hoist',2],[3,'steam_locomotive',2],[3,'hopper_wagon',6],[3,'freight_truck',4],[4,'industrial_belt_section',30],[5,'glass_fibre',100],[5,'hose',40],[5,'thermal_skid',20],[3,'automated_load_module',20],[4,'tank_wagon',6]]){
  d.phases[phase-1].i[map[k]]=count;
  function requireStudy(s){if(!s||s.core)return;s.core=true;for(const j of s.parent)requireStudy(Object.values(studies).find(t=>t.id===j))}
  requireStudy(studies[jobs.find(r=>r.outputs[k]).branch]);
 }
 require('./industrial-milestones.cjs')(d);
 d.districtMap=Object.fromEntries([...used].map(k=>[k,map[k]]));
};

