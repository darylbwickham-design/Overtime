'use strict';
const os=require('os');os.setPriority(0,19);
const fs=require('fs'),path=require('path');
process.env.HW_ART6=process.env.OT_PART_OUT||path.resolve(__dirname,'../../../../tmp/OTProfiles');
const d=require('../catalog.cjs'),M=require('./mesh.cjs'),{draw,render}=require('./studio.cjs'),{raw,png,make}=require('./finish.cjs');
const {X,Y,Z,O,PI,T,cos,sin,cyl:C,box:B,place:P,beam,ring:R,rod,turn,sweep,around}=M;
const pair=[-1,1],each=(n,f)=>{for(let i=0;i<n;i++)f(i)},repeat=(n,step,f)=>each(n,i=>f((i-(n-1)/2)*step,i));
const shapes={},views={},shape=(id,f,eye)=>{if(shapes[id])throw Error(id);shapes[id]=f;views[id]=eye};
function screw(y,z,angle){
 P([0,y,z],Z,angle,()=>{
 C([-21,0,0],10,10,4,X,6,0,1);
 C([-15,0,0],9.6,2,3,X,24,0,.55);
 C([4,0,0],4.9,36,2,X,18,0,1);
 const helix=Array.from({length:113},(_,i)=>[-11+i*32/112,5.05*cos(i*T/14),5.05*sin(i*T/14)]);
 sweep(helix,1.25,4,6)
 })
}
shape('OT_IronScrew',()=>{screw(-10,0,-.08);screw(10,0,PI+.08)},[-1.28,-1.55,1.36]);
shape('Rivets',()=>repeat(3,16,(y,i)=>P([i===1?-5:3,y,0],Z,i===1?PI:0,()=>{
 turn(O,X,[[-20,0],[-19,4],[-16,7.8],[-13,8],[-12,4.4],[15,4.4],[16,3.8],[16,0]],4)
})),[-1.6,-1,1.4]);
function roll(r,w,c,tail=23,bore=7){
 C([0,0,r],r,w,c,Y,32,bore,.55);
 for(const s of pair)for(let a=bore+1;a<r;a+=2.6)R([0,s*w/2,r],Y,a,.36,2,32,4);
 B(r*.35+tail/2,0,1,tail+r*.7,w,2,c,.3);
}
shape('Sheet',()=>roll(19,37,3,20,9),[1,-2,.88]);
shape('OT_IronPlate',()=>each(3,i=>B(i*3,0,4*i,42,29,3.7,4,.6,(i-1)*.38)),[.55,-1.55,1.52]);
shape('Strap',()=>{for(let s of pair)B(0,7*s,0,62,4,3,2,.5);repeat(5,14,x=>B(x,0,0,6,10,3,2,.45))},[-.85,-1.6,2.8]);
shape('OT_IronPlateReinforced',()=>{B(0,0,0,41,39,6,2,1);for(let s of pair){B(0,0,4,50,6,2,4,.5,s*.76);for(let t of pair)C([s*16,t*15,6],3,3,11,Z,6)}},[.25,-1,1.6]);
shape('OT_AluminumPlate',()=>{each(6,i=>{let y=i*7-17.5;P([0,y,0],X,(i%2?1:-1)*.72,()=>B(0,0,0,42,9.4,1.4,4,.2))})});
shape('OT_CopperSheet',()=>{B(0,0,0,44,32,3,10,1);for(let y of [-14,14])B(0,y,4,44,3,7,10,.6)});
shape('OT_IronRod',()=>repeat(3,11,(y,i)=>C([i*4,y,0],5,48,3,X,16,0,.8)),[1.6,-1.25,1]);
shape('OT_SteelPipe',()=>{for(const y of [-10,10]){C([0,y,0],10,50,2,X,24,7,1);for(const x of pair)C([22*x,y,0],10.25,4,4,X,24,7)}},[1.9,-1.15,.96]);
shape('OT_Wire',()=>{for(let z=0;z<22;z+=4)R([0,0,z],Z,17,2,10);sweep([[17,0,20],[17,-7,20],[13,-14,20],[8,-20,16],[5,-26,4],[7,-31,1]],1.65,10)},[.95,-1.8,1.7]);
shape('OT_Cable',()=>{repeat(3,6,z=>R([0,0,z],Z,18,3,1));for(let s of pair){C([13*s,-18,s*6],3,26,1,X);C([29*s,-18,s*6],2,7,10,X);B(0,s*18,0,6,7,19,7,1)}},[1,-2,2]);
function ibeam(y,z,c=3){for(let s of pair)B(0,y,z+9*s,58,17,3,c,.3);B(0,y,z,58,3,16,c)}
shape('OT_SteelPlate',()=>ibeam(0,0),[1.8,-1.2,.88]);
shape('OT_Cement',()=>{repeat(2,15,y=>B(0,y,0,38,15,13,19,5));B(0,0,13,38,22,14,5,6);B(0,0,20,11,17,1,10);for(let s of pair)B(s*19,0,13,4,19,2,19,1)});
shape('OT_PolymerResin',()=>repeat(3,13,x=>repeat(3,13,y=>C([x,y,0],6,12,5,Z,12,0,2))));
shape('OT_AluminumScrap',()=>repeat(5,8,(x,i)=>P([x,0,0],X,i*1.2,()=>{B(0,0,0,6,31,2,4);B(0,14,6,6,3,12,3)})));
shape('OT_Rubber',()=>{for(let z of [0,6,12])B(0,0,z,42,30,5,1,2,z*.04);for(let x of pair)B(15*x,0,6,3,31,19,6,.4)});
shape('OT_Plastic',()=>{B(0,0,0,49,32,8,5,3);repeat(4,11,x=>C([x,0,5],5,24,4,Y,16,3))});
shape('OT_SteelPlateReinforced',()=>{ibeam(0,0);B(0,0,0,32,22,26,19,2);for(const x of pair)B(x*12,0,0,3,23,27,4)});

module.exports={shapes,views};

