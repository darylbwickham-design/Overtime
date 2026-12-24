const M=require('./mesh.cjs')
const {Y,O,cyl,box,place,around,extract,save}=M
save('FieldPunch',extract(()=>{
 cyl([0,0,-6],24,12,2,M.Z,48,0,1)
 box(0,0,-13,78,78,8,2,2)
 for(const x of [-21,21])for(const y of [-21,21]){
  cyl([x,y,-19],14,4,3,M.Z,40,0,.65)
  cyl([x,y,-8],5,3,0,M.Z,6)
 }
}))
save('FieldLens',extract(()=>{
 cyl(O,24,23,13,M.Z,64,22.5,.45)
 for(const z of [-13,13])cyl([0,0,z],25,3,2,M.Z,64,22.5,.45)
}))
// Operator faces +Y. Original retainer heads end at -2.25 cm.
save('FieldGauge',extract(()=>{
 cyl([0,-3,0],42.3,5,2,Y,96,0,.7)
 cyl([0,-6,0],41.9,4,3,Y,96,34,.65)
 cyl([0,-5.6,0],34.5,.6,5,Y,96)
 around(8,a=>cyl([38*Math.cos(a),-8.6,38*Math.sin(a)],1.65,1.6,0,Y,6),Math.PI/8)
 for(let i=0;i<=40;i++)place(O,Y,-2.12+i*4.24/40,()=>{
  const major=i%5===0
  box(0,-6.13,major?28:29.6,major?1.2:.56,.35,major?6:2.8,0)
  if(i>=30)box(0,-6.14,23,2.41,.34,2.6,15)
  if(i>=7&&i<=25)box(0,-6.14,23,2.41,.34,2.6,8)
 })
}))
