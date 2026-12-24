'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),{raw}=require('./Art/finish.cjs');
const refits=require('../Design/refits.json'),old=require('../Design/rigs.json');
const originals=path.resolve(raw,'../Originals');
const rigFor=b=>old[b.id].concat(refits[b.id].added||[]).map(p=>{
 const info=refits[b.id];assert.equal(info.refit,b.refit,b.id);
 return {...p,pivot:info.delta[p.name]||p.pivot}
});
module.exports={originals,rigFor,refits};