function coil(r,w,c,hub=2){C(O,r*.6,w+4,hub,X,16,r*.32,1);for(const s of pair)C([s*w/2,0,0],r+2,3,hub,X,24,r*.32,1);C(O,r-2,w,c,X,24,r*.5);repeat(Math.floor(w/3),3,x=>R([x,0,0],X,r-2,1.48,c))}
function strut(x,y,h,c=2){B(x,y,h/2,5,5,h,c,.5)}
function slab(w,h,c,trim){B(0,0,0,w,30,h,c,2);if(trim)for(let x of pair)B(x*w*.29,0,0,4,31,h+1,trim,.55)}
function frame(w,l,h,c){for(let s of pair){for(let t of pair){strut(s*w/2,t*l/2,h,c);B(0,s*l/2,(t+1)*h/2,w,4,4,c);B(s*w/2,0,(t+1)*h/2,4,l,4,c)}}}
function rib(r,w,c){C(O,r,w,c,X,24,0,2);repeat(6,w/7,x=>C([x,0,0],r+2,1.8,c,X,20,r-1));C([w*.5+4,0,0],5,11,4,X)}
function gauge(x,y,z,r,c=5){C([x,y,z],r,7,2,Y,24,0,1);C([x,y-4,z],r*.8,2,c,Y);rod([x,y-6,z],[x+r*.48,y-6,z+r*.48],1.3,15);C([x,y-6,z],2,2,1,Y)}
function dial(){gauge(0,0,0,19);C([0,0,-22],5,10,11,Z,6)}
function arch(x,y,z,w,h,r,c){sweep([[x-w,y,z],[x-w,y,z+h-r*2],[x-w+r*2,y,z+h],[x+w-r*2,y,z+h],[x+w,y,z+h-r*2],[x+w,y,z]],r,c)}
function truss(y,c){for(let s of pair)B(0,y,8*s,58,5,4,c);each(4,i=>beam([i*14-28,y,i%2?8:-8],[i*14-14,y,i%2?-8:8],3,3,c))}
function helix(r,h,c,n,w){sweep(Array.from({length:16*n+1},(_,i)=>[r*cos(i*T/16),r*sin(i*T/16),i*h/(n*16)]),w,c)}
shape('rebar',()=>repeat(2,14,y=>{C([0,y,0],5,60,2,X);repeat(10,5.6,x=>C([x,y,0],6,2,3,[1,.32,0],12))}),[1,-1.9,1.7]);
shape('rail',()=>{B(0,0,0,62,22,4,2);B(0,0,9,62,5,17,2);B(0,0,19,62,12,7,4,2)},[2,-1,.81]);
shape('axle',()=>{C(O,6,60,3,X);for(let s of pair){C([18*s,0,0],12,6,2,X);C([26*s,0,0],8,5,4,X)}});
shape('wheel_blank',()=>{C(O,22,11,2,Z,28,5,2);C([0,0,7],11,7,3,Z,20,5)});
shape('railway_wheel',()=>{C(O,25,4,2,Y,32,6);C([0,-5,0],22,9,3,Y,32,19,1);C(O,9,21,2,Y,24,5);around(8,t=>P(O,Y,t,()=>B(0,-4,14,3,5,11,3)))},[1,-2,.73]);
shape('steel_plate',()=>{B(0,0,0,52,32,10,2,1);for(let s of pair)for(let t of pair)C([s*20,t*11,5],3,.5,0)},[1,-2,2]);
shape('pig_iron',()=>repeat(3,12,(y,i)=>{B(0,y,0,43+i*4,11,12,2,3);repeat(3,10,x=>B(x,y,5,3,10,4,1,1))}));
shape('blister_copper',()=>{B(0,0,0,49,24,14,10,4);repeat(4,10,x=>repeat(2,10,y=>C([x,y,7],4,2+cos(x+y),11,Z,9,0,1)))});
shape('enamelled_wire',()=>coil(17,30,10,15));
shape('steel_wire',()=>{helix(20,18,3,6,1.45);for(let s of pair)B(s*20,0,9,5,5,24,1)},[1,-2,2.2]);
shape('bearing_shell',()=>{for(let j=0;j<12;j++)P(O,X,j*PI/12,()=>B(0,0,16,31,4.35,4,11,.3));for(let s of pair)B(0,19*s,0,31,8,4,3)},[1.4,-1,1.6]);
shape('bronze_swarf',()=>repeat(3,15,(y,i)=>P([0,y,0],Y,1.36+i*.15,()=>helix(6,26,11,i+3,1.8))));
shape('worn_bearing',()=>{for(let r of [13,24])C(O,r,12,17,Z,24,r-5,1);each(6,i=>C([16*cos(i*.49),16*sin(i*.49),2],3.1,6,3));C([20,-20,-3],3.4,6,2)},[.3,-1,1.4]);
shape('precast_section',()=>{B(0,0,0,43,26,7,19);for(let x of pair){B(x*18,0,13,7,26,25,4);arch(17*x,0,24,3.5,7,1.3,2)}});
shape('pressure_shell',()=>turn(O,X,[[-26,0],[-25,7],[-20,14],[-15,16],[15,16],[20,14],[25,7],[26,0]],3));
shape('ceramic_pipe',()=>{C(O,12,38,18,X,24,8,1);C([18,0,0],16,10,17,X,24,8,1)},[1.7,-1,.9]);
shape('porcelain_body',()=>turn(O,Z,[[-18,0],[-18,9],[-10,10],[1,16],[13,15],[16,18],[18,18],[18,14],[2,12],[-12,0]],5));
shape('ceramic',()=>repeat(2,14,y=>{B(0,y,0,32,13,16,18,2);repeat(3,9,x=>C([x,y,8],3,.7,17))}));
shape('glass',()=>repeat(2,8,(y,i)=>P([0,y,0],Y,.07*i,()=>{B(0,0,0,42,4,34,31,1);for(let x of [-8,-2])beam([x-6,-2,0],[x+4,-2,14],2,1,5)})));
shape('glass_tube',()=>repeat(3,13,(y,i)=>C([i*4,y,0],6,45,31,X,18,4.5)),[1.7,-1,1]);
shape('glass_fibre',()=>coil(12,36,31,4));
shape('hot_glass',()=>{roll(12,32,14,32,6);B(24,0,2,35,28,1,7)});
shape('charcoal',()=>repeat(3,13,(y,i)=>{P([0,y,0],Z,(i-1)*.18,()=>{C(O,7,40+i*4,16,X,7);C([20.4+i*2,0,0],4,1,1,X,6)})}));
shape('iron_scrap',()=>{for(let i=0;i<5;i++)P([0,0,i*4],Z,i*1.95,()=>{B(0,0,0,43,10,3,i%2?17:3);B(20,0,5,3,10,11,2)})});
shape('wood',()=>repeat(3,11,(y,i)=>{B(0,y,0,57,10,12,19,1);B(0,y,6,49,2,1,18);B(0,y,11,52,10,10,18,.8)}));
shape('treated_timber',()=>{repeat(2,15,y=>B(0,y,0,56,14,18,17,2));for(let s of pair)B(s*15,0,0,4,31,20,8)});
shape('bark',()=>repeat(4,8,(y,i)=>B(i*3,y,i*2,38-i*2,8,8,17,2,i*.13)));
shape('rope',()=>{helix(17,18,19,3,3);sweep([[17,0,18],[18,12,16],[24,18,7],[32,15,2]],3,19)});
shape('fibre',()=>{each(13,i=>rod([-21,0,-9],[18,cos(i*2)*17,sin(i*2)*13],2,23));C([-11,0,-6],8,5,19,X)});
shape('long_fibre',()=>repeat(9,3,y=>sweep([[-28,y,1],[-11,y*.6,6],[10,y*.6,4],[28,y,8+sin(y)*3]],1.55,11)));
shape('short_fibre',()=>repeat(8,4,x=>rod([x,-11,0],[x,10+sin(x)*4,9],2,27)));
shape('filter_cloth',()=>roll(14,40,5,8,5));
shape('spent_filter_cloth',()=>{roll(12,30,17,25);B(19,0,2,15,13,1,16,0,.3)});
shape('contaminated_cloth',()=>{repeat(3,11,y=>B(0,y,0,30,11,14,17,4));B(3,4,7,14,13,2,23,1,.56)});
shape('waterproof_sheet',()=>roll(13,30,8,30));
shape('gypsum_board',()=>{slab(52,9,5);B(0,0,5,52,30,1,19)});
shape('insulation_paper',()=>roll(18,26,19,12));
shape('coated_paper',()=>{roll(12,25,5,27);B(23,0,2,27,22,.6,20)});
shape('pulp',()=>{repeat(3,7,z=>B(0,0,z,34,32,8,27,3));B(0,0,0,6,33,24,19)});


