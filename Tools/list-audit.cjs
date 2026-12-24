const d=require('./catalog.cjs'),names=new Map([...d.items.map(i=>[i.n,i.id]),...d.industrialProducts.map(i=>[i.source,i.id])]);
const show=o=>Object.entries(o).map(([k,v])=>(v==1?'':v)+(names.get(k)||k.replace(/^Desc_|_C$/g,''))).join('+');
d.recipes.forEach((r,i)=>console.log(i,show(r.i)+'>'+show(r.o)));
