// Four pressure columns. Each bay has four curved shutters travelling on
// nested, concentric tracks. Their steel edges remain behind the next shoe.
module.exports=({root,rig,group,box,cyl,beam,round,skin,vents,PI})=>{
 const face=[[.22,7.2],[9,7.26],[22,7.1],[34,6.164]]
 round(root,4,(a,i)=>{
  const column=rig(group(a,'Compression spine'),'Strut',4+i)
  skin(column,'gun',.15,.86,10.08,10.08,.764,5.53)
  skin(column,'iron',.861,.984,9.946,9.88,.751,.427)
  skin(column,'orange',.984,1.112,9.822,9.763,.667,.16)
  for(let j=0;j<3;j++){
   const [y,r]=face[j],[top,R]=face[j+1],h=top-y
   const plate=group(column,'Rebated service cover',0,(y+top)/2,(r+R)/2+2.105)
   plate.rotation.x=Math.atan2(R-r,h)
   const span=h-1.87
   box(plate,'gun',0,.432,.071,3.178,span,.248,.108)
   box(plate,'trim',0,.432,.193,2.934,span-.263,.162,.098)
   box(plate,'iron',0,.65,.275,2.172,span-.966,.147,.065)
   box(plate,'black',0,.655,.357,1.89,span-1.36,.094,.044)
   vents(plate,0,span*.202,.416,1.552,6,.202)
   for(const k of [-1,1]){
    box(plate,'gun',k*.657,-span*.096,.438,.29,span*.389,.109,.031)
    box(plate,k===1?'ice':'orange',k*.657,-span*.09,.51,.108,span*.331,.061)
    for(const v of [-1,1])cyl(plate,'gun',k*1.268,.46+v*(span*.5-.462),.309,.097,.137,6).rotation.x=PI/2
    cyl(plate,'nickel',k*1.803,.24,.044,.103,h-.672,16)
    for(let n=0;n<3;n++){
     box(plate,'iron',k*1.778,(n-1)*span*.387,.035,.472,.24,.441,.074)
     cyl(plate,'orange',k*1.778,(n-1)*span*.387+.16,.044,.147,.076,16)
    }
   }
   // Annular guides span the joint from the column to the curved panels.
   for(const dy of [1.16,h-.145]){
    const bearing=group(column,'Roller bed',0,y+dy,0)
    skin(bearing,'gun',-.135,.111,9.989,9.989,.523,.873)
    skin(bearing,'orange',-.08,.049,10.015,10.015,.459,.065)
    for(const k of [-1,1])beam(bearing,'iron',[k*1.55,-.34,r+1.281],[k*1.55,0,9.64],.259,.199)
   }
   for(const k of [-1,1])for(let slide=0;slide<2;slide++){
    const id=8+12*i+4*j+(k>0?2:0)+slide
    const wing=rig(group(a,'Wraparound shutter',0,y+1.18,0,k*(.346+.264*slide)),'Strut',id)
    const D=9.984+.354*slide,H=h-1.315
    skin(wing,'gun',.016,H-.028,D,D,.279,.202)
    skin(wing,'iron',.273,H-.271,D+.072,D+.072,.251,.104)
    skin(wing,slide?'trim':'white',.441,H-.436,D+.137,D+.137,.217,.104)
    box(wing,'black',0,H*.5,D+.139,.873,H-.939,.122,.048)
    for(let m=0;m<4;m++){
     const pitch=(H-1.12)*.25
     box(wing,'gun',0,.561+(m+.5)*pitch,D+.201,.7,pitch-.062,.114,.043)
     box(wing,m===2?'ice':'nickel',0,.561+(m+.5)*pitch,D+.263,.218,pitch*.796,.036)
    }
    for(const u of [.19,H-.19]){
     skin(wing,'orange',u-.072,u+.072,D+.135,D+.135,.19,.083)
     for(const side of [-1,1])cyl(wing,'nickel',side*1.086,u,D-.051,.092,.12,8).rotation.x=PI/2
    }
   }
  }
 })
}