function heap(palette,r,n,h,seed,flat=1){
 let state=seed;const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
 each(n,i=>{let t=i*2.4+rand()*.35,u=Math.sqrt(i/n),a=r*(.6+rand()*.55);
 P([cos(t)*u*16,sin(t)*u*14,h*(1-u)*.7],Z,t,()=>P(O,Y,rand()*.8,()=>{
 const count=6+i%3,pts=[],c=palette[i%palette.length],z=a*flat;
 each(count,j=>{const q=T*(j+rand()*.28)/count,b=a*(.64+.48*rand());pts.push([b*cos(q),b*sin(q),z*(rand()-.5)*.6])});
 const top=[a*(rand()-.5),a*(rand()-.5),z*(.5+rand()*.61)],bottom=[0,0,-z*.68];
 each(count,j=>{let u=pts[j],v=pts[(j+1)%count];M.face([u,v,top],j===2&&seed===9?11:c);M.face([v,u,bottom],c)})
}))})
}
function bag(c,stripe,h){if(process.env.OT_FINISH5)return require('./finish5.cjs').sack(c,stripe,h);B(0,0,h/2,31,22,h,c,7);B(0,0,h,27,6,6,c,2);B(0,0,h+4,32,4,2,stripe);B(0,-11,h*.45,27,1.2,h*.28,stripe,.5)}
function bucket(c,grain,h){turn(O,Z,[[-h,0],[-h,13],[0,18],[1,19],[3,19],[3,16],[-6,14],[-6,0]],c);P(O,Z,0,()=>M.scaled(.68,()=>heap(grain,6,20,10,h)))}
function brick(c,t){B(0,0,0,40,25,11,c,2);B(0,0,6,30,16,2,t,1)}
const bulk={
 furnace_slag:[[1,2,17],9,14,22],aggregate:[[3,4,19],7,22,14],granulated_slag:[[16,8,2],4,47,10],
 sulfur:[[11,7],7,19,18],coal:[[1,16],10,10,16],compost:[[17,18,23],6,25,24],green_waste:[[23,8,19],8,17,15,.38],
 wood_chip:[[19,18,11],5,27,18,.4],cloth_scrap:[[5,20,8],10,10,15,.32],spent_refractory:[[17,1,18],10,9,12,.74],
 cullet:[[31,28,4],7,15,15,.35],backfill:[[18,19,2],9,16,8],mineral_scale:[[5,3,27],6,20,24,.6],rubber_scrap:[[1,2],9,10,8,.4],
 Crush:[[2,17,3],8,20,16],Richiron:[[3,4],10,9,26],Tinfines:[[4,31,5],4,40,20],Clinker:[[17,10,18],9,11,12],
 Siderite:[[17,19,2],13,6,26],Chalcopyrite:[[10,11,8],11,7,21],Marl:[[5,19,27],12,6,16,.6],Shale:[[2,3],12,10,22,.32],
 Laterite:[[18,15,10],12,8,16],Brimstone:[[7,17],12,5,22],Breccia:[[16,19,3],10,10,17],Veinstone:[[1,22,23],13,6,17],
 OT_OreBauxite:[[15,17,19],8,14,19],OT_OreCopper:[[10,18,28],8,12,16],OT_PetroleumCoke:[[1,2],5,31,14],OT_Sulfur:[[7,11,5],9,9,20],
 OT_CompactedCoal:[[16,1],7,13,8],OT_SAM:[[22,2,21],10,8,26],OT_AluminumCasing:[[3,4],7,8,8,.4]};
for(const [i,[k,[p,r,n,h,a]]] of Object.entries(bulk).entries())if(k!=='OT_AluminumCasing')shape(k,()=>heap(p,r,n,h,i+5,a));
for(const [k,c,t,h] of [['foundry_sand',19,1,29],['hydrated_lime',5,8,35],['raw_meal',19,15,23],['cement',3,5,39],['potash',27,23,29],['seed_meal',11,17,28],['soda_ash',5,21,23],['roadbed_fill',17,6,31],['OT_Silica',31,5,33]])shape(k,()=>bag(c,t,h));
for(const [k,c,p,h] of [['spent_foundry_sand',17,[16,2],11],['ash',3,[4,3],17],['grog',18,[17,18],14],['precious_concentrate',2,[11,7],9],['coke_fines',2,[1,16],20],['metal_sludge',4,[17,3],12],['lime_mud',8,[5,19],16],['wet_desiccant',20,[28,31],20],['etch_sludge',10,[8,28],10],['inert_residue',5,[3,16],8],['OT_CopperDust',1,[10,11],14]])shape(k,()=>bucket(c,p,h));
shape('prepared_clay',()=>repeat(3,12,y=>B(0,y,0,38,12,13,18,5)));
shape('hot_clinker',()=>heap([14,17,7],10,12,20,4));
shape('hazardous_residue',()=>{C(O,14,26,7);repeat(2,16,z=>C([0,0,z],15,5,1));C([0,0,15],16,4,2)});
shape('stabilised_etch_residue',()=>brick(8,2));
shape('dust_suppressant',()=>{C(O,13,22,8);C([0,0,14],6,9,4);B(6,0,20,24,6,5,7)});
shape('salt',()=>repeat(3,12,(y,i)=>B(0,y,i*4,22-i*4,13,15,5,1,.45*i)));
shape('calcium_chloride',()=>{C(O,15,23,5);C([0,0,13],16,5,20);B(0,-15,0,16,2,8,20)});
for(let [k,c,h] of [['tree_seed',17,16],['oil_seed',1,8],['fibre_seed',23,12]])shape(k,()=>around(5,t=>P([10*cos(t),10*sin(t),0],Z,t,()=>turn(O,X,[[-h,0],[-4,5],[2,6],[h,0]],c,10))));
for(let [k,c] of [['seed_packet',23],['fibre_seed_packet',11]])shape(k,()=>{B(0,0,0,30,9,34,19,2);B(0,0,13,31,10,8,c);B(0,-5,-4,21,2,18,27);P([0,-7,-4],Y,.65,()=>C(O,6,10,c))},[.44,-2,.66]);
shape('OT_AluminumCasing',()=>{B(0,0,0,39,24,3,4);for(let s of pair){B(18*s,0,11,3,24,21,4);B(0,11*s,11,34,2,21,4)}});
function crystal(c,n){around(n,t=>P([10*cos(t),10*sin(t),0],Z,t,()=>P(O,Y,.45,()=>turn(O,Z,[[0,0],[0,6],[19+6*cos(t),6],[29+6*cos(t),0]],c,5))))}
shape('Quartzite',()=>crystal(4,5));shape('Auriferite',()=>{heap([2,17],11,7,14,3);crystal(11,3)});
shape('OT_RawQuartz',()=>crystal(31,4));shape('OT_OreGold',()=>{heap([17,3],10,7,11,2);P([0,0,9],Z,1,()=>M.scaled(.8,()=>heap([7,11],7,9,13,9)))});


