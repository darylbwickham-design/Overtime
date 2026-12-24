// Two fixed, ground-supported utility bays around the HUB entrance stairs.
// OutpostPower.inl seats the native burners at UE (+3100, +/-580, deck +10) cm.
module.exports=({deck,jack,box,beam,cyl,group,rails,post})=>{
 for(const k of [-1,1]){
  const bay=group(deck,'Burner landing',k*5.8,0,31)
  box(bay,'gun',0,-.644,-.36,6.98,1.118,8.42,.421)
  box(bay,'iron',0,-.106,-.36,7.34,.251,8.53,.372)
  box(bay,'gun',0,.046,0,4.328,.068,4.328,.45)
  box(bay,'black',0,.081,0,4.114,.038,4.114,.36)
  for(const side of [-1,1]){
   jack(bay,side*2.357,2.938)
   box(bay,'orange',side*3.48,-.394,-.364,.067,.157,7.56)
   box(bay,'gold',side*2.213,.03,0,.074,.019,3.63)
   for(const dir of [-1,1]){
    cyl(bay,'nickel',side*1.823,.106,dir*1.823,.072,.054,6)
    box(bay,'black',side*2.574,.024,dir*1.36,.392,.023,1.389,.044)
    for(let t=-3;t<=3;t++)box(bay,'iron',side*2.574,.044,dir*1.36+t*.183,.318,.03,.066)
   }
   // Paired transfer beams into the stair landing, with gussets to both feet.
   box(bay,'iron',side*2.357,-1.147,-.55,.364,.298,7.58,.06)
   beam(bay,'gun',[side*2.357,-1.169,2.938],[side*3.372,-.204,2.938],.29,.24)
   box(bay,'orange',side*2.49,-.559,3.87,1.052,.686,.165,.079)
   for(const bolt of [-1,1])cyl(bay,'nickel',side*2.49+bolt*.348,-.559,3.968,.073,.061,6).rotation.x=Math.PI/2
  }
  // Recessed toe lights and one or two white stripes identify the fuel bays.
  for(let i=-1;i<=1;i++){
   box(bay,'black',i*1.273,.039,-3.064,1.246,.044,.32,.08)
   if(i)box(bay,'ice',i*1.273,.067,-3.064,.795,.017,.072)
  }
  for(const x of k<0?[0]:[-.14,.14])box(bay,'white',x,.072,-3.064,.105,.025,.223)
  for(let i=-2;i<=2;i++)box(bay,'trim',i*.667,.038,2.329,.364,.025,.174).rotation.y=.36
  for(let j=0;j<5;j++)box(bay,'iron',0,-.345-j*.13,3.879,3.136,.066,.127)
  // Return from the existing wing post into the top stair post. No rail
  // across the refuelling approach, and no unbraced ends by the steps.
  const path=[[7.961,26.27],[9.174,27.228],[9.174,34.216],[8.795,34.621],
   [2.749,34.621],[2.19,34.159],[2.19,26.638]]
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(u-x,v-z)/2.35)
   for(let j=1;j<=n;j++)if(i<path.length-1||j<n)post(deck,k*(x+(u-x)*j/n),z+(v-z)*j/n)
   rails(deck,k*x,z,k*u,v)
  }
 }
}
