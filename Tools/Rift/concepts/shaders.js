// The model pass, light-depth pass and contact pass all share the same rigid pin matrices.
const verts=`
attribute float shade, slot;
uniform highp sampler2D matrices;
uniform mat4 sunVP;
varying vec3 P, N;
varying vec4 shadowCoord;
varying float chip, baseClip;
void main(){
 int i=int(slot+.5);
 ivec2 pin=ivec2((i%256)*4,i/256);
 vec4 a=texelFetch(matrices,pin,0), b=texelFetch(matrices,pin+ivec2(1,0),0), c=texelFetch(matrices,pin+ivec2(2,0),0);
 vec4 p=vec4(position,1.);
 P=vec3(dot(a,p),dot(b,p),dot(c,p));
 N=vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));
 baseClip=texelFetch(matrices,pin+ivec2(3,0),0).x;
 chip=shade;
 shadowCoord=sunVP*vec4(P,1.);
 gl_Position=baseClip>800.?vec4(3.,3.,3.,1.):projectionMatrix*viewMatrix*vec4(P,1.);
}`
const frag=`
varying vec3 P,N;
varying vec4 shadowCoord;
varying float chip,baseClip;
uniform vec3 paint[80],sun;
uniform sampler2D lightDepth;
uniform float energy,exposure,clockT,span,lowcost,arc;
float hash(vec2 p){
 vec3 p3 = fract(vec3(p.xyx)*.1031);
 p3 += dot(p3, p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float visibility(float nl){
 vec3 pos=shadowCoord.xyz*.5+.5;
 if(any(lessThan(pos,vec3(0.)))||any(greaterThan(pos,vec3(1.))))return 1.;
 float v=0.;
 float d=pos.z-(.000046+.00036*(1.-nl))*clamp(span*.005,.2,1.);
 vec2 delta=vec2(1./float(textureSize(lightDepth,0).x));
 vec2 ss=pos.xy/delta-.5, f=fract(ss);
 vec2 u=(floor(ss)+.5)*delta;
 float a=step(d,texture2D(lightDepth,u).x);
 float b=step(d,texture2D(lightDepth,u+vec2(delta.x,0.)).x);
 float c=step(d,texture2D(lightDepth,u+vec2(0.,delta.y)).x);
 float e=step(d,texture2D(lightDepth,u+delta).x);
 return mix(mix(a,b,f.x),mix(c,e,f.x),f.y);
}
void main(){
 if(P.y<baseClip)discard;
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 vec3 v=normalize(cameraPosition-P), r=reflect(-v,n);
 int colorIndex=int(chip+.5),index=colorIndex%20;
 float lambert=clamp(dot(n,sun),0.,1.), nv=max(.0,dot(n,v)), shade=visibility(lambert);
 vec3 base=paint[colorIndex];
 vec2 k=abs(n.y)>.65?P.xz:vec2(dot(P.xz,normalize(n.zx*vec2(1.,-1.))),P.y);
 float grain=hash(floor(k*330.))-.5;
 float brush=hash(floor(k*vec2(12.,340.)))-.5;
 float metal=(index==1||index==7||index==8||index==11)?.9:index==15?.03:.36;
 float detail=1.-smoothstep(.002,.038,length(fwidth(k)));
 float fleck=hash(floor(k*37.))-.5;
 float micro=1.-smoothstep(.008,.078,length(fwidth(k)));
 if(index!=12&&index!=13)base*=1.+fleck*.075*micro;
 base*=1.+(.09*grain+metal*.15*brush)*detail;
 if(index==18){
  float veins=sin(41.*P.y+9.*sin(12.*P.x)+5.*cos(22.*P.z));
  base=vec3(.052,.146,.109)*(.8+veins*.4+grain*.63);
  metal=.92;
 }
 if(index==15)base*=.98+.092*hash(floor(k*22.))+.038*grain;
 vec3 sky=mix(vec3(.17,.205,.27),vec3(.61,.734,.87),n.y*.45+.55);
 vec3 light=sky*(.64+.25*shade)+vec3(1.48,1.33,1.12)*lambert*shade;
 float rim=max(0.,dot(n,normalize(vec3(.5,.44,-.9))));
 light+=vec3(.26,.48,.72)*rim*rim;
 vec3 clr=base*light;
 float fres=pow(1.-nv,4.);
 vec3 refl=mix(vec3(.12,.105,.1),vec3(.27,.42,.66),smoothstep(-.26,.29,r.y));
 float studio=pow(max(0.,dot(r,normalize(vec3(-.68,.45,.83)))),12.)+
 .86*pow(max(0.,dot(r,normalize(vec3(.92,.33,-.2)))),19.);
 refl+=vec3(.82,.89,1.)*(studio+.4*exp(-abs(r.y-.09)*21.));
 float glint=pow(max(0.,dot(normalize(v+sun),n)),20.+metal*94.)*shade;
 clr+=(refl*(.18+.14*metal)+glint*vec3(.95,.86,.75))*mix(vec3(.17),base+.18,metal);
 clr+=refl*fres*(.18+metal*.33);
 if(index==14)clr=vec3(.001);
 if(index==12||index==13)clr=base*(1.9+energy*3.+.11*sin(2.*clockT+P.y*.37));
 if(arc>0.)clr+=arc*vec3(.18,.63,.91)*smoothstep(237.,275.,P.y)*(.09+.58*max(0.,dot(n,normalize(vec3(-P.x,1.,-P.z)))));
 gl_FragColor=vec4(clr*exposure,1.);
}`
const depthFrag=`varying vec3 P; varying float baseClip;
void main(){if(P.y<baseClip)discard;gl_FragColor=vec4(1.);}`
const quad=`varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const finish=`
varying vec2 uv0;
uniform sampler2D frame,zbuf;
uniform vec2 pixel;
uniform float nearZ,farZ,span,lowcost,mood;
uniform mat4 invertPV,sunVP;
uniform sampler2D lightDepth;
uniform vec3 eye, accent;
float linearZ(float d){return nearZ*farZ/(farZ-d*(farZ-nearZ));}
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 img(vec2 uv){return texture2D(frame,uv).rgb;}
vec3 studio(vec2 uv){
 vec4 pw=invertPV*vec4(uv*2.-1.,1.,1.);
 vec3 dir=normalize(pw.xyz/pw.w-eye);
 vec3 col=mix(vec3(.015,.021,.031),vec3(.069,.091,.117),(1.-smoothstep(.04,.82,length(uv-vec2(.48,.54)))));
 col+=vec3(.008,.013,.018)*uv.y;
 if(dir.y<-.001&&eye.y>-.68){
  float dist=(-.68-eye.y)/dir.y;
  vec3 f=eye+dist*dir;
  float d=length(f.xz);
  vec2 scaled=f.xz/8.;
  vec2 g=abs(fract(scaled-.5)-.5)/max(vec2(.0001),fwidth(scaled));
  float line=1.-min(min(g.x,g.y),1.);
  float ring=1.-smoothstep(.0,max(.035,fwidth(d)*1.25),abs(d-61.5));
  float visible=1.-smoothstep(61.,240.,d);
  vec3 pos=(sunVP*vec4(f,1.)).xyz*.5+.5;
  float sh=1.;
  if(all(greaterThan(pos,vec3(0.)))&&all(lessThan(pos,vec3(1.))))sh=mix(.39,1.,step(pos.z-.0002,texture2D(lightDepth,pos.xy).x));
  col=mix(col,(vec3(.047,.068,.086)+.018*line+accent*ring*.15)*sh*(.48+.52*smoothstep(32.,60.,d)),visible*.89);
 }
 return col*mix(.42,1.,mood);
}
void main(){
 vec2 uv=uv0;
 float d=texture2D(zbuf,uv).x;
 vec3 c=img(uv);
 vec3 env=studio(uv);
 float center=linearZ(d);
 float occ=0.; vec3 bloom=vec3(0.);
 float angle=6.28318*fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
 vec2 dir=vec2(cos(angle),sin(angle));
 mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
 float radius=clamp(span*.010,.028,1.3);
 for(int i=0;i<14;i++){
  if(lowcost>.5&&i>=7)break;
  float t=(float(i)+1.)/14.;
  vec2 su=uv+dir*pixel*(1.3+12.*t*t);
  float delta=center-linearZ(texture2D(zbuf,su).x);
  occ+=smoothstep(.002*radius,.22*radius,delta)*(1.-smoothstep(.23*radius,2.2*radius,delta));
  bloom+=max(img(su)-vec3(1.17),vec3(0.))*(1.-.5*t);
  dir=rot*dir;
 }
 if(d>=.999999)c=env;
 else {
  c*=1.-min(.47,occ*(lowcost>.5?.084:.048));
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  vec3 a=img(uv+dx),b=img(uv-dx),e=img(uv+dy),f=img(uv-dy);
  vec2 grad=vec2(luma(e-f),luma(b-a));
  float sharp=length(grad);
  vec2 delta=.39*grad*pixel/max(sharp,.0001);
  c=mix(c,(img(uv+delta)+img(uv-delta))*.5,.47*smoothstep(.07,.35,sharp));
 }
 if(lowcost<.5&&d<.999999){
  vec2 o=pixel*.55;
  vec3 smoothColor=(img(uv+o)+img(uv-o)+img(uv+vec2(o.x,-o.y))+img(uv+vec2(-o.x,o.y)))*.25;
  c=mix(c,smoothColor*(1.-min(.4,occ*.04)),.55);
 }
 c+=bloom*(lowcost>.5?.065:.037);
 c*=1.-.31*dot(uv-.5,uv-.5);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 float noise=(fract(sin(dot(uv,vec2(251.1,13.34)))*4452.13)-.5)/255.;
 gl_FragColor=vec4(pow(c,vec3(.454545))+noise,1.);
}`
