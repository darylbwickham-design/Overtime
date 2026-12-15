'use strict';
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const raw=process.env.HW_ART6?path.resolve(process.env.HW_ART6,'Raw'):path.resolve(__dirname,'../../../../tmp/HWArt6/Raw');fs.mkdirSync(raw,{recursive:true});
const byte=x=>Math.min(255,Math.max(0,Math.round(x)));
function png(w,h,rgba){
 const rows=Buffer.alloc((w*4+1)*h);
 for(let y=0;y<h;y++)rows.set(rgba.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);
 const int=x=>{let b=Buffer.alloc(4);b.writeUInt32BE(x);return b};
 const chunk=(name,b)=>{let data=Buffer.concat([Buffer.from(name),b]);return Buffer.concat([int(b.length),data,int(zlib.crc32(data))])};
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([int(w),int(h),Buffer.from([8,6,0,0,0])])),chunk('IDAT',zlib.deflateSync(rows,{level:6})),chunk('IEND',Buffer.alloc(0))])
}
// Rows 0–3 are swatches. Row 4 is screen printed service markings. Last cells hold asset numbers.
const inks=['0c0d11','242631','494d5c','8e94a4','c0c6d2','e6e5df','ee9441','f4bb44',
 '056269','14b6ae','b9653e','e1a956','ecf5ec','5cfff1','ff6924','a9342e',
 '303234','735649','976144','ad8972','5c82a6','398ab1','534f7a','a2bb59',
 'f6c643','223842','172831','fdf2c2','4d979a','ac4730','8c9d9b','96e3eb',
 'dc9935','395561','1a272f','09282d','f4d898','d6eaeb','0b363e','1a2931',
 '222e38','203844','293e47','1c3340','dddac4',...Array(19).fill('252632')].map(s=>s.match(/../g).map(x=>parseInt(x,16)));