shape('survey_compass',()=>{C(O,20,6,11,Z,28);C([0,0,4],17,3,1);around(8,t=>P(O,Z,t,()=>B(0,14,6,1.5,4,1,5)));for(let s of pair)P([s*4,s*5,7],Z,.89,()=>turn(O,X,[[-6,0],[-6,3],[9,0]],s===1?15:5,4));R([0,23,0],Z,5,1.2,11)},[0,-1,2]);
shape('thermostat',()=>{dial();C([0,0,20],6,6,15)},[.65,-2,.7]);
shape('insulated_coil',()=>{coil(18,24,8,11);for(let s of pair)C([s*9,0,19],3,13,11,Z,6)});
shape('process_instrument',()=>{gauge(0,0,12,13);B(0,0,-6,17,21,16,8,3);C([0,0,-19],6,11,4);C([13,0,-6],5,11,11,X,6)});
shape('circuit_breaker',()=>{repeat(3,12,x=>{B(x,0,0,11,21,34,5,1);B(x,-11,2,9,5,16,2);C([x,0,18],4,4,11,Z,6)});B(0,-15,6,33,6,5,15,1)});
shape('relay_panel',()=>{B(0,0,0,43,31,4,8,1);repeat(3,13,x=>{B(x,4,9,11,17,14,2,2);B(x,4,16,8,12,1,20);C([x,-9,4],4,5,11,Z,6)})});
shape('switch_panel',()=>{B(0,0,0,46,10,31,2,2);repeat(4,10,x=>{C([x,-6,6],3,4,x>0?23:14,Y);rod([x,-5,-6],[x,-15,x>0?-11:0],2,4)})},[.7,-2,.8]);
shape('alternator',()=>{rib(15,25,3);C([19,0,0],10,6,1,X);C([23,0,0],5,3,4,X);around(9,t=>P(O,X,t,()=>B(13,0,10,3,3,8,10)))},[1.65,-1,.78]);
shape('freight_interlock',()=>{B(0,0,0,33,19,24,7,3);arch(0,0,11,11,22,3,3);C([0,-10,2],5,2,1,Y);B(0,-11,-3,4,2,8,1)});
shape('clad_panel',()=>{slab(42,5,10);B(0,0,3,40,28,1,8);repeat(4,8,x=>B(x,0,4,3,25,1,10))});
shape('resistor',()=>{C(O,8,33,19,X,20,0,3);C(O,1.7,61,3,X);[17,1,15,11].forEach((c,i)=>C([i*6-10,0,0],8.2,3,c,X))});
shape('paper_capacitor',()=>{C(O,12,31,11,X,24,0,1);for(let s of pair){C([s*16,0,0],11,3,17,X);C([s*22,0,0],2,12,3,X)}C(O,12.15,6,19,X)});
shape('desiccant_cartridge',()=>{C(O,11,34,31);repeat(2,34,z=>C([0,0,z],13,6,8));repeat(4,7,z=>R([0,0,z],Z,11,1,5))});
shape('air_filter',()=>{around(22,t=>P(O,Z,t,()=>B(13,0,0,6,2,29,27)));repeat(2,29,z=>C([0,0,z],17,4,6,Z,24,9))},[1,-2,1.6]);
shape('tension_member',()=>{B(0,0,0,44,5,6,2);for(let s of pair)C([s*23,0,0],8,8,4,Z,20,4)},[.48,-1,1.35]);
shape('handling_frame',()=>{frame(40,26,19,6);for(let s of pair)beam([-19,s*13,0],[19,s*13,19],3,3,2)});
shape('cargo_frame',()=>{frame(42,32,34,3);repeat(3,11,y=>B(0,y,1,40,9,3,17))});
shape('hoist_assembly',()=>{C(O,15,14,6,Y,24,6);arch(0,0,7,9,17,2.6,2);sweep([[0,0,-14],[0,0,-22],[-4,0,-28],[-1,0,-33],[6,0,-33],[11,0,-26]],3,3)});
shape('load_handling_module',()=>{B(-14,0,0,9,32,30,6,2);for(let s of pair){B(7,s*12,-13,47,6,5,2);C([-14,s*17,4],6,4,3,Y)}});
shape('thermal_skid',()=>{B(0,0,-13,54,33,5,2);repeat(6,5,x=>B(x-8,0,1,3,25,25,3));C([15,0,2],8,25,8);arch(7,0,9,8,13,2,10)});
shape('automated_load_module',()=>{repeat(5,10,x=>C([x,0,0],4,30,3,Y));for(let s of pair)B(0,16*s,0,48,3,8,8);B(-17,0,12,11,33,15,2,2);gauge(-17,-16,13,6)});
shape('hose',()=>{helix(16,16,1,2,4);C([16,7,16],5,17,11,Y,6,3);C([16,-7,0],5,17,11,Y,6,3)},[1,-1,1.4]);
function drum(c){C(O,15,35,c,Z,28,0,2);repeat(4,11,z=>R([0,0,z],Z,15,1,2));C([6,0,18],4,2,3,Z,10,2)}
shape('empty_drum',()=>drum(3));shape('acid_drum',()=>{drum(7);P([0,-15,0],Y,PI/4,()=>B(0,0,0,12,2,12,1));C([0,-17,0],3,2,5,Y)});
shape('ropeway_carrier',()=>{slab(36,15,6,2);for(let s of pair)beam([0,s*13,5],[0,0,28],3,4,3);C([0,0,28],7,12,2,Y,16,3)});
function wheel(r,hub){C(O,r,r*.56,1,Y,28,r*.57,1.8);around(18,t=>P(O,Y,t,()=>B(0,0,r,4,r*.6,1.5,16)));if(hub){C(O,r*.6,r*.46,3,Y,24,r*.21);around(6,t=>P(O,Y,t,()=>C([0,-.25*r,r*.4],r*.085,3,1,Y)))}}
shape('tire',()=>wheel(21,false),[.93,-2,.7]);shape('road_wheel',()=>wheel(23,true),[.6,-2,1]);
shape('belt_section',()=>{B(0,0,0,48,25,5,1);repeat(6,8,x=>B(x,0,3,2,24,3,2));for(let s of pair)B(0,12*s,3,50,2,4,6)});
shape('industrial_belt_section',()=>{roll(19,23,1,19,6);for(let s of pair)C([0,s*12,19],11,2,6,Y,16,5)});
shape('pipe_section',()=>{C(O,10,42,6,X,24,7);for(let s of pair){C([s*21,0,0],16,5,2,X,24,7);around(8,t=>C([s*24,12*cos(t),12*sin(t)],2,2,4,X,6))}},[1.5,-1,.88]);
shape('rail_panel',()=>{repeat(5,13,x=>B(x,0,0,7,44,6,17));for(let s of pair)B(0,s*13,6,60,5,7,3)},[.96,-1.6,1.9]);
shape('diesel_engine',()=>{slab(40,19,2);for(let s of pair)P([0,s*10,9],X,-s*.5,()=>{repeat(4,10,x=>C([x,0,6],5,15,3));B(0,0,14,40,12,5,15,1)});C([22,0,2],11,7,3,X,24,5)});
shape('small_engine',()=>{rib(10,20,2);B(0,0,13,23,19,10,6,2);C([13,0,0],8,4,3,X,16,3)});
shape('gearbox',()=>{C(O,14,22,20,Y);C([16,0,5],10,22,20,Y);for(let s of [0,1]){C([s*16,-12,s*5],9-s*3,4,3,Y);C([s*16,-17,s*5],4,8,2,Y)}});
function chassis(length,xs){B(0,0,0,length,26,5,2,1);for(let x of xs)for(let s of pair){C([x,s*13,-4],7,5,1,Y);C([x,s*16,-4],3,2,3,Y)}}
function cab(x,c){B(x,0,11,19,25,20,c,2);B(x,0,15,20,26,9,25,1);B(x,0,21,22,28,3,c,1);B(x+10,0,6,3,16,6,2)}
shape('freight_truck',()=>{chassis(68,[-25,-10,24]);cab(23,6);B(-10,0,12,42,27,20,4,1);repeat(5,8,x=>B(x-10,0,13,2,29,19,3))});
shape('haul_tractor',()=>{chassis(45,[-15,15]);cab(12,7);C([-13,0,5],8,4,3)});
shape('cargo_deck',()=>{repeat(6,7,y=>B(0,y,0,56,6,5,19));for(let s of pair)B(17*s,0,-4,6,42,5,2)});
shape('cargo_trailer',()=>{chassis(59,[-21,-7]);for(let s of pair)B(0,s*12,8,59,3,12,8);B(34,0,-1,14,6,4,3)});
shape('steam_locomotive',()=>{chassis(68,[-25,-10,5,20]);cab(-23,8);C([9,0,13],11,46,1,X);C([23,0,26],5,14,2);C([23,0,34],7,4,11);C([33,0,13],8,3,3,X);B(-4,-17,-5,45,2,3,15)});
shape('hopper_wagon',()=>{chassis(60,[-21,21]);for(let s of pair){P([0,s*13,12],X,-s*.34,()=>B(0,0,0,59,4,22,17));B(28*s,0,12,4,28,20,17)}});
shape('tank_wagon',()=>{chassis(64,[-22,22]);C([0,0,15],13,59,4,X,24,0,5);C([0,0,29],6,5,2);for(let s of pair)R([s*17,0,15],X,13,1,6)});
shape('structural_kit',()=>{truss(9,6);truss(-9,6);for(let s of pair)B(23*s,0,-9,5,24,4,2)});
shape('precast_kit',()=>{repeat(3,12,y=>B(0,y,0,42,11,19,3,1));for(let s of pair)B(15*s,0,0,4,37,22,7)});
shape('utility_kit',()=>{slab(44,6,2);repeat(3,10,y=>C([0,y,8],5,42,8,X,16,3));R([0,0,16],Z,11,3,10)});
shape('site_hoist',()=>{frame(23,23,40,6);B(0,0,4,29,29,6,2);C([0,0,39],7,20,1,X);B(0,0,23,4,4,25,3)});
shape('survey_tool',()=>{for(let t of [0,2.1,4.2])rod([16*cos(t),16*sin(t),0],[0,0,31],2,6);C([0,0,31],9,5,2);C([0,0,39],7,28,7,X);C([15,0,39],6,4,25,X)},[1.6,-1,.62]);
shape('protective_clothing',()=>{B(0,0,0,25,13,35,6,3);for(let s of pair)P([s*16,0,4],Y,-s*.36,()=>B(0,0,0,9,12,26,6,3));B(0,0,-8,26,14,4,5);B(0,-7,0,2,1,33,2);C([0,0,18],8,6,1,Z,16,6)},[.6,-2,.65]);


