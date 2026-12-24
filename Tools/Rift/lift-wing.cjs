// Fixed, ground-supported platform under each lift. Local +Z is radial.
// The splayed shoulder clears the neighbouring stays and the workshop yard.
module.exports=({T,a,part,group,box,cyl,jack,post,rails,railR,step,PI})=>{
 const outline=[[8.1,12.54],[9.28,13.62],[10.08,21.64],[10.08,41.26],[8.37,42.96]]
 function pour(c,y,h,inset){
  const shape=new T.Shape()
  const path=outline.concat([...outline].reverse().map(([x,z])=>[-x,z]))
  path.forEach(([x,z],j)=>shape[j?'lineTo':'moveTo'](x-Math.sign(x)*inset,-z+Math.sign(z-27)*inset))
  shape.closePath()
  const b=Math.min(.04,h*.22)
  const g=new T.ExtrudeGeometry(shape,{depth:h-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1})
  part(a,g.rotateX(-PI/2),c,0,y+b,0)
 }
 pour('gun',-1.64,.43,.18)
 pour('concrete',-1.23,1.013,.045)
 pour('gun',-.25,.207,0)
 pour('iron',-.061,.072,.079)
 // The embedded launch shoe carries the whole first casting at landing.
 box(a,'black',0,.03,27.96,16.92,.115,25.89,.426)
 box(a,'gun',0,.104,27.96,16.81,.103,25.78,.382)
 for(const k of [-1,1]){
  const path=[[railR*Math.sin(5*step),railR*Math.cos(5*step)],[9.05,13.69],
   [9.825,21.7],[9.825,41.18],[8.26,42.7],[0,42.7]]
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[X,Z]=path[i],count=Math.ceil(Math.hypot(X-x,Z-z)/2.04)
   for(let j=1;j<=count;j++)if(i<path.length-1||j<count||k>0)
    post(a,k*(x+(X-x)*j/count),z+(Z-z)*j/count)
   rails(a,k*x,z,k*X,Z)
  }
  // Independently traced foot pairs, with cross beams and dark shear keys.
  for(const z of [16.5,22.3,28.1,33.9,39.7]){
   const x=z<20?8.283:8.94
   jack(a,k*x,z)
   if(z>20)jack(a,k*3.19,z)
   box(a,'gun',k*x*.5,-1.386,z,x,.526,1.266,.125)
   box(a,'iron',k*x,-1.257,z,1.89,.674,2.16,.174)
   if(z>20){
    box(a,'gun',k*10.069,-.737,z,.192,1.103,1.845,.071)
    box(a,'orange',k*10.176,-.565,z,.043,.122,1.51)
    for(const t of [-1,1])cyl(a,'nickel',k*10.172,-.943,z+.612*t,.098,.077,6).rotation.z=PI/2
   }
  }
  box(a,'orange',k*8.57,.048,27.96,.121,.081,25.44)
  box(a,'iron',k*8.975,.094,27.96,.6,.13,25.28,.043)
  for(let j=0;j<12;j++){
   const z=16.326+j*2.11
   box(a,'gun',k*8.972,.173,z,.521,.04,1.96,.041)
   box(a,j%3?'trim':'signal',k*8.97,.211,z,.181,.041,1.339,.021)
  }
  for(let j=0;j<4;j++){
   const x=k*(.977+j*1.96)
   box(a,'gun',x,.066,41.638,1.89,.119,1.24,.109)
   box(a,'iron',x,.133,41.638,1.722,.039,1.054,.054)
   box(a,'orange',x,.164,41.343,1.513,.028,.162)
   for(const v of [-1,1])cyl(a,'black',x+v*.661,.173,41.95,.067,.06,6)
  }
 }
}
