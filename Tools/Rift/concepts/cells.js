// Exterior optical sockets travel on their own section of the moving assembly.
function focusCells({T,root,group,part,box,cyl,hoop,PI,ramp,band}){
 const seats=[]
 root.traverse(v=>{if(v.isGroup&&/^(Focus [1-5]|Power|Jacket|Optic) sphere seat$/.test(v.name))seats.push(v)})
 if(!seats.length)throw Error('Missing optical socket')
 const tau=2*PI, moving=[]
 const core=new T.SphereGeometry(.375,72,48),p=core.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const d=1+.006*Math.sin(24*x+37*z)*Math.sin(27*y-12*z)+.003*Math.sin(83*x+16*y)*Math.sin(73*z-53*y)
  p.setXYZ(i,x*d,y*d,z*d)
 }
 core.computeVertexNormals()
 // Fingertips taper in latitude as well as thickness. A closed, elliptical
 // cross-section keeps the inlaid bands rounded at glancing angles.
 function quill(k){
  const xyz=[],idx=[],m=64,n=16
  for(let i=0;i<=m;i++){
   const t=i/m, w=.025+.975*Math.pow(Math.max(0,Math.sin(PI*t)),.48)*(.56+.54*(1-t))
   const sweep=3.79-(4.66-.18*Math.abs(k))*t-.14*k
   const angle=k*.53+.37*Math.cos(t*PI)+.115
   for(let j=0;j<n;j++){
    const a=tau*j/n,L=angle+.20*w*Math.cos(a),R=.375+.034*w*Math.sin(a)+.002
    xyz.push(R*Math.cos(L)*Math.sin(sweep),R*Math.sin(L),-R*Math.cos(L)*Math.cos(sweep))
    if(i){
     let r=i*n+j,s=i*n+(j+1)%n
     idx.push(r-n,s-n,r,r,s-n,s)
    }
   }
  }
  for(let j=1;j<n-1;j++)idx.push(0,j,j+1,m*n,m*n+j+1,m*n+j)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setIndex(idx);g.computeVertexNormals();return g
 }
 const blades=[-1,0,1].map(quill)
 for(const base of seats){
  const i=/^Focus/.test(base.name)?Number(base.name[6])-1:['Power','Jacket','Optic'].indexOf(base.name.split(' ')[0])+5
  const hub=group(base,'Optical bezel')
  hub.rotation.x=PI/2
  cyl(hub,'black',0,.063,0,.77,.126,40)
  for(const [c,y,R,r,h] of [['iron',.122,.778,.585,.178],['orange',.226,.744,.662,.067],
    ['gun',.254,.654,.49,.143],['ice',.31,.624,.57,.055],['nickel',.345,.553,.461,.072]])
    band(hub,c,y,R,r,h,48)
  for(let k=0;k<12;k++){
   const q=group(hub,'Index',0,0,0,k*PI/6)
   cyl(q,'gun',0,.27,.702,.043,.026,8)
   cyl(q,'silver',0,.291,.702,.027,.02,6)
  }
  const pivot=group(base,'Focus ring',0,0,.714)
  for(const s of [-1,1]){
   box(base,'gun',s*.549,0,.424,.164,.31,.59,.061)
   box(base,'white',s*.55,0,.487,.181,.33,.275,.034)
   cyl(base,'orange',s*.56,0,.714,.176,.141,18).rotation.z=PI/2
   cyl(base,'black',s*.642,0,.714,.119,.032,20).rotation.z=PI/2
   cyl(pivot,'nickel',s*.5,0,0,.064,.202,16).rotation.z=PI/2
  }
  // The inner bearing clamps the major axis of the sphere at both poles.
  const race=group(pivot,'Trunnion')
  race.rotation.x=PI/2
  band(race,'gun',0,.483,.428,.11,48)
  band(race,'gold',.058,.476,.451,.018,48)
  band(race,'ice',-.058,.469,.445,.018,48)
  for(const s of [-1,1]){
   cyl(pivot,'black',s*.416,0,0,.108,.075,20).rotation.z=PI/2
   cyl(pivot,'gold',s*.397,0,0,.08,.044,20).rotation.z=PI/2
  }
  const reflector=group(pivot,'Mercer Sphere')
  part(reflector,core,'mineral',0,0,0)
  for(const g of blades)part(reflector,g,'trim',0,0,0)
  moving.push(phase=>{
   const u=phase-i
   // Adjust the vertical focus only after the housing is on its bearing.
   pivot.rotation.x=.5-.67*ramp(u,.73,.954)
   reflector.rotation.x=-.66+.51*ramp(u,.78,.981)
  })
 }
 return phase=>{for(const move of moving)move(phase)}
}