// Raised enamel stamps use the same geometry on the belt and in the rendered icon.
const font={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57555',N:'57775',O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55575',X:'55255',Y:'55222',Z:'71247',2:'61247',3:'61616'};
function stamp(code,x,y,z,a=3){
 if(process.env.OT_FINISH5)return require('./finish5.cjs').label(code,x,y,z,a);
 const w=a*(4*code.length+.25);B(x,y,z,w,2.4,a*6.25,1,.28);
 [...code].forEach((letter,j)=>[...font[letter]].forEach((row,i)=>{for(let b=0;b<3;b++)if(Number(row)&4>>b)B(x+(4*j+b-2*code.length+1)*a,y-1.55,z+(2-i)*a,a*1.01,.8,a*1.01,5)}))
}
const fluids={
 gas:'coal_gas CG 17|compressed_air AIR 20|oxygen O2 21|raw_coal_gas RG 2|refinery_gas FG 6|hydrogen H2 15|ethylene ET 9|propylene PP 22|butadiene BD 11|chlorine CL 23|nitrogen N2 8|dry_instrument_air DA 4|carbon_dioxide CO2 3|exhaust_steam EX 5',
 water:'waste_water WW 17|process_water PW 21|demin_water DI 31|oily_water OW 1|spent_rinse SR 28|warm_cooling_water HW 14|cooling_blowdown BD 20|water_sludge WS 19|mineral_sludge MS 3',
 oil:'lubricating_oil LO 11|vegetable_oil VO 23|heavy_oil HO 1|liquid_fuel FL 6|turpentine TU 5|desalted_crude DC 17|naphtha NA 7|middle_oil MO 18|diesel D 8|dirty_lubricating_oil DL 2|OT_HeavyOilResidue HR 22|OT_LiquidFuel F 14',
 lab:'phenol PH 5|concentrated_brine BR 20|mother_liquor ML 22|white_liquor WL 5|black_liquor BL 1|green_liquor GL 23|treatment_reagent TR 7|epoxy EP 11|etchant_waste EW 10|OT_SulfuricAcid SA 7|OT_NitricAcid NA 14|OT_AluminaSolution AL 9|OT_DissolvedSilica SI 31|OT_QuantumEnergy QE 13|OT_DarkEnergy DE 22'
};
for(const [type,str] of Object.entries(fluids))for(let a of str.split('|')){
 const [id,code,color]=a.split(' '),c=+color;
 shape(id,()=>{
 if(type==='gas'){
   turn(O,Z,[[-21,0],[-21,11],[-19,14],[13,14],[18,11],[21,5],[21,0]],c);
   C([0,0,23],4,7,11);C([0,0,27],8,3,15);R([0,0,13],Z,14,1.3,5);R([0,0,-18],Z,14,1.6,2);
   if(process.env.OT_FINISH5){C([0,0,28],7,2,2,Z,20,4);C([4,0,23],2.3,10,11,X,8);R([0,0,-13],Z,14,.65,3)}
   stamp(code,0,-14,-1,code.length===3?2.55:3.3)
 }else if(type==='water'){
   if(process.env.OT_FINISH5){
    C(O,17,32,c,Z,32,0,3);R([0,0,-14],Z,16.75,1.25,2);R([0,0,12],Z,17,1.1,4);
    C([0,0,16],15,3,3);C([8,0,19],5,4,2,Z,12);arch(-5,0,17,7,6,1.5,4);
    for(let q of pair)B(q*13,-10,0,2,3,23,3,.45);
   }else turn(O,Z,[[-20,0],[-18,10],[-13,16],[-4,18],[6,14],[24,.5],[24,0]],c,24);
   stamp(code,0,-18.7,-5,3.12)
 }else if(type==='oil'){
   B(0,0,0,35,22,35,c,4);C([-10,0,19],5,5,3,Z,8);arch(6,0,16,9,10,2.5,2);
   for(let z of [-13,13])B(0,-11,z,27,2,2,2);if(process.env.OT_FINISH5){for(const s of pair)for(let z of [-8,0,8])B(17.4*s,0,z,1.2,15,2,c,.45);C([-10,0,22],4.5,2,2,Z,16)}
   stamp(code,0,-11,0,3.35)
 }else{
   turn(O,Z,[[-18,0],[-18,18],[-15,20],[11,7],[23,7],[23,0]],c);
   C([0,0,22],9,5,3);C([0,0,26],7,4,19);
   B(0,-17,-6,26,9,20,2,1.2);stamp(code,0,-22,-6,3.05)
 }
 },[.5,-2,.68])
}
shape('molten_glass',()=>{bucket(2,[14,7],18);C([0,0,4],16,3,7);arch(0,0,0,20,23,2,3)});
for(let [key,code] of Object.entries({foundry_sand:'FS',hydrated_lime:'HL',raw_meal:'RM',cement:'C',potash:'K',seed_meal:'SM',soda_ash:'SA',roadbed_fill:'RF',OT_Silica:'SI'})){
 const base=shapes[key];shapes[key]=()=>{base();stamp(code,0,-12,13,2.95)};views[key]=[.75,-2,.76]
}
for(let [key,code] of Object.entries({spent_foundry_sand:'SF',ash:'A',grog:'G',precious_concentrate:'AU',coke_fines:'CF',metal_sludge:'MS',lime_mud:'LM',wet_desiccant:'WD',etch_sludge:'ES',inert_residue:'IR',OT_CopperDust:'CU'})){
 const base=shapes[key];shapes[key]=()=>{base();stamp(code,0,-18.1,-4,2.1)};views[key]=[.56,-2,1]
}


