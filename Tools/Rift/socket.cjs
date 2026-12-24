module.exports=({s,root,rig,group,box,cyl,beam,band,round,pipe,skin,vents,PI,tau})=>{
 // Four separate bearing shoes. Each fits the end of the same clevis from
 // launch to lock. A full ring could only track these pins by stretching.
 if(s>=4){
  // The bolted shaft-side keepers key into the receiver shoes. Same
  // trajectories as their parent rotors, including their folded positions.
  for(let n=0;n<Math.min(s-5,3);n++){
   for(const j of [5,6,10,11]){
    const sector=group(root,'Guide',0,0,0,tau*j/16)
    const r=[11.23136,10.028,11.00028][n],y=[35.29,65.90,96.65][n]
    const keeper=rig(group(sector,'Ramp stop',0,y,r),'Rotor',384+n+8*j)
    const d=j%2?.278:.438
    box(keeper,'iron',0,0,d*.5,.643,1.297,d,.062)
    box(keeper,'trim',0,0,d,.681,1.01,.075,.024)
    for(const k of [-1,1]){
     box(keeper,'orange',0,k*.54,d,.662,.101,.05)
     for(const m of [-1,1])cyl(keeper,'nickel',m*.232,k*.377,d+.041,.046,.059,6).rotation.x=PI/2
    }
   }
  }
  for(let i=0;i<4;i++){
   // A smaller socket insert for the narrower first two receiver banks.
   // It slides backwards into the clevis after the large guides take over.
   const insert=rig(group(root,'Receiver key'),'Yoke',i+4)
   box(insert,'gun',0,0,-2.283,2.816,1.041,.943,.174)
   for(const side of [-1,1]){
    box(insert,'orange',0,side*.457,-2.344,2.64,.136,.613,.059)
    cyl(insert,'nickel',side*1.412,0,-2.345,.221,.115,12).rotation.z=PI/2
   }
   const shoe=rig(group(root,'Reaction shoe'),'Yoke',i)
   box(shoe,'gun',0,0,-1.93,3.51,2.09,.595,.142)
   box(shoe,'iron',0,0,-2.1,2.42,1.86,.22,.044)
   for(const sign of [-1,1]){
    box(shoe,'orange',0,sign*.896,-1.721,3.55,.177,.279,.043)
    box(shoe,'trim',sign*1.65,0,-1.929,.34,1.556,.758,.076)
    box(shoe,'ice',sign*1.83,0,-1.929,.033,.514,.127)
    for(const y of [-.63,.63])cyl(shoe,'nickel',sign*1.845,y,-1.933,.104,.083,6).rotation.z=PI/2
    beam(shoe,'black',[sign*1.68,.39,-1.89],[sign*1.02,.39,-2.17],.23,.136)
   }
   const p=rig(group(root,'Double shear bearing'),'Socket',i)
   box(p,'iron',0,0,-1.5,3.26,1.89,.56,.21)
   for(const k of [-1,1]){
    box(p,'gun',k*1.53,0,-.699,.31,1.54,1.59,.138)
    beam(p,'orange',[k*1.53,-.8,-1.43],[k*1.53,-.53,.12],.15,.112)
    for(const [c,d,r,w] of [['iron',1.54,.83,.39],['orange',1.759,.688,.086],['black',1.843,.524,.099],['nickel',1.93,.32,.127]])
     cyl(p,c,d*k,0,0,r,w,32).rotation.z=PI/2
    for(let j=0;j<8;j++)cyl(p,'nickel',1.821*k,.602*Math.cos(tau*j/8),.602*Math.sin(tau*j/8),.058,.083,6).rotation.z=PI/2
   }
  }
 }
}
