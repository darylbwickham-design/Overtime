'use strict';
const d=require('./catalog.cjs'),db=require('./database.cjs'),assert=require('node:assert/strict'),path=require('path'),fs=require('fs');
const dest=path.resolve(__dirname,'../../../output/Overtime-Dev');
const plan=require('../Design/cross-check.json');
const label=k=>d.items.find(i=>i.n===k)?.title||d.industrialProducts.find(i=>i.source===k)?.title||db.by[k]?.mDisplayName||k;
const decimal=n=>Number(n.toFixed(3));
const examples=[
 ['First rolling line',{C_FIELD_WOOD:1,C_CHARCOAL:1,M_I02:1,M_I03:1,M_I04:1},['DPWood','DPCharcoal','Iron'],'One Smelting Furnace carbonises timber while a second smelts iron. Feed 36 billets per minute to sheet and 14 to round bar. A starter Ore Crusher upstream adds 4 MW.'],
 ['Glass ribbon',{M_Q05:1,M_Q06:1,M_Q07:1},['DPMoltenGlass','DPHotGlass'],'One furnace feeds one float bath and one annealing lehr. Both intermediates travel by pipe. Glass leaves the lehr by belt.'],
 ['Matte to copper and acid',{M_C07:1,M_C08:1,M_C09:1,C_GAS_ACID:1},['CopperMatte','DPBlisterCopper','SmelterGas'],'The smelter alone keeps the acid plant busy. The two slag outlets together exceed one granulator’s 30 per minute.'],
 ['Blast furnaces and air conversion',{M_I13:4,M_I19:2,M_I20:3},['Crush','DPPigIron'],'Two blast furnaces match three air-fed crucible furnaces. Keep the coal gas outlet clear.'],
 ['Oxygen conversion',{M_I13:2,M_I19:1,M_I21:1,U_Swing:3.75},['Crush','DPPigIron','DPOxygen'],'Use four gas separators with one at 75%. Nitrogen needs a separate outlet.'],
 ['Slag cement',{M_L15:1,M_L11:2},['DPGranulatedSlag'],'A single granulator supplies both mills. Waste water can return through a clarifier.'],
 ['Railway wheelsets',{M_I23:2,M_I24:3,M_I25:3,U_AxleAssembly:3},['DPAxle','DPWheelBlank','DPRailwayWheel'],'The wheel lathe takes one blank per wheel. Two wheels and two bearings complete each axle.'],
 ['Coke and tar recovery',{C_COKE:1,C_GAS_CLEAN:1,C_TAR_DISTILL:.9,C_COKE_FINISH:1},['DPRawCoalGas','DPCokeFines','CoalTar'],'The scrubber contributes another 3 cubic metres of tar a minute. Set the still to 90%. Briquetting consumes part of its pitch.'],
 ['Closed cloth return',{C_WATER_FILTER:5,C_CLOTH_WASH:1,C_SLUDGE_PRESS:1,ReworkCloth:1/12},['DPSpentFilterCloth','DPContaminatedCloth','DPWaterSludge'],'Allow five contaminated filters to accumulate before starting the deep wash. Fresh cloth replaces the fraction lost in cleaning. Split the 570 cubic metres of process water between two early pipelines.'.replace('five contaminated','three contaminated')],
 ['Chemical pulp and lime recovery',{C_KRAFT:1,C_LIQUOR_RECOVERY:1,C_RECAUSTIC:1,C_WHITE_LIQUOR_START:1/6,C_LIME_MUD:.2,C_PAPER:2},['DPWhiteLiquor','DPBlackLiquor','DPGreenLiquor','DPLimeMud','DPPulp'],'Prime the circuit with fresh white liquor. At steady state recovery supplies ten of the twelve cubic metres per minute. Leave room for steam.'],
 ['Vacuum fractionation',{C_DESALT:1,C_DISTILL:118/120},['DPDesaltedCrude'],'A full-rate wash feeds the vacuum column at 98.33%. The oily water line has its own treatment recipe.'],
 ['Salt and electrolysis',{C_BRINE_CONCENTRATE:1,C_SALT:1,C_ALKALI:1},['DPConcentratedBrine','DPSalt'],'Concentration, crystallisation and electrolysis run at equal machine counts. Leave separate routes for chlorine and hydrogen.']
];
const doc=['# Overtime development build','', '## Production examples','', 'Rates are per minute at steady state. Liquids and gases use cubic metres. Power is the sum of installed machine ratings at full speed. It excludes upstream supply, transport and pumps. Clock fractions are rounded for display. Research shows the studies that grant these recipes, with prerequisites in the Works register.',''];
for(const [title,config,internal,note] of examples){
 const totals={},steps=[],research=new Set();let mw=0;
 for(const [id,count] of Object.entries(config)){
  const r=d.recipes.find(x=>x.district===id),b=d.buildings.find(x=>x.n===r.machine),s=d.schematics.find(x=>x.id===r.gate);
  assert(plan.proof['automated:'+r.id]||plan.optionalProof['automated:'+r.id]);
  research.add(s.title);mw+=Math.ceil(count)*b.ports[0];
  steps.push('- '+decimal(count)+' × '+b.title+' — '+r.title);
  for(const [q,sign] of [[r.i,-1],[r.o,1]])for(const [k,v] of Object.entries(q))totals[k]=(totals[k]||0)+sign*count*v*60/r.s;
 }
 for(const k of internal)assert(Object.hasOwn(totals,k)&&Math.abs(totals[k])<1e-7,title+' '+k+' '+totals[k]);
 const bill=sign=>Object.entries(totals).filter(([k,v])=>sign*v>1e-7).map(([k,v])=>decimal(Math.abs(v))+(d.fluids.includes(k)?' m³ ':' ')+label(k)).join(', ');
 doc.push('## '+title,'',note,'',...steps,'','**Net inputs**  '+bill(-1),'','**Net outputs**  '+bill(1),'','**Installed load**  '+mw+' MW','','**Research**  '+[...research].join(', '),'');
}
fs.writeFileSync(path.join(dest,'Production-examples.md'),doc.join('\n'));
console.log(examples.length+' line balances passed');