function panel(c,n){B(0,0,0,40,32,3,c,1);repeat(n,28/n,x=>{B(x,3,4,21/n,15,6,1,.6);repeat(4,3,y=>B(x,y+3,2,30/n,1,1,4))});repeat(9,4,x=>B(x,-14,2,2,5,1,11))}
function turbine(c){C(O,6,19,3,Y);around(9,t=>P(O,Y,t,()=>P([0,0,13],Z,.48,()=>B(0,0,0,3,14,14,c,.5))));C(O,22,10,2,Y,24,20)}
function computer(c,n){B(0,0,0,32,22,36,2,2);repeat(n,30/n,z=>{B(0,-12,z,29,3,23/n,c);B(-5,-14,z,13,1,2,1);C([10,-14,z],1.5,2,13,Y)});repeat(4,6,x=>B(x,0,18,3,14,1,1))}
function bottle(c,code){C(O,14,29,c,Z,16,0,3);C([0,0,16],8,6,3);C([0,0,20],10,4,1,Z,8);stamp(code,0,-14,0,3.25)}
for(let [k,c,t] of [['PackagedNitrogenGas',8,'N2'],['PackagedAlumina',31,'AL'],['PackagedNitricAcid',6,'NA'],['PackagedSulfuricAcid',7,'SA'],['PackagedOilResidue',22,'HR']])shape('OT_'+k,()=>bottle(c,t),[.7,-2,.87]);
shape('OT_OreUranium',()=>{heap([1,3],9,10,12,3);crystal(23,4)});
shape('OT_Rotor',()=>{C(O,5,56,3,X);for(let s of pair)C([s*13,0,0],14,4,4,X);around(10,t=>C([0,11*cos(t),11*sin(t)],2,27,10,X))});
shape('OT_SteelIngot',()=>repeat(2,17,y=>B(0,y,0,50,16,17,2,2)));
shape('OT_ModularFrame',()=>frame(32,32,31,3));
shape('OT_CircuitBoard',()=>panel(8,3));
shape('OT_Motor',()=>{rib(14,32,8);B(0,0,-15,34,27,5,2);B(0,0,16,14,12,9,3,1)});
shape('OT_HighSpeedWire',()=>{coil(17,21,11,1);for(let s of pair)C([s*14,0,0],7,7,11,X,16,5)});
shape('OT_HighSpeedConnector',()=>{B(0,0,0,38,21,15,2,2);B(0,-10,0,34,8,10,4,1);repeat(8,4,x=>C([x,-17,0],1.4,10,11,Y))});
shape('OT_Stator',()=>{C(O,20,21,2,Y,24,16);around(8,t=>P(O,Y,t,()=>B(0,0,13,8,26,8,10,2)))},[1,-2,.8]);
shape('OT_GoldIngot',()=>{for(let y of pair)B(0,y*7,0,43,14,11,11,2);B(0,0,11,43,14,11,7,2)});
shape('OT_ModularFrameHeavy',()=>{frame(40,32,26,2);for(let s of pair)for(let t of pair)beam([-19,s*15,13+t*12],[19,s*15,13-t*12],4,4,3)});
shape('OT_CircuitBoardHighSpeed',()=>{panel(22,2);repeat(6,4,x=>B(x,4,8,2,16,4,11))});
shape('OT_QuartzCrystal',()=>crystal(5,3));
shape('OT_CrystalOscillator',()=>{C(O,17,6,11);P([0,0,3],Z,0,()=>M.scaled(.76,()=>crystal(21,3)));R([0,0,14],Z,16,2,4)});
shape('OT_ElectromagneticControlRod',()=>{C(O,7,54,2,X);repeat(6,6,x=>C([x,0,0],10,4,9,X));for(let s of pair)C([s*22,0,0],9,5,11,X)});
shape('OT_AluminumPlateReinforced',()=>{slab(48,8,5,8);repeat(4,8,x=>B(x,0,5,2,27,3,3))});
shape('OT_ModularFrameFused',()=>{frame(30,30,37,8);C([0,0,17],12,36,4);repeat(3,9,z=>R([0,0,z+18],Z,12,1.5,6))});
shape('OT_ModularFrameLightweight',()=>{truss(0,5);B(0,0,-10,58,19,4,4)});
shape('OT_PressureConversionCube',()=>{frame(34,34,34,22);gauge(0,-10,17,15);C([0,0,26],13,14,3)});
shape('OT_GasTank',()=>{C(O,10,43,3,Z,20,0,7);C([0,0,23],4,6,11);arch(0,0,17,8,12,2,2)});
shape('OT_MotorLightweight',()=>{rib(10,32,4);C([-17,0,0],13,5,21,X);C([21,0,0],4,17,2,X)});
shape('OT_ComputerSuper',()=>{computer(20,4);for(let s of pair)C([17*s,0,0],4,31,9)});
shape('OT_CoolingSystem',()=>{B(0,0,0,41,17,36,2,2);P([0,-10,0],Z,0,()=>M.scaled(.72,()=>turbine(9)));arch(0,0,17,14,8,2,10)});
shape('OT_Diamond',()=>turn(O,Z,[[-17,0],[4,22],[6,22],[15,13],[15,0]],31,8));
shape('OT_TimeCrystal',()=>turn(O,Z,[[-24,0],[-10,12],[11,12],[24,0]],22,6));
shape('OT_SAMIngot',()=>{B(0,0,0,45,19,15,22,3);repeat(3,9,x=>B(x,0,8,4,15,1,1))});
shape('OT_SAMFluctuator',()=>{for(let s of pair)C([0,0,15*s],16,5,2);crystal(22,4);R(O,Z,19,2,13)});
shape('OT_FicsiteIngot',()=>{B(0,0,0,43,21,13,6,2);C([0,0,7],8,2,11,Z,8,5)});
shape('OT_FicsiteMesh',()=>{repeat(6,7,x=>B(x,0,0,2,38,2,11));repeat(6,7,y=>B(0,y,2,38,2,2,6))},[.7,-1,1.9]);
shape('OT_AluminumIngot',()=>{B(0,0,0,44,22,15,4,3);B(0,0,8,33,12,2,5,1)});
shape('OT_DarkMatter',()=>{R(O,Y,18,4,22);R(O,X,18,4,2);C(O,9,16,1,Z,8,0,6)});
shape('OT_QuantumOscillator',()=>{R(O,Y,20,3,9);R(O,Y,13,2,11);C(O,7,13,13,Y);B(0,0,-21,28,15,6,2)});
shape('OT_TemporalProcessor',()=>{panel(2,1);C([0,0,10],11,7,22,Z,8);R([0,0,14],Z,8,1,13)});
shape('OT_UraniumCell',()=>repeat(3,11,x=>{C([x,0,0],5,31,23);for(let s of pair)C([x,0,15*s],5.5,5,2)}));
shape('OT_Computer',()=>{B(0,0,0,41,24,25,2,3);B(0,-12,0,34,3,19,3);B(-5,-14,0,18,2,12,25);repeat(3,5,z=>B(10,-14,z,7,2,2,1))});
shape('OT_FluidCanister',()=>{B(0,0,0,27,19,26,3,4);arch(0,0,11,9,11,2,3);C([0,0,15],5,5,2)});
shape('OT_Fabric',()=>roll(15,32,22,23));
shape('OT_SingularityCell',()=>{C(O,8,38,13);for(let s of pair)C([0,0,s*18],12,9,2,Z,8);R(O,Z,14,2,22)});
shape('OT_PlutoniumCell',()=>{C(O,13,30,22);repeat(3,12,z=>C([0,0,z],15,4,1));C([0,0,17],7,6,6)});
shape('OT_PlutoniumPellet',()=>repeat(2,15,x=>repeat(2,15,y=>C([x,y,0],7,19,22,Z,12,0,1))));
shape('OT_NonFissibleUranium',()=>bucket(1,[23,17],22));
shape('OT_Ficsonium',()=>{C(O,11,43,2);repeat(4,8,z=>C([0,0,z],12,5,9));C([0,0,23],6,6,11)});
const orbital=[
 ()=>{slab(46,7,6);C([0,0,7],12,11,3,Z,18,5);for(let x of pair)B(18*x,0,7,5,28,7,2)},
 ()=>{frame(45,29,24,2);P([0,0,12],Z,0,()=>coil(10,31,10))},
 ()=>{R(O,Z,16,4,2);for(let s of pair){B(s*18,-13,0,11,14,9,6,1);repeat(3,3,x=>C([s*18+x,-22,0],1,6,11,Y))}},
 ()=>{P(O,X,-.68,()=>panel(20,4));B(0,9,-7,41,9,20,2)},
 ()=>{slab(44,9,4,2);gauge(0,-9,15,11);for(let s of pair)C([s*16,0,12],4,21,21)},
 ()=>{frame(40,36,30,11);for(let s of pair)beam([0,0,30],[s*20,18,0],5,5,4)},
 ()=>{for(let s of pair)R([0,s*8,0],Y,20,3,11);C(O,8,28,21,Y);B(0,0,-21,38,29,5,2)},
 ()=>{turbine(4);C([0,16,0],17,24,6,Y)},
 ()=>{repeat(3,13,x=>{C([x,0,0],6,33,14);C([x,0,17],5,5,3);C([x,0,-18],7,9,2)});B(0,0,0,41,14,5,3)},
 ()=>{computer(11,5);arch(0,0,18,12,10,2,4)},
 ()=>{panel(1,3);repeat(3,12,x=>C([x,0,12],5,16,6));C([0,0,21],4,8,4)},
 ()=>{R(O,Y,24,4,4);R(O,Y,17,3,9);around(6,t=>P(O,Y,t,()=>B(0,0,21,6,12,15,2)));C(O,6,22,13,Y)}
];
orbital.forEach((f,i)=>shape('OT_SpaceElevatorPart_'+(i+1),f));