const N=2048,S=N/8;
const metal=inks.map((_,k)=>[3,4,10,11,18,20,30].includes(k)?.83:[1,2,8,16,17,19,22,25,28].includes(k)?.35:.09);
const rough=inks.map((_,k)=>[4,13,14,21,27,31,35].includes(k)?.22:[16,17,18,19,29,30].includes(k)?.76:metal[k]>.5?.34:.46);
const glyph=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
function digit(x,y,num){
 if(x<0||y<0||x>=1||y>=1)return false;
 return glyph[num][Math.floor(y*5)*3+Math.floor(x*3)]==='1'
}
let maps;
function make(write){
 if(maps)return maps;
 let seed=13189297;
 function rnd(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296}
 const finish=new Uint8Array(N*N*4),surface=new Uint8Array(N*N*4),normal=new Uint8Array(N*N*4),height=new Float32Array(N*N);
 for(let k=0;k<64;k++){
  const base=inks[k],x0=k%8*S,y0=Math.floor(k/8)*S;
  for(let j=0;j<S;j++){
   const brush=(rnd()-.5)*6;
   for(let i=0;i<S;i++){
    const x=(i/S-.05)/.90,y=(j/S-.05)/.90,edge=Math.min(x,y,1-x,1-y),p=(x0+i+(y0+j)*N),idx=p*4;
    const dust=rnd(),grain=(dust-.5)*8,stain=2*Math.sin(i*.09+j*.12+k)+3*Math.sin(j*.16-i*.125)+1.2*Math.sin(i*.08-j*.45),rim=edge>=0&&edge<.012;
    let paint=base,lit=k===13?.93:k===14?.97:k===27?.8:k===31?.16:0,gloss=rough[k]*255,alloy=metal[k]*255;
    let h=grain*.09,shade=grain*.7+stain+brush*metal[k],relief=0;
    if(k<32&&rim&&dust+.12*stain>1.02){shade+=25;h-=2;alloy=170}
    if(k>=16&&k<=19||k===29||k===30){h+=stain*1.65+grain*1.3;shade+=stain*2+grain}
    // Metal grain belongs in the reflection and normal maps. Keep the albedo
    // readable at the icon mip and break up the highlight at arm's length.
    if(k===3||k===4||k===10||k===11||k===20){
     const tool=brush*.9+Math.sin(430*y+stain*.12)*1.7;
     const drag=Math.max(0,Math.sin(93*y+stain*.06)-.91)*Math.max(0,Math.sin(12*x+3*y));
     gloss+=tool*2.3+drag*117;h+=tool*.13-drag*6;shade+=tool*.41+drag*29
    }
    if(k===1||k===2||k===8||k===22){
     const coat=Math.sin(x*81+stain)*Math.cos(y*84+grain*.09);
     gloss+=coat*5;h+=coat*.25;
    }
    if(k===24||k===32)paint=inks[((x*(k===24?11:6)+y*.75+100)%1)<.49?0:7];
    if(k===25||k===33){
     const u=(x*13+100)%1,v=(y*13+100)%1;
     if(Math.abs(u-v)<.14||Math.abs(1-v-u)<.14){paint=inks[2];h+=2}else paint=inks[0];
    }
    if(k===26){const v=(y*7+100)%1;paint=inks[v<.54?0:v<.78?2:1];h+=v*6}
    if(k===28||k===35){shade+=Math.sin(y*370)*3;lit=.09+.12*(1-y)}
    if(k===34||k===36){let q=Math.abs(y-.5);paint=inks[(Math.abs(x-.52+q*.6)<.135&&q<.4)?k===34?13:7:0];lit=paint===inks[13]?.65:0}
    if(k===37){
     const dx=x-.5,dy=y-.5,r=Math.hypot(dx,dy),t=Math.atan2(dx,-dy);
     paint=inks[r>.49?0:r>.45?11:5];
     if(r>.345&&r<.437&&Math.abs(t)<2.43&&Math.cos(t*30)>.66)paint=inks[1];
     if(r>.24&&r<.31&&t>1.33&&t<2.4)paint=inks[15];
     if(r>.24&&r<.31&&t>-.85&&t<1.3)paint=inks[8];
     if(r<.06)paint=inks[0]
    }
    if(k===38||k===39){
     const q=x*10;
     if(q%1<.7&&y>.15&&y<.85){paint=inks[q<(k===38?7:5)?(k===38?13:7):2];lit=q<6?.62:0}
    }
    if(k===40){paint=inks[0];if(Math.abs(Math.abs(x-.5)-.24)<.042||Math.abs(y-.48-Math.sin(10*x)*.06)<.05||Math.abs(y-.68-Math.sin(10*x)*.06)<.032)paint=inks[5]}
    if(k===41||k===42||k===44){
     const dx=Math.abs(x-.5),dy=Math.abs(y-.5),a=Math.max(dx,dy,(dx+dy+.06)*.5);
     paint=inks[k===41?6:k===42?2:3];
     if(a>.475){paint=inks[a>.487?1:0];h-=4}
     if(a>.45&&a<.46){shade+=15;h+=1}
     const r=Math.hypot((dx-.407)*1.77,dy-.38);
     if(r<.033){paint=inks[r<.016?0:3];h-=r<.016?5:1}
     if(k===41&&x<.32&&x>.15&&y<.75&&y>.25){
      let tr=.13-Math.abs(x-.235)*1.7+y*.22;
      if(Math.abs(x-.235)<(y-.25)*.17)paint=inks[Math.abs(x-.235)>(y-.31)*.17||y>.695||Math.abs(x-.235)<.008&&y>.415&&Math.abs(y-.58)>.018?0:7]
     }
     if(k===42&&dx<.32&&dy<.31){
      const u=y*9%1;
      if(u<.64){paint=inks[u<.48?0:3];h-=u<.48?5:0}
     }
     if(k!==42&&x>.61&&x<.84&&y>.56&&y<.79){
      paint=inks[y<.61?0:5];
      if(x>.625&&x<.825&&((y>.64&&y<.71&&Math.sin(400*x)>.03)||(y>.725&&y<.746&&Math.sin(x*155)>.02)))paint=inks[1];
     }
    }
    if(k===43){
     paint=inks[1];
     if(x<.08)paint=inks[6];
     if(x>.15&&x<.38&&Math.abs(y-.5)<.29&&(Math.abs(Math.abs(x-.265)-.09)<.022||Math.abs(y-.5)<.054))paint=inks[5];
     if(x>.44&&x<.93&&Math.abs(y-.5)<.32){if(y<.58?Math.sin(x*124)+Math.sin(x*77)>.2:Math.sin(y*69)>.13&&x<.87)paint=inks[4]}
    }
    if(k>=45){
     const id=k-44;
     if(x<.046||y>.886)paint=inks[6];
     else if(digit((x-.42)/.20,(y-.167)/.606,Math.floor(id/10))||digit((x-.68)/.20,(y-.167)/.606,id%10))paint=inks[5];
     else if(x>.095&&x<.34&&y>.2&&y<.73&&(y<.38||Math.sin(67*y)>.06))paint=inks[y<.38?6:4];
     if(edge>=0&&edge<.028)paint=inks[2];
    }
    if(paint!==base&&k>=32)relief=1;
    if(edge<0)shade-=4;
    height[p]=h+relief;
    for(let l=0;l<3;l++)finish[idx+l]=byte(paint[l]+shade);
    finish[idx+3]=255;
    surface[idx]=byte(lit*255);surface[idx+1]=byte(alloy);surface[idx+2]=byte(gloss+stain*1.5+grain*1.35);surface[idx+3]=255
   }
  }
 }
 for(let p=0;p<N*N;p++){
  const dx=(height[p-1]-height[p+1]||0)*2.7,dy=(height[p-N]-height[p+N]||0)*2.7;
  normal[p*4]=byte(128+dx);normal[p*4+1]=byte(128+dy);normal[p*4+2]=255;normal[p*4+3]=255
 }
 if(write)for(const [name,bytes] of Object.entries({Finish:finish,Normal:normal,Surface:surface}))fs.writeFileSync(path.join(raw,'T_HW'+name+'.png'),png(N,N,bytes));
 return maps={finish,normal,surface,N}
}
// Dedicated paint and liquid swatches for jacketed vessels. Keep metal grain
// in the highlights. Never lay a directional brush or emissive ramp over liquid.
function vesselMaps(){
 const {finish,normal,surface}=make(false);
 const f=finish.slice(),n=normal.slice(),s=surface.slice();
 for(let k=0;k<32;k++){
  if([13,14,15,16,17,18,19,23,24,25,26,27,29,30,31].includes(k))continue;
  const liquid=({21:[31,102,113],22:[123,72,45]})[k];
  for(let i=0;i<S;i++)for(let j=0;j<S;j++){
   const id=4*((k%8)*S+i+((k>>3)*S+j)*N);
   if(liquid){
    const x=i/256-.5,y=j/256-.5,r=Math.hypot(x,y),a=Math.atan2(y,x);
    const h=2*Math.sin(13*r+3*a)+Math.sin(41*r+4*a);
    const rad=1-.25*Math.cos(Math.min(1,r*2)*Math.PI);
    for(let c=0;c<3;c++)f[id+c]=byte(liquid[c]*rad+h);
    // Low-amplitude crossed wavelets break up the reflection. No foam stickers.
    n[id]=byte(128+7*Math.sin(101*r+5*a)+3*Math.sin(y*200+3*a));
    n[id+1]=byte(128+7*Math.cos(63*r-4*a)+3*Math.cos(x*168-3*a));
    s[id]=12;s[id+1]=19;s[id+2]=byte(53+h);
   }else{
    for(let c=0;c<3;c++)f[id+c]=byte(inks[k][c]+.24*(f[id+c]-inks[k][c]));
    for(let c=0;c<2;c++)n[id+c]=byte(128+(n[id+c]-128)*.31);
    s[id+2]=byte(rough[k]*255+(s[id+2]-rough[k]*255)*.62)
   }
  }
 }
 for(const [name,bytes] of Object.entries({Finish:f,Normal:n,Surface:s}))fs.writeFileSync(path.join(raw,'T_HWVessel'+name+'.png'),png(N,N,bytes))
}
module.exports={vesselMaps,raw,make,byte,png,inks,metal,rough};
