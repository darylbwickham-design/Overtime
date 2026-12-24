'use strict'
const fs=require('fs'),path=require('path')
const {stock,tmp}=require('./depot.cjs'),M=require('../mesh.cjs'),{raw}=require('../finish.cjs')
const {X,Y,Z,box,cyl,ring,rod}=M
const spec={
 DPBlackLiquor:[2,1],DPConcentratedBrine:[4,8],DPWhiteLiquor:[5,5],OT_AluminaSolution:[0,20],
 DPButadiene:[0,7],DPDryInstrumentAir:[3,4],DPEthylene:[5,8],DPHydrogen:[6,15],DPRawCoalGas:[2,2],OT_PackagedNitricAcid:[1,6],OT_PackagedNitrogenGas:[4,20],
 DPChlorine:[5,7],DPNitrogen:[6,20],DPOxygen:[3,4],
 DPDeminWater:[0,4],DPMineralSludge:[1,17],DPOilyWater:[2,7],DPProcessWater:[4,8],DPWarmCoolingWater:[3,15],DPWasteWater:[5,21],DPWaterSludge:[6,18],
 DPDiesel:[1,7],DPHeavyOil:[2,1],DPLubricatingOil:[0,8],OT_LiquidFuel:[4,15],
 OT_HeavyOilResidue:[2,17],DPEtchantWaste:[4,6],DPLiquidFuel:[1,15],DPNaphtha:[0,7],OT_PackagedOilResidue:[2,2],
 DPPhenol:[1,5],DPTurpentine:[0,8],OT_SulfuricAcid:[5,7],
 DPVegetableOil:[0,23],OT_NitricAcid:[6,6],OT_PackagedSulfuricAcid:[4,7]
}
function fitting(kind,c){
 const disc=(z,r,h,col,n=16)=>cyl([0,0,z],r,h,col,Z,n,0,.2)
 disc(-.34,4.15,1.5,2);disc(.8,3.4,1.12,c,8)
 switch(kind){
 case 0: // captive wing cap
  disc(1.85,3,1.3,3,8);box(0,0,2.92,10,1.7,1.5,c,.32);break
 case 1: // folding lift eye
  box(0,0,2,5,3,2,2,.4);ring([0,0,5.6],Y,3.7,.92,c);break
 case 2: // swan-neck vent
  M.pipe([[0,0,1],[0,0,7.5],[5.2,0,7.5],[5.2,0,3.2]],.92,3,2.2)
  cyl([5.2,0,3.25],1.55,1.4,c,Z,12,.79,.1);break
 case 3: // side-facing regulator and pressure dial
  disc(2.75,2,3.5,11,6);cyl([0,0,4],1.6,10,11,X,12)
  cyl([4.4,0,5],3.15,2.6,c,Y,24,0,.3);cyl([4.4,-1.4,5],2.5,.3,5,Y,24)
  rod([4.4,-1.6,5],[3.3,-1.6,6.2],.24,1);break
 case 4: // gate valve
  disc(3.1,1.3,4,11);ring([0,0,5],Z,5,.75,c)
  M.around(4,a=>rod([0,0,5],M.xy(a,5,5),.52,c));disc(5.4,1.3,1,3,6);break
 case 5: // ribbed safety hood
  disc(2.9,2,3.25,11);disc(1.55,4.4,1.1,c)
  for(let x of [-3.45,3.45])box(x,0,4.5,1.25,3.8,6,c,.28)
  box(0,0,7.5,8.1,3.8,1.3,c,.23);break
 case 6: // twin service outlets
  disc(2.8,1.9,3,3,6);cyl([0,0,4.1],1.45,10,c,X,16)
  for(let x of [-4.1,4.1]){cyl([x,0,4.1],2,2,11,X,6);cyl([x,0,5.9],1.4,2.7,2,Z,12,.8,.12)}break
 }
}
const hd=raw===stock(true)
if(raw!==stock(hd))throw Error('Use OTParts6 data directory')
for(const [id,[k,c]] of Object.entries(spec)){
 const m=JSON.parse(fs.readFileSync(path.join(tmp,'OTFinish6',hd?'HD':'','OTProfiles/Raw/SM_P_V3_'+id+'.json')))
 const {hi}=M.bounds(m),top=M.bounds({v:m.v.filter(v=>v[2]>hi[2]-.28)}).centre
 const cap=M.stockFinish(()=>M.extract(()=>fitting(k,c)))
 let offset=m.v.length
 M.merge(m,cap,[top[0],top[1],hi[2]-.17])
 m.charts.push(...cap.charts.map(([a,...b])=>[a+offset,...b]))
 let {size,centre}=M.bounds(m),scale=48/Math.max(...size)
 m.v=m.v.map(([x,y,z])=>[(x-centre[0])*scale,(y-centre[1])*scale,z*scale])
 M.save('P_V3_'+id,m)
}
console.log(Object.keys(spec).length,'fittings')

