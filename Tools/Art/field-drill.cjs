'use strict'
const fs=require('fs'),path=require('path'),M=require('./mesh.cjs')
const {raw,png,make:atlas}=require('./finish.cjs'),{render}=require('./studio.cjs')
const {make,shell,pod,bolt,bolts,arc,panel,dock,pack,skid,hose}=require('./workshop6.cjs')
const {box:B,cyl:C,rod,pipe,ring,turn,place,scaled,X,Y,Z,O,around,xy,face,PI}=M
const pair=[-1,1],bore=[-102,0,0],socket=[57,-158,120]
// Rolled shoulder on the pressed covers. The normals follow the same quarter
// ellipse as the profile, right through the corner and onto the flat top.
function cowl(x,z,w,d,r,rise,lip,paint){
 let prev,norm
 const top=[]
 for(let i=0;i<=12;i++){
  const a=PI*i/24, inset=lip*(1-Math.cos(a))
  const row=[], ns=[]
  for(let k=0;k<4;k++)for(let j=0;j<=18;j++){
   const v=(k+j/18)*PI/2
   const cx=x+(k===0||k===3?1:-1)*(w/2-r),cy=(k<2?1:-1)*(d/2-r)
   row.push(M.add([cx,cy,z],xy(v,r-inset,rise*Math.sin(a))))
   ns.push(M.unit(xy(v,rise*Math.cos(a),lip*Math.sin(a))))
   if(i===12)top.push(row.at(-1))
  }
  if(prev)row.forEach((p,j)=>{
   const k=(j+1)%row.length
   face([prev[j],prev[k],row[k],p],paint,[norm[j],norm[k],ns[k],ns[j]])
  })
  else face(row,paint,[0,0,-1])
  prev=row;norm=ns
 }
 face(top,paint,Z)
}
function handBin(){
 // The inlet runs from the annular collector into a closed, lift-out canister.
 pod(111,0,62,205,286,22,36,2)
 pod(111,0,74,196,275,7,32,1)
 pod(34,0,92,67,142,74,17,2)
 for(const s of pair){
  pod(46,s*111,135,81,74,126,23,1)
  pod(46,s*111,195,83,77,9,22,0)
  pod(46,s*111,201,80,74,7,21,6)
  hose([[48,s*111,202],[46,s*111,265],[12,s*105,318],[-45,s*96,356]],5)
  for(let z=101;z<=167;z+=11)B(50,s*148,z,38,3,5,2,1.4)
  B(56,s*151,122,55,13,98,1,5)
 }
 // Body, rubber isolation rings, removable lid and recessed lifting grip.
 const ctr=[125,0,0]
 place(ctr,Z,0,()=>{
  turn(O,Z,[[73,0],[73,87],[76,91],[84,91],[88,87,3],[89,80],[94,80,0],
    [94,84],[98,86,5],[187,86,5],[191,84,5],[192,81],[196,81,0],
    [196,89,2],[200,90,3],[204,90,2],[205,89],[207,89,0],
    [207,90,6],[211,90,6],...Array.from({length:14},(_,i)=>{
     const a=(i+1)*PI/28;return [211+12*Math.sin(a),78+12*Math.cos(a),6]
    }),[223,67,6],[220,64,2],[220,0,1]],1,96)
  C([0,0,221],59,4,2,Z,80,0,1)
  for(const s of pair){
   pod(0,s*39,225,26,22,8,7,1)
   bolt([0,s*44,229],Z,2)
  }
  pipe([[0,-36,225],[0,-36,247],[0,36,247],[0,36,225]],4,3,3,24)
  C([0,0,247],5.5,43,0,Y,32,0,1)
  // Over-centre latches bridge the lid seal. Keep clear of the inboard hoses.
  for(const s of pair)place(O,Z,s*PI*.28,()=>{
   B(86,0,177,8,22,42,1,3)
   B(92,0,173,8,13,30,2,2)
   for(const z of [163,183,209])C([91,0,z],4,25,3,Y,24,0,.85)
   pipe([[91,-9,183],[94,-9,209],[94,9,209],[91,9,183]],1.7,4,2,12)
   B(97,0,161,5,16,15,6,2)
  })
  B(85,0,141,5,26,79,2,2.2)
  B(88,0,141,3,20,73,0,1.25)
  for(let j=-3;j<=3;j++)B(90,0,141+j*9,1.5,12,5,3,.6)
  for(const s of pair){
   bolt([88,0,141+s*34],X,1.5)
   place(O,Z,s*PI*.51,()=>{
    B(85,0,142,6,17,93,2,2)
    for(const z of [106,178])bolt([88,0,z],X,2)
   })
  }
 })
}
const auger=make('FieldAuger',()=>{
 // One continuous screw with a welded web and a hardfaced outer cutting edge.
 C([0,0,161],20,340,2,Z,48,0,2)
 for(const [z,r,h,c] of [[12,38,24,3],[31,33,11,1],[243,26,8,3],[251,30,9,0],[263,32,17,6],[279,29,16,3],[307,24,44,4]])
  C([0,0,z],r,h,c,Z,48,0,1)
 around(8,a=>place(O,Z,a,()=>{
  B(36,0,10,14,13,22,2,2)
  B(42,0,6,7,12,12,4,1)
  bolt([32,0,263],X,2)
 }))
 const pitch=61
 let prev
 for(let i=0;i<=202;i++){
  const a=i*PI/32,z=43+pitch*i/64
  const row=[[19,-7],[48,-4],[54,-2],[54,2],[48,4],[19,7]].map(([r,h])=>xy(a,r,z+h))
  if(prev)for(let j=0;j<5;j++)face([prev[j],row[j],row[j+1],prev[j+1]],[2,3,4,3,2][j])
  if(i===0||i===202)face(i?row.slice().reverse():row,3)
  prev=row
 }
})
function build(key,powered){
const drill=make(key,()=>{
 // Long braked runners and an open, annular spoil collector.
 for(const s of pair){
  place([1,s*127,0],Z,PI/2,()=>scaled(2.24,()=>skid(0,0,199)))
  pod(0,s*127,43,416,63,21,14,2)
  pod(0,s*127,55,390,55,7,10,1)
  B(-25,s*158,44,324,2.2,5,6,.8)
  for(const x of [-185,-146,155,187])bolt([x,s*158,44],Y,3)
 }
 place(bore,Z,0,()=>{
  for(const [z,r,h,c,hole] of [[15,102,24,1,65],[31,108,11,2,66],[41,100,12,3,67],[49,96,6,0,68],[53,91,7,6,70]])
   C([0,0,z],r,h,c,Z,72,hole,1)
  bolts([0,0,47],97,24)
  around(16,a=>place(O,Z,a,()=>B(82,0,57,15,6,4,2,.8)))
  // Cast cheeks are curved around the feed guides, open at the working face.
  for(const s of pair){
   shell([[51,0,s*117,139,66,21],[92,4,s*119,117,59,21],[239,14,s*105,76,48,18],[331,9,s*92,99,57,19],[358,8,s*86,116,62,20]],1)
   shell([[66,0,s*133,123,43,18],[83,0,s*134,114,43,17],[225,15,s*119,72,39,14],[301,13,s*111,81,42,15],[337,8,s*106,105,44,17]],5)
   place([7,s*149,118],X,s*.102,()=>{
    B(0,0,0,67,8,52,2,3)
    B(0,s*4,0,57,3,44,0,1)
    for(let i=-3;i<=3;i++)B(0,s*6,i*5.5,52,3,2.6,3,.8)
    B(0,s*4,34,66,3,8,6,1)
    for(const j of pair)for(const t of pair)bolt([j*30,s*4,t*22],Y,1.5)
   })
   rod([-38,s*71,56],[-38,s*71,330],7,4,20)
   for(const z of [74,295]){
    C([-38,s*71,z],13,36,2,Z,24,0,2)
    C([-38,s*71,z+12],14,5,6,Z,24)
    B(-38,s*87,z,26,34,19,2,3)
   }
   for(let i=0;i<3;i++)C([8,s*(117+8*i),280],32-i*7,23-i*4,[2,3,0][i],Y,48,0,2)
   C([8,s*142,280],12,8,3,Y,8,0,1)
   ring([8,s*141,280],Y,16,1,13)
   hose([[45,s*120,74],[68,s*121,92],[54,s*120,225],[56,s*90,302]],3.4)
  }
  // Output shaft slides in this fixed splined nose.
  for(const [z,r,h,c] of [[298,42,16,1],[309,48,9,3],[321,52,14,2],[330,61,7,6]])
   C([0,0,z],r,h,c,Z,56,25,1)
  pod(8,0,347,143,248,34,34,2)
  pod(8,0,365,151,253,9,38,0)
  cowl(8,368,148,246,40,44,22,6)
  pod(7,0,413,119,197,7,40,2)
  for(const [z,r,h,c] of [[418,60,7,0],[423,57,6,3],[428,49,6,1],[432,39,6,2]])
   C([0,0,z],r,h,c,Z,64,0,1)
  ring([0,0,431],Z,43,1.6,13,56)
  bolts([0,0,427],53,16)
  for(let j=-4;j<=4;j++)B(0,j*7,435,2*Math.sqrt(1100-j*j*49),4,3,0,.9)
  for(const s of pair){
   B(-66,s*71,385,6,44,18,1,2)
   for(let k=-2;k<=2;k++)B(-69,s*71+k*7,385,2,3,12,6,.4)
   pipe([[-62,s*88,409],[-62,s*88,426],[76,s*88,426],[76,s*88,397]],3.4,2,7,12)
  }
 })
 if(!powered)handBin()
 else {
 // Powered Miner only. The snap stays on the two-metre grid, behind the lip.
 pod(122,0,138,175,282,188,30,1)
 pod(127,0,238,186,300,21,29,2)
 pod(123,0,250,184,293,11,28,0)
 cowl(118,254,179,285,34,44,18,6)
 pod(108,0,299,147,243,8,32,2)
 for(let i=-5;i<=5;i++)B(116,14*i,304,91,8,4,1,1.5)
 for(const s of pair){
  pod(130,s*134,148,163,39,171,15,5)
  B(157,s*154,153,77,6,103,2,2.5)
  B(157,s*157,153,67,3,91,1,1)
  for(let j=-5;j<=5;j++)B(157,s*159,153+7*j,59,3,3,3,.9)
  B(157,s*155,217,77,4,8,6,1)
  B(219,s*122,140,41,30,184,2,8)
  B(239,s*122,140,5,19,158,0,2)
  for(let t of pair)bolt([241,s*122,140+t*70],X,2)
  for(let j=-1;j<=1;j++)B(242,s*122,140+j*12,2,7,6,13,.7)
  hose([[39,s*89,281],[19,s*89,314],[13,s*89,370],[-45,s*89,381]],6)
  hose([[40,s*55,276],[4,s*55,292],[-10,s*55,361],[-40,s*55,369]],4)
 }
 B(211,0,135,6,221,193,0,2)
 for(let z of [47,230])B(223,0,z,33,261,22,2,5)
 B(240,0,231,4,181,9,6,1)
 B(240,0,47,4,176,7,3,1)
 }
 B(61,-152,113,57,20,107,1,5)
 dock(...socket)
 place([65,-163,199],Z,0,()=>scaled(2.1,()=>panel(0,0,0,4)))
 B(65,-150,194,68,18,40,1,4)
},true)
M.merge(drill,auger,bore);M.merge(drill,pack,socket)
drill.atlas=maps
 const preview=powered?'GridDrill':'Drill'
 for(const [file,w,eye] of [
  [path.join(raw,'I_'+key+'.png'),256,powered?[1.5,-1.5,.95]:[-1,-2,1]],
  [path.join(raw,'..',preview+'Preview.png'),800,[-1.35,-1.7,.9]],
  [path.join(raw,'..',preview+'Rear.png'),800,[1.6,-1.5,1.05]]
 ])fs.writeFileSync(file,png(w,w,render(drill,w,eye,2,.9)))
 console.log(key,M.bounds(drill).size)
}
const maps=atlas(false)
build('FieldDrill',false)
build('GridDrill',true)
fs.writeFileSync(path.join(path.dirname(raw),'bench.json'),JSON.stringify(require('./finish.cjs').inks.slice(0,32).map(row=>row.map(v=>(v/255)**2.2))))
