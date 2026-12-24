const $=id=>document.getElementById(id)
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const ramp=(x,a,b)=>smooth((x-a)/(b-a))
const lerp=(a,b,x)=>a+(b-a)*x
const PI=Math.PI
const names=['Vault','Tidal','Vector']
const colors=['#ffac54','#45e5d1','#ff6d61']
const getBytes=id=>{const b=atob($(id).textContent.trim()), a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
async function inflate(id){
 const stream=new Blob([getBytes(id)]).stream().pipeThrough(new DecompressionStream('gzip'))
 return new Response(stream).arrayBuffer()
}
function decode(buf){
 const list=[]
 for(let i=0;i<buf.byteLength;){
  const [n,m,x,y,z]=new Float32Array(buf,i,5);i+=20
  const indices=new Uint32Array(buf,i,m);i+=m*4
  const pn=new Int8Array(buf,i,n*4);i+=n*4
  const raw=new Int16Array(buf,i,n*3);i+=n*6+(n%2)*2
  const p=new Float32Array(n*3),norm=new Int8Array(n*3),col=new Uint8Array(n)
  for(let a=0;a<n;a++){
   p[a*3]=raw[a*3]*x;p[a*3+1]=raw[a*3+1]*y;p[a*3+2]=raw[a*3+2]*z
   norm[a*3]=pn[a*4];norm[a*3+1]=pn[a*4+1];norm[a*3+2]=pn[a*4+2];col[a]=pn[a*4+3]
  }
  list.push({indices,p,norm,col,n})
 }
 return list
}
const T=await loadThree()
const canvas=$('art')
const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
renderer.autoClear=false
const view=new T.PerspectiveCamera(32,1,.1,1000),sunCam=new T.OrthographicCamera(-1,1,1,-1,.1,1300)
const scene=new T.Scene(),effect=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,2)
const matrices=new Float32Array(1024*24*4)
const poseMap=new T.DataTexture(matrices,1024,24,T.RGBAFormat,T.FloatType)
const shadowRT=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048),minFilter:T.NearestFilter,magFilter:T.NearestFilter})
const floatTarget=renderer.extensions.has('EXT_color_buffer_float')
const rt=new T.WebGLRenderTarget(4,4,{type:floatTarget?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(4,4)})
const light=new T.Vector3(-.59,.73,.53).normalize()
const sunVP=new T.Matrix4()
const uniforms=Object.fromEntries(Object.entries({paint:[],sun:light,sunVP,lightDepth:shadowRT.depthTexture,matrices:poseMap,energy:0,exposure:1,span:300,lowcost:0,arc:0,clockT:0,accent:new T.Color(),frame:rt.texture,zbuf:rt.depthTexture,pixel:new T.Vector2(),nearZ:.1,farZ:1000,invertPV:new T.Matrix4(),eye:view.position,mood:1}).map(([k,value])=>[k,{value}]))
const shader=new T.ShaderMaterial({uniforms,vertexShader:verts,fragmentShader:frag,side:T.DoubleSide})
const depthMat=new T.ShaderMaterial({uniforms,vertexShader:verts,fragmentShader:depthFrag,side:T.DoubleSide})
effect.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:quad,fragmentShader:finish,depthTest:false,depthWrite:false})))
const schemes=[
 ['263640','667683','111d28','ede6d3','b8b4a5','f8821a','ffc35f','c07742','a5b7bf','143949','254359','c3cace','93faff','ffb135','000000','a5a19a','199995','b91a18','638877','ffffff'],
 ['243841','517079','0b1c2a','e0eceb','a4c4bc','109c9d','f79e54','d98949','9fb9c2','063f48','2f505f','bccbd5','58fff6','ffa159','000000','9ca7a5','119e9a','cf4333','336566','ffffff'],
 ['252d3a','545e70','101622','cfd9e4','8a9bae','dc3529','ed8042','ae6651','a2aebf','10273f','133869','dce1e6','77d8ff','ff4e15','000000','93969e','157784','da2820','467378','ffffff']
].map(l=>l.map(c=>new T.Color('#'+c)))
let nativeShapes,tracks,extras=[],frames=[],tables=[],current=-1
async function data(){
 const raw=new Float32Array(await inflate('clips'))
 let start=0
 for(const n of metadata.lengths){
  const tracks=[]
  for(let k=start;k<start+n;){
   const mesh=raw[k++],kind=metadata.kinds[raw[k++]],id=raw[k++],count=raw[k++]
   tracks.push({mesh,kind,id,count,keys:raw.subarray(k,k+13*count),slot:tracks.length})
   k+=count*13
  }
  frames.push(tracks);start+=n
 }
 nativeShapes=decode(await inflate('native'))
 for(const name of names)extras.push(decode(await inflate(name.toLowerCase())))
}
function batch(shape,slots,perVertex=false){
 const g=perVertex?new T.BufferGeometry():new T.InstancedBufferGeometry()
 const attr=(k,a,n,normalize=false)=>g.setAttribute(k,new T.BufferAttribute(a,n,normalize))
 attr('position',shape.p,3);attr('normal',shape.norm,3,true);attr('shade',shape.col,1)
 if(perVertex)attr('slot',slots,1)
 else{g.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(slots),1));g.instanceCount=slots.length}
 g.setIndex(new T.BufferAttribute(shape.indices,1))
 const mesh=new T.Mesh(g,shader);mesh.frustumCulled=false;mesh.matrixAutoUpdate=false
 return mesh
}
function merge(list){
 let n=0,m=0
 for(const [geo] of list){n+=geo.n;m+=geo.indices.length}
 if(!n)return
 const p=new Float32Array(3*n),norm=new Int8Array(3*n),col=new Uint8Array(n),slots=new Uint16Array(n),indices=new Uint32Array(m)
 let offset=0,ix=0
 for(const [g,id] of list){
  p.set(g.p,3*offset);norm.set(g.norm,3*offset);col.set(g.col,offset);slots.fill(id,offset,offset+g.n)
  for(let k=0;k<g.indices.length;k++)indices[ix++]=offset+g.indices[k]
  offset+=g.n
 }
 return batch({p,norm,col,indices},slots,true)
}
// Both the release clip and the erection clip use stable row keys.
const sorted=rows=>rows.slice().sort((a,b)=>a.mesh-b.mesh||a.id-b.id||a.kind.localeCompare(b.kind))
function establish(level){
 if(level===current)return
 current=level
 for(const o of [...scene.children]){scene.remove(o);if(o.isMesh)o.geometry.dispose()}
 const live=sorted(frames[level*2]),open=level<8?sorted(frames[level*2+1]):null
 const batches=new Map(),pieces=[],barrels=[],linkSlots=[]
 let next=live.length
 for(let k=0;k<live.length;k++){
  const t=live[k],{kind,id,mesh}=t
  t.slot=k
  if(open){
   const o=open[k]
   if(!o||o.mesh!==mesh||o.kind!==kind||o.id!==id)throw Error('Handoff mismatch at phase '+level+' • '+kind+' '+id)
   o.slot=k
  }
  if(kind==='Rotor'&&id<128){
   const i=id%8,j=id>>3
   barrels.push({slot:k,i,j,first:next})
   for(let a=0;a<3;a++)pieces.push({key:[i,j,a].join('/'),slot:next++,zone:i<2?1:i<5?2:3})
   continue
  }
  if(!batches.has(mesh))batches.set(mesh,[])
  batches.get(mesh).push(k)
  const key=kind+'/'+id
  if(variants.designs[0][key]!==undefined)pieces.push({key,slot:k,zone:kind==='Knuckle'||kind==='Gimbal'?3:0})
 }
 for(const b of barrels){
  b.pivot=next
  for(let i=0;i<6;i++)linkSlots.push(next++)
 }
 if(linkSlots.length)scene.add(batch(strut,linkSlots))
 if(next>6144)throw Error('Pose table overflow')
 for(const [a,slots] of batches)scene.add(batch(nativeShapes[a],slots))
 const decks=Array.from({length:3},()=>[])
 for(let v=0;v<3;v++)for(let zone=0;zone<4;zone++){
  const geo=merge(pieces.filter(p=>p.zone===zone).map(p=>[extras[v][variants.designs[v][p.key]],p.slot]))
  if(geo){
   const chips=geo.geometry.attributes.shade.array
   for(let k=0;k<chips.length;k++)chips[k]+=20*(v+1)
   scene.add(geo);decks[v][zone]=geo
  }
 }
 tables={live,open,barrels,decks}
}
const m4=new T.Matrix4(),q=new T.Quaternion(),q1=new T.Quaternion(),scale=new T.Vector3(),pos=new T.Vector3()
function write(k,arr,clip){
 const b=k*16
 for(let i=0;i<3;i++){
  const ix=b+4*i
  matrices[ix]=arr[i];matrices[ix+1]=arr[4+i];matrices[ix+2]=arr[8+i];matrices[ix+3]=arr[12+i]
 }
 matrices[b+12]=clip
}
function animateTrack({slot,count,keys:a},t){
 let lo=0,hi=count
 while(lo+1<hi){const mid=(lo+hi)>>1;if(a[mid*13]<=t)lo=mid;else hi=mid}
 const k=lo*13,j=Math.min(k+13,13*(count-1))
 if(a[k+1]===0){matrices[16*slot+12]=1000;return}
 const w=k===j?0:clamp((t-a[k])/(a[j]-a[k]))
 const val=n=>lerp(a[k+n],a[j+n],w)
 pos.set(val(2),val(3),val(4));q.fromArray(a,k+5)
 if(w>0)q.slerp(q1.fromArray(a,j+5),w)
 scale.set(val(9),val(10),val(11))
 m4.compose(pos,q,scale)
 write(slot,m4.elements,Math.abs(a[j+12]-a[k+12])>4?a[k+12]:val(12))
}
// Telescoping load paths from the moving collars to both end stops.
const strut=(()=>{
 const geo=new T.CylinderGeometry(.082,.082,1,10,1)
 geo.translate(0,.5,0)
 const p=geo.attributes.position.array,norm=Int8Array.from(geo.attributes.normal.array,n=>Math.round(n*127))
 return {p,norm,col:new Uint8Array(p.length/3).fill(8),indices:geo.index.array}
})()
const startLink=new T.Vector3(),tip=new T.Vector3(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
function couple(slot,origin,tip,clip){
 dir.subVectors(tip,origin)
 const len=dir.length()
 q.setFromUnitVectors(up,dir.normalize())
 m4.compose(origin,q,scale.set(1,len,1))
 write(slot,m4.elements,clip)
}
// Native beam and burst timing.
const discharge=new T.Group(),effMat=(rgb,a)=>new T.MeshBasicMaterial({color:rgb,opacity:a,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
const beamGlow=new T.Group(),pulseGlow=new T.Group()
discharge.add(beamGlow,pulseGlow)
for(let i=0;i<5;i++){
 const tube=new T.Mesh(new T.CylinderGeometry(.47*(1+i),.47*(1+i),492,24),effMat(i===0?0xffffff:0x48eaff,.88/(i+1)))
 tube.position.y=505;beamGlow.add(tube)
 const glow=new T.Mesh(new T.SphereGeometry(6+4*i,32,20),effMat(i===0?0xffffff:0x5cefff,.74/(i+1)))
 pulseGlow.add(glow)
}
pulseGlow.position.y=272
const pin=new T.Matrix4(),joint=new T.Matrix4(),arm=new T.Matrix4()
const sparkN=1200, sparkPts=new Float32Array(sparkN*6),sparkRGB=new Float32Array(sparkN*6)
const sparksG=new T.BufferGeometry()
sparksG.setAttribute('position',new T.BufferAttribute(sparkPts,3))
sparksG.setAttribute('color',new T.BufferAttribute(sparkRGB,3))
const sparks=new T.LineSegments(sparksG,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
sparks.frustumCulled=false
let particles=0
const scratch=new T.Vector3()
function weld(mat,x,y,z,t,id,scale){
 for(let i=0;i<12&&particles<sparkN;i++){
  const phi=3.8832*i+id*1.37,life=(t*4+i*.193+id*.75)%1
  scratch.set(x,y,z).applyMatrix4(mat)
  const k=particles++*6
  for(let l=0;l<2;l++){
   const a=life+.085*l,j=k+3*l
   sparkPts[j]=scratch.x+Math.cos(phi)*scale*a;sparkPts[j+1]=scratch.y+scale*(a*.35*Math.sin(phi)-a*a*1.21);sparkPts[j+2]=scratch.z+Math.sin(phi)*scale*a
   sparkRGB[j]=(1.-life)*6;sparkRGB[j+1]=(1.-life)*(l?1.6:3.5);sparkRGB[j+2]=(1.-life)*(l?.42:2.)
  }
 }
}
function pose(level,t,opening,pulse){
 establish(level)
 const list=opening?tables.open:tables.live
 particles=0
 const u=opening?1:Math.min(1,t*(level===8?42/36:1))
 const locked=level===8?4:level===7?2:0, count=level===8?3:2
 for(const a of list){
  animateTrack(a,t)
  if(!opening&&level>=1&&level<=5&&matrices[a.slot*16+12]<800){
   const leaf=level===1&&a.kind==='Shield'&&a.id>=8
   const cheek=a.kind==='Scute'&&a.id%10===level
   if(leaf||cheek){
    const slot=leaf?(a.id-8)%3:Math.floor(((a.id%10000-a.id%10)/10-120)/8)
    const w=(u-.66-.018*slot)/.14
    if(w>0&&w<1){
     pin.fromArray(matrices,a.slot*16).transpose()
     pin.elements[3]=pin.elements[7]=pin.elements[11]=0;pin.elements[15]=1
     weld(pin,leaf?.3*(w-.5):0,leaf?.65:w-.5,leaf?2.04+slot*.081:.057,t*25,a.id,.33)
    }
   }
  }
 }
 for(const {i,j,slot,first,pivot} of tables.barrels){
  const b=slot*16,clip=matrices[b+12]
  if(clip>800){
   for(let k=0;k<3;k++)matrices[(first+k)*16+12]=1000
   for(let k=0;k<6;k++)matrices[(pivot+k)*16+12]=1000
   continue
  }
  const local=i<locked?1:(u-.06)*count/(level===7?.505:.82)-(i-locked)
  const h=variants.seats[i+1]-variants.seats[i]
  const R=variants.radius[i],angle=j*PI/8
  const bottom=matrices[b+7]-.65,delay=(j%4)*.011
  // The doors ride in separate depth lanes behind the spine. Each lane
  // opens to full width inside a 22.5 degree sector before docking.
  const stroke=local-delay,seat=R+.44,D=1.98
  // Envelope across Vault, Tidal and Vector, including the wide muzzle lugs.
  const half=(R*.197+(i<5?.019:.246)-.44)/2,centre=.44+half
  const slope=Math.tan(PI/16)
  const park=Math.max(.72*R,half/slope+.62+2*D)
  const push=ramp(stroke,.506,.739),lock=ramp(stroke,.86,.962)
  const rail=lerp(park,seat+D+.045,push)-(D+.045)*lock
  pin.makeRotationY(angle).setPosition(Math.sin(angle)*rail,bottom,Math.cos(angle)*rail)
  write(first,pin.elements,clip)
  const carrier=Math.hypot(matrices[b+3],matrices[b+11])
  for(let stop=0;stop<2;stop++){
   const y=stop?h-.83:.81
   startLink.set(0,y,carrier-rail-.64).applyMatrix4(pin)
   tip.set(0,y,-.355).applyMatrix4(pin)
   couple(pivot+stop,startLink,tip,clip)
  }
  const swing=.31*ramp(stroke,.627,.701)*(1-ramp(stroke,.704,.773))
  const s=Math.sin(swing),c=Math.cos(swing),drop=half*s
  const lift=ramp(stroke,.788,.855)
  for(const sign of [-1,1]){
   const rear=sign===(j%2?1:-1)
   const depth=(D+drop)*(1-lock)+(rear?(D+2*drop)*(1-lift):0)
   const slide=rear?ramp(stroke,.629,.859):ramp(stroke,.601,.776)
   // Tangential travel is constrained by the innermost projected corner.
   const limit=centre+slope*(rail-depth-seat)+.01-(.962+half*slope)*s-(half+.95*slope)*(1-c)
   const x=sign*Math.max(0,Math.min(centre*slide,limit))
   joint.makeTranslation(x,0,.504-depth).multiply(arm.makeRotationY(sign*swing)).multiply(arm.makeTranslation(-sign*centre,0,-.504))
   arm.multiplyMatrices(pin,joint)
   write(first+(sign>0?2:1),arm.elements,clip)
   for(let stop=0;stop<2;stop++){
    const y=stop?h-.815:.805
    startLink.set(sign*.22,y,carrier-rail-.73).applyMatrix4(pin)
    tip.set(sign*centre,y,-.376).applyMatrix4(arm)
    couple(pivot+(sign>0?4:2)+stop,startLink,tip,clip)
   }
   const seal=(local-.9-delay)/.062
   if(seal>0&&seal<1)weld(pin,sign*.44,.46+(h-.92)*(j%2?seal:1-seal),.43,t*36,2*j+sign,1.35)
  }
 }
 poseMap.needsUpdate=true
 if(sparks.parent!==scene)scene.add(sparks)
 sparks.visible=particles>0;sparksG.setDrawRange(0,particles*2)
 sparksG.attributes.position.needsUpdate=true;sparksG.attributes.color.needsUpdate=true
 const shot=level===8&&!opening?t*42-36:-1
 if(discharge.parent!==scene)scene.add(discharge)
 const ray=ramp(shot,1.58,1.93)*(1-ramp(shot,2.76,3.2)),burst=ramp(shot,2.72,3.04)*(1-ramp(shot,3.04,4.5))
 beamGlow.scale.set(ray,1,ray);pulseGlow.scale.setScalar(burst)
 beamGlow.visible=ray>.0001;pulseGlow.visible=burst>.0001
 discharge.visible=beamGlow.visible||pulseGlow.visible
 uniforms.arc.value=ray+burst
 uniforms.energy.value=opening?.37*Math.sin(t*PI):.47*ramp(u,.51,.9)*(1-ramp(u,.9,1))+ramp(shot,0,2.92)*(1-ramp(shot,3.1,4.6))*3+pulse*2.5
}
function design(v,mix){
 for(let a=0;a<3;a++)for(let i=0;i<4;i++)if(tables.decks[a][i])tables.decks[a][i].visible=(mix?mix[i]:v)===a
 uniforms.paint.value=[...schemes[mix?mix[0]:v],...schemes.flat()]
 uniforms.accent.value.set(colors[v])
}
function draw(x,w,h,density,fast,dark){
 const width=Math.max(2,Math.round(w*density)),height=Math.max(2,Math.round(h*density))
 rt.setSize(width,height)
 uniforms.pixel.value.set(1/width,1/height)
 uniforms.lowcost.value=fast?1:0
 uniforms.exposure.value=dark?.48:1
 uniforms.mood.value=dark?0:1
 uniforms.nearZ.value=view.near;uniforms.farZ.value=view.far
 uniforms.invertPV.value.multiplyMatrices(view.matrixWorld,view.projectionMatrixInverse)
 renderer.setScissorTest(false)
 const res=fast?1024:2048
 shadowRT.setSize(res,res)
 const hide=sparks.visible,visible=discharge.visible;discharge.visible=false
 sparks.visible=false
 scene.overrideMaterial=depthMat
 renderer.setRenderTarget(shadowRT);renderer.clear();renderer.render(scene,sunCam)
 scene.overrideMaterial=null
 sparks.visible=hide;discharge.visible=visible
 renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,view)
 renderer.setRenderTarget(null);renderer.setViewport(x,0,w,h);renderer.render(effect,ortho)
}