// Match the package to the physical condition and method of handling.
Object.assign(shapes,{
 foundry_sand:()=>{bag(19,2,29);stamp('FS',0,-12,13,2.7)},
 hydrated_lime:()=>{C(O,15,30,5,Z,16,0,2);C([0,0,15],16,4,8);arch(0,0,1,17,25,1.4,3);stamp('HL',0,-16,0,3)},
 raw_meal:()=>{C(O,19,8,18,Z,16);P([0,0,3],Z,0,()=>heap([19,27],4,50,16,2))},
 cement:()=>{bag(3,5,39);stamp('C',0,-12,18,3.5)},
 potash:()=>{P(O,Z,0,()=>M.scaled(.7,()=>crystal(27,5)));C(O,17,6,17,Z,12,0,2)},
 seed_meal:()=>repeat(3,9,z=>C([0,0,z],16,8,19,Z,10,4,1)),
 soda_ash:()=>{bucket(21,[5,27],19);arch(0,0,0,19,20,1.7,3)},
 roadbed_fill:()=>{B(0,0,-6,42,30,10,17,2);repeat(4,11,x=>B(x,0,-5,3,33,13,2));heap([2,3,19],5,23,14,12)},
 OT_Silica:()=>{bag(31,5,29);stamp('SI',0,-12,14,3)},
 spent_foundry_sand:()=>{C(O,19,7,16);C([0,0,4],16,3,17);C([0,0,6],10,2,2,Z,6,6)},
 ash:()=>heap([4,3,2],4,52,17,7),
 grog:()=>{B(0,0,-6,37,30,9,17,2);heap([18,17,19],6,17,14,20)},
 precious_concentrate:()=>{bucket(2,[11,7],10);C([0,0,4],6,7,7,Z,7,0,2)},
 coke_fines:()=>{bag(1,6,26);stamp('CF',0,-12,12,2.7)},
 metal_sludge:()=>{turn(O,Z,[[-9,0],[-8,14],[1,21],[3,20],[3,0]],3);C([0,0,4],17,3,17);R([0,0,6],Z,11,1,18)},
 lime_mud:()=>bucket(8,[5,19],15),
 wet_desiccant:()=>{C(O,14,31,20,Z,24,0,2);repeat(4,7,z=>C([0,0,z],15,4,25,Z,16,13));C([0,0,18],10,5,28,Z,16,5)},
 etch_sludge:()=>{bucket(10,[8,28],12);stamp('ES',0,-18.3,-4,2.2)},
 inert_residue:()=>repeat(2,16,y=>C([0,y,0],8,35,3,X,8,0,2)),
 OT_CopperDust:()=>{C(O,21,4,2,Z,24);P([0,0,3],Z,0,()=>heap([10,18],4,52,24,4))},
 tree_seed:()=>{turn(O,Z,[[-12,0],[0,10],[13,0]],17);for(let s of pair)P([s*9,0,11],Y,s*.72,()=>B(0,0,0,7,4,22,23,2))},
 oil_seed:()=>heap([1,17],5,20,11,5),
 fibre_seed:()=>repeat(3,11,(x,i)=>{P([x,0,0],Y,(i-1)*.52,()=>turn(O,Z,[[-14,0],[-3,6],[5,4],[17,0]],11))}),
 seed_packet:()=>{B(0,0,0,29,8,35,19,2);B(0,0,13,30,9,8,23);for(let s of pair)P([s*4,-5,0],Y,s*.62,()=>B(0,0,0,6,2,13,23,1));B(0,-5,-7,2,2,9,17)},
 fibre_seed_packet:()=>{B(0,0,0,26,8,37,27,2);B(0,0,14,27,9,8,11);repeat(3,6,x=>P([x,-5,-4],Y,x*.075,()=>B(0,0,0,3,2,17,18)))},
 OT_CompactedCoal:()=>repeat(2,14,y=>repeat(3,14,x=>B(x,y,0,13,13,17,1,4))),
 OT_OreBauxite:()=>{heap([15,17,18],10,14,14,4);P([0,0,7],Z,.4,()=>B(0,0,0,20,14,7,18,3))},
 OT_Sulfur:()=>{crystal(7,4);heap([7,11],6,10,7,12)},
 OT_TimeCrystal:()=>{turn(O,Z,[[-24,0],[-10,12],[11,12],[24,0]],22,6);R(O,Z,16,1.5,13)},
 OT_AluminumIngot:()=>{turn(O,X,[[-24,0],[-24,10],[24,10],[24,0]],4,8);repeat(3,9,x=>C([x,0,0],10.6,2,3,X,8,9))},
 OT_FicsiteIngot:()=>{B(0,0,0,42,23,14,6,3);repeat(3,10,x=>B(x,0,6,5,19,4,11,.5,.28))},
 OT_Cable:()=>{for(let z of [0,6,12])R([0,0,z],Z,16,3,1);C([15,-16,12],3,30,1,X);C([33,-16,12],2,6,10,X);for(let s of pair)B(0,16*s,6,5,8,19,7,1)},
 OT_IronRod:()=>repeat(2,13,y=>C([0,y,0],6,53,3,X,20,0,.8)),
 OT_SteelPlate:()=>{ibeam(0,0);for(let s of pair)B(s*15,0,0,3,15,17,3)},
 OT_AluminumPlate:()=>{repeat(6,7,(y,i)=>P([0,y,0],X,(i%2?1:-1)*.72,()=>B(0,0,0,42,9.4,1.4,i%2?4:3,.2)))}
});
views.OT_AluminumPlate=[1.8,-1,1.1];
views.rail=[1.8,-1,.09];
views.OT_TimeCrystal=[1,-2,.41];
views.Sheet=[1,-2,.63];views.OT_IronPlate=[.5,-1.5,1.23];


