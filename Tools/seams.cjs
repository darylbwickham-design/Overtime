'use strict';
// Original map descriptor, mineral, surveyed display name, host rock and vein swatches.
const seams=[
 ['Desc_OreIron_C','Siderite','Siderite',[17,18,2,19]],
 ['Desc_OreCopper_C','Chalcopyrite','Chalcopyrite',[2,10,8,11]],
 ['Desc_Stone_C','Marl','Chalk',[30,19,5,19]],
 ['Desc_Coal_C','Shale','Bituminous Coal',[0,1,16,2]],
 ['Desc_RawQuartz_C','Quartzite','Quartzite',[19,5,29,12]],
 ['Desc_OreBauxite_C','Laterite','Laterite',[29,18,17,19]],
 ['Desc_Sulfur_C','Brimstone','Native Sulfur',[19,7,11,7]],
 ['Desc_OreGold_C','Auriferite','Calaverite',[2,17,11,7]],
 ['Desc_SAM_C','Breccia','Fluorite',[1,22,20,22]],
 ['Desc_OreUranium_C','Veinstone','Uraninite',[16,1,23,8]]
];
const parts={Grit:'Silica Grit',Gangue:'Screenings',Flux:'Kiln Flux',BlackSand:'Heavy Sand',CopperMatte:'Copper Matte',Liner:'Fired Liner',Lead:'Insulated Lead',Loom:'Wiring Loom',Rack:'Relay Rack',Core:'Core Sample',Section:'Polished Section',Log:'Bore Log',Pattern:'Pattern Card',Jig:'Drill Jig'};
// The short keys identify existing mesh packages and save classes. Only
// the mineral and rock names above may be displayed as scanner choices.
const fieldNotes={
 Siderite:'Iron carbonate. Crush it for direct smelting or classify it to recover tin-bearing sand.',
 Chalcopyrite:'Copper iron sulfide. Crush for copper ore or roast with kiln flux to make copper matte.',
 Marl:'A soft limestone made from calcite shell fragments. Crush chalk to grade it for concrete.',
 Shale:'A black sedimentary rock with a high carbon content. Crush it to grade the coal before burning it.',
 Quartzite:'A hard rock made of interlocking quartz grains. Crush or grade it to recover raw quartz.',
 Laterite:'An iron-rich weathering deposit. Separate the bauxite fraction from the grit before washing.',
 Brimstone:'Elemental sulfur. Pick out the yellow crystals or use the rotary kiln for bulk recovery.',
 Auriferite:'Gold telluride. On this planet the calaverite veins also carry caterium. Crush or float the ore to recover it.',
 Breccia:'Calcium fluoride. On this planet the purple crystals enclose pockets of SAM. Separate them at the Machining Center.',
 Veinstone:'A radioactive uranium oxide mineral. Use the Ore Washer for the uranium ore circuit.'
};
const extra=[...seams.map(([source,id,title])=>({source,id,title,note:fieldNotes[id]})),...Object.entries(parts).map(([id,title])=>({id,title}))];
module.exports={seams,parts,extra};
