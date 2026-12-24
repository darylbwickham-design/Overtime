const fs=require('fs'),path=require('path'),unique=require('./Art/unique-faces.cjs');
require('os').setPriority(0,19);
const root=path.resolve(__dirname,'../../../tmp/OTFinish5');
for(const {key,overlaps} of require(root+'/copied-faces.json').filter(r=>r.overlaps)){
 const f='/OTDistrictMerged/Raw/SM_'+key+'.json';
 const m=JSON.parse(fs.readFileSync(path.dirname(root)+f));
 const count=m.tri.length;
 m.tri=unique(m);
 if(count-m.tri.length!==overlaps||unique(m).length!==m.tri.length)throw Error(key);
 fs.writeFileSync(root+f,JSON.stringify(m));
 console.log(key,overlaps)
}
