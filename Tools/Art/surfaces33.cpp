// Highwater physical surface generator. Native code keeps per-texel work
// deterministic and independent of installed art packages. Dimensions in cm.
#define NOMINMAX
#include <windows.h>
#include <cstdio>
#include <cstring>
#include <algorithm>
#include <cmath>
#include <vector>
#include <string>
#include <fstream>
#include <sstream>
#include <cstdint>
#include <array>
#include <cassert>
#include <omp.h>
using namespace std;
using U=uint32_t;using B=unsigned char;
static const U tones[]={
 0x111317,0x2a2f37,0x505662,0x939ba5,0xbfc6cc,0xe6e5df,0xf29432,0xf8ba3c,
 0x08696f,0x13b9b2,0xc27348,0xdcb370,0xe8efec,0x5cfff1,0xff6924,0xa9372d,
 0x303234,0x735649,0x976144,0xb49680,0x6388aa,0x3788af,0x534f7a,0xa2bb59,
 0xf6c643,0x223842,0x172831,0xffefbb,0x4d979a,0xa6432c,0x899796,0x99e3eb,
 0xdc9935,0x395561,0x1a272f,0x09282d,0xf4d898,0xd6eaeb,0x0b363e,0x1a2931,
 0x222e38,0x203844,0x293e47,0x1c3340,0xdddac4,0x232833
};
struct Pixel{B b,g,r;};
struct Colour{
 float r,g,b;
 Colour(int x):r((x>>16)&255),g((x>>8)&255),b(x&255){}
 Colour(float R,float G,float B):r(R),g(G),b(B){}
 Colour operator+(float x)const{return {r+x,g+x,b+x};}
 Colour tint(Colour y,float a)const{return {r+(y.r-r)*a,g+(y.g-g)*a,b+(y.b-b)*a};}
};
float sat(float v){return min(1.f,max(0.f,v));}
B byteOf(float f){return (B)min(255.f,max(0.f,f+.5f));}
float blend(float a,float b,float x){return a+(b-a)*x;}
float ramp(float v){v=sat(v);return v*v*(3-2*v);}
float frac(float x){return x-floorf(x);}
float sq(float v){return v*v;}
U hash32(U a){a^=a>>16;a*=0x7feb352dU;a^=a>>15;a*=0x846ca68bU;return a^(a>>16);}
float rnd(U x){return float(hash32(x)&0xffff)/32768.f-1;}
const int row=1024;
static float randomTable[row*row];
float noise(float x,float y){
 int i=int(floorf(x)),j=int(floorf(y));const float u=ramp(x-i),v=ramp(y-j);
 int x1=i&1023,x2=(i+1)&1023,y1=(j&1023)*1024,y2=((j+1)&1023)*1024;
 return blend(blend(randomTable[y1+x1],randomTable[y1+x2],u),
              blend(randomTable[y2+x1],randomTable[y2+x2],u),v);
}
struct Chart {int x,y,w,h,c,kind,serial,item,sx,sy;};
const int N=2048;
struct Atlas{
 vector<Pixel> colour,normal,surface;
 vector<float> heights;
 int num,margin,family,group;
 string title,tag;
 vector<Chart> tiles;
 HDC dc;
 unsigned int* letters=nullptr;
 HBITMAP bmp;
 Atlas():colour(N*N),normal(N*N,Pixel{255,128,128}),surface(N*N,Pixel{130,20,0}),heights(N*N){
  dc=CreateCompatibleDC(NULL);BITMAPINFO info={};
  info.bmiHeader.biSize=sizeof(BITMAPINFOHEADER);info.bmiHeader.biWidth=N;
  info.bmiHeader.biHeight=-N;info.bmiHeader.biPlanes=1;info.bmiHeader.biBitCount=32;
  bmp=CreateDIBSection(dc,&info,DIB_RGB_COLORS,(void**)&letters,NULL,0);
  SelectObject(dc,bmp);SetTextColor(dc,RGB(255,255,255));SetBkMode(dc,TRANSPARENT);
 }
 void write(string path,const vector<Pixel>& data){
  unsigned char h[18]={};h[2]=2;h[13]=N>>8;h[15]=N>>8;h[16]=24;h[17]=32;
  ofstream f(path,ios::binary);f.write((char*)h,18);f.write((char*)data.data(),data.size()*3);
  if(!f.good())throw runtime_error("Cannot write "+path);
 }
 void text(const Chart&a,float x,float y,float width,float height,const string& phrase){
  auto face=CreateFontA(-max(8,int(height*a.h)),0,0,0,FW_BOLD,0,0,0,ANSI_CHARSET,OUT_TT_PRECIS,CLIP_DEFAULT_PRECIS,ANTIALIASED_QUALITY,FF_SWISS,"Bahnschrift");
  auto old=SelectObject(dc,face);SIZE sz;GetTextExtentPoint32A(dc,phrase.c_str(),int(phrase.size()),&sz);
  if(sz.cx>a.w*width){
   SelectObject(dc,old);DeleteObject(face);
   face=CreateFontA(-max(7,int(height*a.h*a.w*width/sz.cx)),0,0,0,FW_BOLD,0,0,0,ANSI_CHARSET,OUT_TT_PRECIS,CLIP_DEFAULT_PRECIS,ANTIALIASED_QUALITY,FF_SWISS,"Bahnschrift");
   SelectObject(dc,face);
  }
  TextOutA(dc,a.x+int(x*a.w),a.y+int(y*a.h),phrase.data(),int(phrase.size()));
  SelectObject(dc,old);DeleteObject(face);
 }
 void mark(const Chart&a){
  int k=a.c;
  string id=to_string(100+group).substr(1),lot="HW "+id+"    /    "+to_string(71582+num*19);
  // U is reversed for the asset ID plate by the chart exporter.
  if(k>=45){
   text(a,.077f,.12f,.545f,.23f,title);text(a,.078f,.54f,.47f,.124f,lot);
   text(a,.655f,.028f,.30f,.69f,id);
  }
  if(k==41||k==44){
   text(a,.41f,.235f,.52f,.155f,k==41?"ISOLATE":"ACCESS");
   text(a,.412f,.40f,.50f,.106f,k==41?"BEFORE SERVICE":"INSPECTION COVER");
   text(a,.425f,.704f,.37f,.064f,lot);
  }
  if(k==43){
   text(a,.41f,.095f,.514f,.22f,title);text(a,.415f,.646f,.45f,.115f,lot);
  }
  if(k==37){text(a,.372f,.68f,.27f,.073f,"LOAD");text(a,.372f,.772f,.28f,.047f,"0 - 100 %");}
 }
 void coat(const Chart&a){
  int k=a.c,W=a.w,H=a.h;
  const bool metal=k==3||k==4||k==10||k==11||k==18||k==20||k==30;
  const bool paint=k==1||k==2||k==5||k==6||k==7||k==8||k==9||k==15;
  const bool stone=(k>=16&&k<=19)||k==29||k==30;
  const bool liquid=(group==13||group==16)&&(k==21||k==22);
  const bool heat=(group==2||group==7||group==8||group==10||group==11);
  const bool mineral=family==2||stone;
  const bool panel=a.kind==3&&min(W,H)>94&&paint&&family==0&&k!=5&&a.serial%4==1;
  const bool cap=a.kind==2;
  const float seed=float(hash32(num*3217+a.serial*97013+k*45)&8191);
  const float x0=seed*.81f,y0=seed*.31f;
  for(int j=0;j<H;j++){
   float Y=y0+j;
   float brush=noise(seed,Y*.77f)*.72f+noise(seed,Y*.26f)*.28f;
   for(int i=0;i<W;i++){
    float X=x0+i,u=i/float(W-1),v=j/float(H-1);
    float ex=min(i,W-1-i),ey=min(j,H-1-j);
    float edge=a.kind==1?ey:min(ex,ey);
    const float dx=u-.5f,dy=v-.5f;
    const float rad=cap?sqrtf(dx*dx+dy*dy):0;
    if(cap)edge=fabsf(rad-.5f)*W;
    float cloud=noise(X*.018f,Y*.018f),mottle=noise(X*.104f,Y*.104f);
    float grain=rnd(U(i+j*W)+U(seed)*7291u);
    float pits=noise(X*.43f,Y*.43f);
    float side=ramp(1-edge/6.f);
    float dirt=3.3f*cloud+1.4f*mottle+.9f*grain;
    float fog=noise(X*.18f+.31f*mottle,Y*.013f)*.58f+noise(X*.065f,Y*.0075f)*.42f;
    float ox=heat?.13f:0;
    float patina=sat((cloud*.51f+.27f*mottle+.78f*fog-.55f)*1.6f)*(.45f+side);
    int q=(a.y+j)*N+i+a.x;
    Colour albedo(tones[min(45,k)]);
    float metalness=metal?.83f:paint?.12f:.06f;
    float roughness=metal?.335f:paint?.435f:k==31?.16f:.526f;
    float light=k==13?.91f:k==14?.94f:k==27?.77f:k==31?.13f:0;
    float height=.028f*grain+.034f*pits+.071f*mottle;
    roughness+=.04f*cloud+.028f*mottle+.029f*grain;
    if(paint||metal){
     const float scuff=ramp((.8f*mottle+.34f*cloud+.23f*pits+.24f*grain+.9f*side-1.09f)*3);
     const float scratch=ramp((noise((X+.32f*Y)*.022f,Y*.68f+.063f*X)-.87f)*9)*sat(.6f+cloud);
     float worn=sat(scuff+.8f*scratch);
     albedo=albedo.tint(Colour(0x584133),sat(.12f*patina+.025f*side+ox*side));
     albedo=albedo.tint(Colour(0x9ca2a5),worn*(paint?.65f:.28f));
     height-=.27f*worn+.10f*side;
     metalness=blend(metalness,.88f,worn*.8f);roughness+=.13f*patina-.14f*worn;
     if(metal){
      float groove=cap?sinf(rad*W*2.34f+.4f*cloud):brush;
      roughness+=groove*.062f;dirt+=groove*3.f;height+=.047f*groove;
      if(cap&&W>45){
       // Tool witness and a shallow relief ring on exposed turned caps.
       float ring=sat(1.2f-fabsf(rad-.391f)*W);
       dirt-=17*ring;height-=.26f*ring;
      }
     }else{
      height+=.04f*mottle+.018f*grain;dirt+=fog*.9f;
     }
     dirt-=side*3.8f;
    }
    if(mineral&&!liquid){
     float deposit=noise(X*.038f+.77f*mottle,Y*.034f-.54f*cloud);
     float vein=ramp(1.f-fabsf(deposit)*14)*sat(mottle+cloud);
     height+=.49f*pits+.78f*mottle+1.58f*deposit+.66f*vein;
     dirt+=7*pits+12*mottle+13*deposit+20*vein;
     roughness+=.19f;metalness*=.45f;
     if(family==2)albedo=albedo.tint(Colour(0xb4c3c5),vein*.6f);
    }
    if(panel){
     float inset=min(ex,ey);
     float gap=ramp(1.3f-fabsf(inset-7.5f));
     height-=gap*.72f;dirt-=gap*38;
     float d=sqrtf(sq(ex-13.5f)+sq(ey-13.5f));
     if(d<4.5f){height+=d<2.7f?.6f:-.45f;albedo=Colour(d>3||d<1.6f?0x202427:0x969b9e);metalness=.75f;}
    }
    if(k==24||k==32)albedo=Colour(tones[frac(u*(k==24?11.f:6.f)+v*.75f)<.49f?0:7]);
    if(k==25||k==33){
     const float A=frac(u*14+v*14),D=frac(u*14-v*14);
     float grate=max(ramp(2.3f-fabsf(A-.5f)*12),ramp(2.3f-fabsf(D-.5f)*12));
     albedo=Colour(0x0b0f15).tint(Colour(0x545962),grate);height+=grate*1.52f;metalness=.62f;
    }
    if(k==26||k==42){
     float f=frac(v*(k==42?10:7)),g=ramp((f-.48f)*6)*ramp((1-f)*12);
     albedo=Colour(0x11151b).tint(Colour(0x59626c),g);height+=g*1.58f;metalness=.61f;
     if(k==42&&(fabsf(dx)>.399f||fabsf(dy)>.39f||fabsf(dx)<.024f)){
      albedo=Colour(0x373d48);height=1.36f+grain*.062f;
     }
    }
    if(k==28||k==35){height+=brush*.03f;light=.09f+.12f*(1-v);}
    if(k==34||k==36){
     bool on=fabsf(u-.52f+fabsf(dy)*.6f)<.135f&&fabsf(dy)<.4f;
     albedo=Colour(tones[on?(k==34?13:7):0]);light=on&&k==34?.58f:0;
    }
    if(k==37){
     float r=sqrtf(dx*dx+dy*dy),t=atan2f(dx,-dy);
     int f=r>.49f?0:r>.451f?4:5;
     if(r>.318f&&r<.441f&&fabsf(t)<2.49f&&cosf(t*12.73f)>.964f)f=1;
     if(r>.38f&&r<.436f&&fabsf(t)<2.49f&&cosf(t*63.65f)>.954f)f=2;
     if(r>.241f&&r<.28f&&t>1.32f&&t<2.4f)f=15;
     if(r>.241f&&r<.28f&&t>-.95f&&t<1.31f)f=8;
     albedo=Colour(tones[f]);roughness=.23f;
    }
    if(k==38||k==39){
     float t=u*12;bool active=t<(k==38?8:6);
     albedo=Colour(0x0d2026);if(frac(t)<.8f&&fabsf(dy)<.32f){
      albedo=Colour(tones[active?(k==38?13:7):2]);light=active?.54f:0;height+=.64f;
     }
     if(frac(2*t)<.16f&&fabsf(v-.881f)<.026f)albedo=Colour(0xa8babb);
    }
    if(k==40){
     albedo=Colour(0x141b21);if(fabsf(fabsf(dx)-.24f)<.042f||fabsf(v-.48f-sinf(10*u)*.06f)<.05f||fabsf(v-.68f-sinf(10*u)*.06f)<.032f)albedo=Colour(0xdde6e0);
    }
    if(k==41||k==42||k==44){
     if(k!=42)albedo=Colour(k==41?0xef9529:0xa1abae);
     float r=sqrtf(sq(fabsf(dx)-.443f)+sq(fabsf(dy)-.432f));
     if(r<.026f){albedo=Colour(r<.013f?0x161a1e:0x9fa5af);height-=r<.013f?1.2f:.3f;}
     if(k==41&&v>.231f&&v<.73f&&fabsf(u-.244f)<.315f*(v-.23f)){
      bool stripe=fabsf(u-.244f)>.314f*(v-.295f)||v>.69f||(fabsf(u-.244f)<.012f&&v>.429f&&v<.646f&&fabsf(v-.587f)>.017f);
      albedo=Colour(stripe?0x151819:0xffd248);
     }
     if(edge<7){albedo=Colour(edge<4?0x181e22:0x687781);height-=.6f;}
     if(k!=42&&u>.41f&&u<.85f&&v>.544f&&v<.78f){
      albedo=Colour((v>.58f&&v<.69f&&rnd(i)>.07f)?0x121419:0xdde0d9);
     }
    }
    if(k>=43&&k!=44){
     if(u<.039f||v>.895f)albedo=Colour(0xffae3c);
     else if(k>=45&&u>.074f&&u<.533f&&v>.413f&&v<.506f&&rnd(i)>.05f)albedo=Colour(0xadbbb9);
     if(k==43&&u<.31f&&u>.098f&&fabsf(dy)<.283f&&(fabsf(fabsf(u-.204f)-.083f)<.022f||fabsf(dy)<.061f))albedo=Colour(0xe6eded);
    }
    if(k>=37){
     float ink=(letters[q]&255)/255.f;
     albedo=albedo.tint(Colour(k==37||k==41||k==44?0x13212d:0xe4ece9),ink);
     height+=.14f*ink;
    }
    if(liquid){
     albedo=Colour(k==21?0x186472:0x7d4931);
     float r=sqrtf(dx*dx+dy*dy),arg=atan2f(dy,dx);
     float h=sinf(23*r+3*arg)+.53f*sinf(51*r+4*arg);
     dirt=3*h;light=.032f;roughness=.21f;metalness=.054f;height=h*.76f+cloud*.135f;
    }
    // Conveyor-scale parts share the broad value groups and satin finish of the equipment.
    // Fewer high-frequency marks prevent scintillation on moving belts and lifts.
    if(family==1){
     if(k<24&&k!=13&&k!=14){
      albedo=albedo.tint(Colour(tones[k]),mineral?.45f:.63f);
      roughness=blend(roughness,mineral?.76f:metal?.47f:.535f,.87f);
      metalness=blend(metalness,mineral?.045f:metal?.62f:.08f,.84f);
     }
     height*=mineral?.18f:.32f; dirt*=mineral?.28f:.19f; light*=.65f;
    }else if(family==2){
     height*=.14f;dirt*=.22f;metalness=.03f;roughness=.8f;
    }else if(k<32){
     height*=.66f;dirt*=.68f;
    }
    if(k>=32)dirt*=.29f;
    colour[q]={byteOf(albedo.b+dirt),byteOf(albedo.g+dirt),byteOf(albedo.r+dirt)};
    surface[q]={byteOf(roughness*255),byteOf(metalness*255),byteOf(light*255)};
    heights[q]=height;
   }
  }
  // Edge extrusion is computed after normal derivatives to prevent mip seams.
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){
   int q=a.x+i+(a.y+j)*N;
   float gx=(heights[q-(i>0)]-heights[q+(i+1<W)])*.58f;
   float gy=(heights[q-(j>0?N:0)]-heights[q+(j+1<H?N:0)])*.58f;
   float norm=127.f/sqrtf(1+gx*gx+gy*gy);
   normal[q]={byteOf(128+norm),byteOf(128+gy*norm),byteOf(128+gx*norm)};
  }
  for(int j=-margin;j<H+margin;j++)for(int i=-margin;i<W+margin;i++){
   if(i>=0&&i<W&&j>=0&&j<H)continue;
   int q=a.x+i+(a.y+j)*N,src=a.x+clamp(i,0,W-1)+(a.y+clamp(j,0,H-1))*N;
   normal[q]=normal[src];surface[q]=surface[src];colour[q]=colour[src];
  }
 }

 void detail(){
  #pragma omp parallel for schedule(static)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){
   float x=i*.25f,y=j*.25f;
   float level=noise(x/16,y/16),pattern=noise(x/4,y/4);
   float tooth=noise(x*2,y*2);
   float scar=ramp((noise(x*.125f,y*2)-.791f)*6)*sat(level-pattern);
   float grain=rnd(i+j*N);
   colour[i+j*N]={byteOf(128+level*20+scar*39),byteOf(128+grain*41+tooth*29+pattern*24+scar*78),byteOf(128+level*37+pattern*33+tooth*25+grain*23-scar*66)};
  }
  write("T_HWGrain.tga",colour);
 }
 void generate(const string& name){
  ifstream fi("../Charts/"+name+".plan");
  int w,count;fi>>w>>num>>margin>>family>>count;
  if(!fi||w!=N)throw runtime_error("bad layout "+name);
  tag=name;group=num%100;
  getline(fi,title);title.erase(0,1);
  fill(letters,letters+N*N,0);
  fill(colour.begin(),colour.end(),Pixel{46,41,38});
  fill(normal.begin(),normal.end(),Pixel{255,128,128});
  fill(surface.begin(),surface.end(),Pixel{125,23,0});
  tiles.resize(count);
  for(auto &a:tiles){
   fi>>a.x>>a.y>>a.w>>a.h>>a.c>>a.kind>>a.serial>>a.item>>a.sx>>a.sy;
   if(!fi||min(a.x,a.y)<margin||max(a.x+a.w,a.y+a.h)>N-margin)throw runtime_error("bad island");
   if(a.c>=37)mark(a);
  }
  GdiFlush();
  #pragma omp parallel for schedule(dynamic,1)
  for(int i=0;i<count;i++)coat(tiles[i]);
  auto prefix="T_HW"+tag;
  write(prefix+"Finish.tga",colour);write(prefix+"Surface.tga",surface);write(prefix+"Normal.tga",normal);
  printf("%s %d 2048x2048\n",name.c_str(),count);fflush(stdout);
 }
};
int main(int argc,char**argv){
 omp_set_num_threads(3);
 for(int i=0;i<row*row;i++)randomTable[i]=rnd(i);
 Atlas atlas;
 for(int i=1;i<argc;i++){
  if(string(argv[i])=="Grain")atlas.detail();
  else atlas.generate(argv[i]);
 }
 return 0;
}
