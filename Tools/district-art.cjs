'use strict';
const fs=require('fs'),path=require('path'),{raw,make,png}=require('./Art/finish.cjs');
if(path.basename(path.dirname(raw))!=='OTDistrictMerged')throw Error('Use OTDistrictMerged');
const profiles=require('../Design/part-profiles.json');
for(const i of require('./catalog.cjs').items.filter(i=>i.district)){
 const key='P_V3_'+i.id;
 if(!profiles.some(p=>p.k===key)||!fs.existsSync(path.resolve(raw,'../../OTProfiles/Raw/SM_'+key+'.json')))
  throw Error('Missing '+key+'. Run node Tools/Art/render-parts.cjs first.');
}
const maps=make(false);
for(const k of ['finish','normal','surface'])fs.writeFileSync(path.join(raw,'T_DP'+k+'.png'),png(maps.N,maps.N,maps[k]));
require('./Art/district/build.cjs');
