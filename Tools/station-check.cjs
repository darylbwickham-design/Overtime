'use strict';
const assert=require('node:assert/strict');
// Run against interpolated shipping tracks, with the dimensions of the
// mating parts in units4.cjs and fields4.cjs. Distances in centimetres.
module.exports=function stationCheck({pose,visible,summary}){
 const N=2400,sides=[-1,1];
 const gap=(a,b)=>Math.abs(a-b);
 // First half-stroke rather than a local light peak, so a valve left open
 // from frame zero or two simultaneous discharge gates cannot pass.
 function sequence(id,labels,test){
  let prior=-1;
  return labels.map(label=>{
   let i=0;
   while(i<=N&&!test(pose(id,label,i/N)))++i;
   assert(i>prior&&i>0&&i<N,id+' out of sequence '+label);
   prior=i;return +(i/N).toFixed(5);
  })
 }
 const seq=Object.fromEntries([
  ['Settler',['Oil draw','Water draw'],p=>p[2]>11],
  ['Preheater',Array.from({length:6},(_,n)=>'Jacket -1/'+n),p=>p[2]>-4],
  ['Fractionator',Array.from({length:7},(_,n)=>'Tray pressure '+n),p=>p[1]<-6],
  ['Reactor',['Feed 1','Feed -1'],p=>p[2]>12]
 ].map(([id,labels,test])=>[id,sequence(id,labels,test)]));
 let float=0,jackets=0,turns=0,prev=0;
 let sealed=0,sealOffset=0,arm=0,tipGap=Infinity,viceGap=Infinity,travel=0;
 let tray=0,press=0,squashes=0,carrier=0,electrodeGap=Infinity;
 let packet=0,packetSamples=0,slide=0,hits=0;
 let bridge=0,trace=0,returnBend=0,tracks=new Set();
 for(let i=0;i<=N;++i){
  const t=i/N,at=(id,name)=>pose(id,name,t);
  float=Math.max(float,gap(at('Settler','Float')[2],106*at('Settler','Water interface')[9]));
  for(let j=0;j<6;++j)
   jackets=Math.max(jackets,gap(at('Preheater','Jacket 1/'+j)[2],at('Preheater','Jacket -1/'+j)[2]));
  const agitator=at('Reactor','Coupling'),angle=2*Math.atan2(agitator[5],agitator[6]);
  turns+=Math.atan2(Math.sin(angle-prev),Math.cos(angle-prev))/(2*Math.PI);prev=angle;
  // The nozzle's lower edge seats on the container neck only after the
  // container has stopped between closed jaws.
  const bottle=at('Filler','Container'),nozzle=at('Filler','Metering head');
  assert(467.5+nozzle[2]>=432,'Nozzle entered the rim');
  if(467.5+nozzle[2]<=432.16){
   ++sealed;
   assert(visible(bottle));
   sealOffset=Math.max(sealOffset,Math.abs(bottle[0]));
   for(const s of sides)assert(gap(at('Filler','Chuck '+s)[1],-s*(s<0?66.875:69.375))<.04);
  }
  const tool=at('OilMill','Face cutter'),quill=at('OilMill','Quill');
  arm=Math.max(arm,gap(tool[0],quill[0]),gap(tool[0],at('OilMill','Saddle')[0]),gap(tool[2],quill[2]));
  // Cutter teeth extend 8.5 cm below their centres at 495. The central
  // milled surface is 25 cm above its datum 406.
  const separation=495-8.5+tool[2]-431;
  tipGap=Math.min(tipGap,separation);
  if(t>=.19&&t<=.642){
   ++travel;
   const strip=at('OilMill','Strip');
   assert(visible(strip)&&Math.abs(strip[0])<.04&&gap(strip[7],1)<.002);
   for(const s of sides){
    const jet=at('OilMill','Cutting oil '+s);
    arm=Math.max(arm,gap(tool[0],jet[0]),gap(tool[2],jet[2]));
    assert(jet[9]>.99,'Coolant off during cutting stroke');
    const gapCm=141-5.5+s*at('OilMill','Vise '+s)[1]-92.5;
    viceGap=Math.min(viceGap,gapCm);
    assert(Math.abs(gapCm)<.05,'Part not seated in vise');
   }
   assert(Math.abs(separation)<.05,'Cutter above or through blank');
  }
  // The reduction in height must match actual motion of the ram once it
  // has contacted the stack. The bottom face of the billet rides the tray.
  const pressPose=k=>at('Transmuter',k),anvil=pressPose('Lift anvil');
  const pack=pressPose('Charge laminae'),support=pressPose('Annealing tray');
  tray=Math.max(tray,gap(pack[0],support[0]),gap(pack[2],support[2]),gap(anvil[2],support[2]));
  const d=1088.5+pressPose('Upper electrode')[2]-509.5-pack[2]-133*pack[9];
  electrodeGap=Math.min(electrodeGap,d);
  if(pack[9]<.995&&pack[9]>.646){
   ++squashes;press=Math.max(press,Math.abs(d));
   assert(gap(support[2],331)<.05&&Math.abs(support[0])<.05);
  }
  const probe=k=>at('Accelerator',k),sleeve=probe('Target sleeve')[1],band=probe('Activation band');
  slide=Math.max(slide,gap(sleeve,probe('Target slide')[1]),gap(sleeve,band[1]));
  if(band[8]>1.12){++hits;assert(gap(sleeve,-518)<.03,'Activation outside beam axis')}
  for(let j=0;j<4;j++){
   const p=probe('Bunch '+j);if(!visible(p))continue;
   ++packetSamples;
   packet=Math.max(packet,gap(Math.hypot(Math.max(0,Math.abs(p[0])-452),p[1]),518),gap(p[2],829));
  }
  const printer=k=>at('Imprinter',k),bridgeX=printer('Scanner bridge')[0],platenX=printer('Vacuum platen')[0];
  bridge=Math.max(bridge,gap(bridgeX,printer('Focusing column')[0]),gap(bridgeX,printer('Collector shoe')[0]));
  returnBend=Math.max(returnBend,gap(-359+bridgeX*.5,printer('Rolling return')[0]));
  for(let j=0;j<6;++j){
   const c=printer('Conductor '+(j+1));
   if(visible(c))carrier=Math.max(carrier,gap(platenX,c[0]));
   if(c[7]>.08&&c[7]<.92){
    const line=printer('Exposure line');
    assert(visible(line)&&Math.abs(platenX)<.02,'Substrate moved during exposure');
    tracks.add(j);trace=Math.max(trace,gap(-168+j*56+54*c[7],line[0]),gap(line[0],bridgeX));
   }
  }
 }
 const metrics={stages:seq,floatErrorCm:float,heaterErrorCm:jackets,reactorTurns:turns,
  sealSamples:sealed,nozzleErrorCm:sealOffset,cutSamples:travel,quillErrorCm:arm,cutterGapCm:tipGap,viseGapCm:viceGap,
  trayErrorCm:tray,formingErrorCm:press,minimumElectrodeGapCm:electrodeGap,formingSamples:squashes,
  orbitErrorCm:packet,targetErrorCm:slide,packetSamples,activationSamples:hits,
  printedColumns:tracks.size,platenErrorCm:carrier,bridgeErrorCm:bridge,returnErrorCm:returnBend,traceErrorCm:trace};
 assert(float<.04&&jackets<.04&&gap(turns,2)<.001,JSON.stringify(metrics));
 assert(sealed>500&&sealOffset<.04&&travel>900&&arm<.04,JSON.stringify(metrics));
 assert(squashes>100&&press<.06&&tray<.04&&electrodeGap>-.06,JSON.stringify(metrics));
 assert(packet<.45&&slide<.04&&packetSamples>3500&&hits>50,JSON.stringify(metrics));
 assert(bridge<.04&&carrier<.04&&returnBend<.04&&trace<.08&&tracks.size===6,JSON.stringify(metrics));
 summary.stations=metrics;
};