function twin(code,c){repeat(2,19,x=>{C([x,0,0],9,36,c,Z,16,0,4);C([x,0,20],4,7,11)});B(0,0,24,25,6,4,3);B(0,0,0,38,20,10,2,2);stamp(code,0,-11,0,3)}
function retort(code,c){turn(O,Z,[[-16,0],[-16,12],[-9,17],[1,18],[12,9],[13,6],[26,6],[26,0]],c);C([0,0,26],8,4,3);stamp(code,0,-19,-1,3.4)}
function can(code,c){C(O,18,27,c,Z,24,0,2);for(let z of pair)C([0,0,z*13],19,3,3);C([9,0,16],4,4,1);stamp(code,0,-19,0,3.3)}
Object.assign(shapes,{
 raw_coal_gas:()=>twin('RG',17),dry_instrument_air:()=>twin('DA',31),butadiene:()=>twin('BD',11),hydrogen:()=>twin('H2',15),
 exhaust_steam:()=>{for(let j of [-1,0,1])sweep(Array.from({length:16},(_,i)=>[j*13+sin(i*.45)*4,0,i*2.7]),3.6,4);C(O,20,5,2)},
 treatment_reagent:()=>bottle(9,'TR'),phenol:()=>retort('PH',27),epoxy:()=>twin('EP',11),etchant_waste:()=>can('EW',10),
 OT_SulfuricAcid:()=>retort('SA',7),OT_NitricAcid:()=>bottle(15,'NA'),OT_DarkEnergy:()=>{R(O,Y,20,5,22);R(O,X,20,3,13);turn(O,Z,[[-17,0],[0,14],[17,0]],1,6)},
 OT_QuantumEnergy:()=>{turn(O,Z,[[-24,0],[-9,10],[9,10],[24,0]],13,6);repeat(2,16,z=>R([0,0,z],Z,17,2,11))},
 dirty_lubricating_oil:()=>can('DL',1),OT_HeavyOilResidue:()=>drum(22),vegetable_oil:()=>bottle(23,'VO'),
 naphtha:()=>can('NA',6),turpentine:()=>retort('TU',5),desalted_crude:()=>drum(17),liquid_fuel:()=>can('FL',14),
 OT_PackagedNitricAcid:()=>twin('NA',6),OT_PackagedOilResidue:()=>can('HR',22),OT_PackagedNitrogenGas:()=>twin('N2',8),
 OT_PackagedAlumina:()=>can('AL',31)
});


Object.assign(shapes,{
 epoxy:()=>{for(let s of pair){C([s*7,0,0],6.8,29,s>0?27:11);C([s*7,0,20],3,12,4);rod([s*7,0,-14],[0,0,-22],2.7,3)}B(0,0,26,27,11,4,2);B(0,0,12,33,15,4,8);C([0,0,-25],2,9,2)},
 compressed_air:()=>{C(O,14,43,20,X,24,0,6);for(const x of pair)B(13*x,0,-13,5,24,8,2);gauge(0,0,19,9);C([22,0,0],5,9,11,X,6)},
 desalted_crude:()=>{drum(17);stamp('DC',0,-16,0,3.25);arch(0,0,18,11,8,2,4)},
 ethylene:()=>twin('ET',9),propylene:()=>{C(O,16,29,22,Z,16,0,6);C([0,0,16],5,8,11);arch(0,0,12,10,12,2,3);stamp('PP',0,-17,0,3.1)},
 mother_liquor:()=>{C(O,16,22,22);C([0,0,12],17,4,3);arch(0,0,12,9,14,2,4);stamp('ML',0,-17,0,3)},
 OT_DissolvedSilica:()=>{turn(O,Z,[[-22,0],[-22,10],[12,10],[22,17],[22,0]],31);repeat(3,6,z=>B(-6,-9,z+10,6,2,2,2));stamp('SI',0,-11,-6,2.5)},
 cooling_blowdown:()=>{C(O,13,35,20,X,20,7);C([18,0,0],17,4,3,X,20,7);repeat(3,8,x=>C([x,0,-17],2,13,31));stamp('BD',0,-14,0,3)},
 carbon_dioxide:()=>{C(O,12,42,2,Z,20,0,5);C([0,0,22],4,6,4);B(6,0,26,17,6,4,11);C([16,0,26],6,9,2,X,12,3);stamp('CO2',0,-13,0,2.6)},
 industrial_belt_section:()=>{roll(19,23,1,19,6);for(let s of pair)C([0,s*12,19],11,2,6,Y,16,5);for(let x of [8,17,26])B(x,0,4,4,23,6,2)},
 OT_HighSpeedWire:()=>{C(O,8,40,1);repeat(10,3,z=>R([0,0,z],Z,12,1.5,11));for(let s of pair)C([0,0,s*17],16,3,4,Z,20,4)},
 glass_fibre:()=>{repeat(9,3,y=>rod([-23,0,0],[27,y,Math.sin(y)*5],1.5,31));C([-12,0,0],7,20,3,X,20,5);C([-23,0,0],8,3,8,X,18,4)},
 long_fibre:()=>{repeat(9,3,y=>sweep([[-28,y,1],[-11,y*.6,6],[10,y*.6,4],[28,y,8+sin(y)*3]],1.55,11));B(0,0,5,6,21,7,17,2)},
 short_fibre:()=>{repeat(8,4,x=>rod([x,-11,0],[x,10+sin(x)*4,9],2,27));B(0,0,4,35,5,8,19,2)},
});
views.compressed_air=[1,-2,.95];views.epoxy=[.7,-2,.8];views.glass_fibre=[1,-2,1.3]

