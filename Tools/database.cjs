'use strict';
const fs=require('fs'),assert=require('assert/strict');
const src=process.env.HW_DOCS||'D:/Program Files/steam/steamapps/common/Satisfactory/CommunityResources/Docs/en-US.json';
const bin=fs.readFileSync(src);
const groups=JSON.parse(bin.toString(bin[0]===255?'utf16le':'utf8').replace(/^\uFEFF/,''));
const rows=groups.flatMap(x=>x.Classes),by=Object.fromEntries(rows.map(s=>[s.ClassName,s]));
const pathOf={},plans={},steps={};
function read(s){
 const result={};
 for(const [,path,id,amount] of (s||'').matchAll(/'([^']+)\.(\w+_C)'",Amount=(\d+)/g)){
   pathOf[id]=path;
   result[id]=(result[id]||0)+Number(amount);
 }
 return result;
}
for(const cls of groups.filter(x=>x.NativeClass.endsWith(".FGRecipe'"))[0].Classes){
 const id=cls.ClassName;
 plans[id]={id,path:cls.FullName.split(' ')[1],title:cls.mDisplayName,i:read(cls.mIngredients),o:read(cls.mProduct),s:+cls.mManufactoringDuration,build:cls.mProducedIn.includes('BuildGun'),at:[...cls.mProducedIn.matchAll(/\.(\w+_C)/g)].map(x=>x[1])};
}
for(const cls of rows.filter(x=>x.mUnlocks&&x.ClassName.startsWith('Schematic_'))){
 const id=cls.ClassName,grants=cls.mUnlocks.flatMap(k=>[...(k.mRecipes||'').matchAll(/\.(Recipe_\w+_C)/g)].map(x=>x[1]));
 steps[id]={id,path:cls.FullName.split(' ')[1],i:read(cls.mCost),title:cls.mDisplayName,type:cls.mType,tier:+cls.mTechTier,grants};
}
const fluid=k=>['RF_LIQUID','RF_GAS'].includes(by[k]?.mForm);
assert.equal(steps['Schematic_1-2_C'].title,'Logistics');
assert.equal(plans.Recipe_IngotIron_C.i.Desc_OreIron_C,1);
module.exports={by,pathOf,plans,steps,fluid};
