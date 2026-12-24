function industriesPage(p){
 const head=el('div','','lead'),intro=el('div');
 intro.append(el('h1','Inside Highwater'),el('p','Explore a factory by following its materials. Select a part to trace its suppliers, customers and construction costs.'));
 head.append(intro,btn('Compare with Plus and 2.0 →',()=>go(4),'chip'));p.append(head);
 const hero=el('section','','coalview drawing'),account=el('div','','account'),figure=el('div','','coalshop');
 const tabs=el('div','','quick'),out=el('div','','yield'),caption=el('p');
 const icon=pic('Rollstand'),part=img('StripCoil');
 const choices=[
 ['Mixed mill',0,50,0,'Slab for beams and coil for pipe share one mill. The coil line leaves 7.5 offcuts a minute for another factory.','Rollstand','StripCoil'],
 ['Remelt offcuts',0,100,100,'Make pipe only. Returning all the offcuts adds 9 ingots a minute once the furnaces fill. The extra rolling also produces more scale for magnets.','Hearth','Scrap'],
 ['Power and steel',50,50,0,'Two generators take half the belt and 90 m³ of water per minute. The smaller mill now draws only 22.5 iron ore a minute.','Kiln','Coke']
 ];
 function select(i){
  const [,power,pipe,returns,text,plant,material]=choices[i];
  const {result:r}=steelBalance(k=>lookup.get(k),{nodes:1,purity:60,ore:60,power,tar:0,pipe,returns,fines:'store',oil:'keep'});
  tabs.replaceChildren(...choices.map(([label],j)=>btn(label,()=>select(j),i===j?'on':'')));
  icon.src=D.pictures[plant];icon.alt=machine(plant).name;part.src=D.pics[material];part.alt=name(material);
  out.replaceChildren();
  for(const [k,v] of [['beams / min',r.beams],['pipes / min',r.pipes],['scale / min',r.scale],['MW gross',r.gross]]){
   const cell=el('div');cell.append(el('strong',fmt(v)),el('small',k));out.append(cell)
  }
  caption.textContent=text;
 }
 figure.append(icon,part);
 account.append(el('small','NORMAL COAL NODE   /   60 PER MINUTE'),el('h2','How much goes to the power station?'),tabs,out,caption,btn('Change the split in the steel planner →',()=>go(9),'minor'));
 hero.append(account,figure);p.append(hero);select(0);
 const strips=[
 ['Sheet metal','Logistics','Strap','Punch two sheets for two strips. The metal from the holes makes four rivets. Both belts meet again at a support frame, unless the reinforced plate line takes the rivets first.',['Sheet','Strap','SlugBlank','Rivets','Trestle'],'Pierce'],
 ['The motor works','Advanced Steel Production','RotorStack','Scale from the rolling mill can become ferrite for magnets. A magnetic rotor replaces two standard rotors in a motor, freeing gears and spindles for construction.',['MillScale','Ferrite','Magnet','RotorStack','Field cage'],'MagneticMotor'],
 ['Rail equipment','Advanced Steel Production','Wheelset','Cut shafts from slabs or run a broach around a sharpening line. Wet grinding releases swarf for bearing steel. Two wheelsets go under each freight car.',['Broach','DriveShaft','Grindings','Axlebox','Wheelset'],'WetGrind'],
 ['The carbon works','Oil Processing','GraphiteRod','Tar and coal fines make pitch and creosote. Pitch binds coke into carbon blocks. Graphite electrodes supply batteries, or become brushes for locomotives.',['CoalTar','Pitch','Creosote','GraphiteRod','CarbonBrush'],'SoftPitch'],
 ['Circuit boards','Oil Processing','EtchedPanel','The board assembler takes an etched panel and a switch module. Recover copper from the spent bath with lime for brine, or use bleaching powder to refresh the etchant.',['Laminate','EtchedPanel','SpentEtchant','CopperFlake','Switch block'],'BathReturn'],
 ['Oil recovery','Industrial Manufacturing','Catalyst','A catalyst cracks heavy oil residue into fuel. Washing the spent catalyst returns it and releases carbon black for rubber, filters and dry film resist.',['Catalyst','SpentCatalyst','CarbonBlack','FilterMedia','MaskFilm'],'CrackResidue'],
 ['Silicon wafers','Industrial Manufacturing','CleanWafer','A computer needs two polished wafers. One filter recovers five of every six cubic metres of solvent. Allow extra solvent for the pipes when starting the line.',['Wafer','Solvent','CleanWafer','SpentSolvent','FilterMedia'],'SolventReclaim'],
 ['Aluminum','Bauxite Refinement','DigestLiquor','At 120 bauxite a minute, digestion needs 120 m³ of liquor. Full recovery returns 90. Send some to cement instead and the brine works has to make up the difference.',['Brine','Caustic','DigestLiquor','SpentLiquor','Gypsum'],'BayerReturn'],
 ['Precision optics','Bauxite Refinement','Interferometer','A polishing pad can ride back to the assembler for another set of three lenses. Optical flats meet polished wafers and a traction inverter inside the interferometer used in radio control units.',['LensBlank','PolishingPad','OpticalFlat','Inverter','Interferometer'],'OpticalGauge']
 ];
 barTitle(p,'Across the factory','58 new materials and 109 more recipes since 2.0');
 const grid=el('div','','grid sectors');
 for(const [title,stage,id,story,keys,job] of strips){
  const tile=el('article'),bar=el('div','','sectorhead'),label=el('div'),art=btn('',()=>focusPart(id));
  art.append(img(id));label.append(el('small',stage),el('h2',title));bar.append(label,art);
  tile.append(bar,el('p',story),tagrow(keys,focusPart,name),btn(lookup.get(job).name+' →',()=>recipePopup(lookup.get(job)),'launch'));
  grid.append(tile)
 }
 p.append(grid);
 const links=el('div','','quick');
 for(const [id,t] of [[6,'156 parts and fluids'],[7,'19 buildings'],[8,'23 MAM projects'],[1,'289 recipes and 84 revisions'],[3,'5 deliveries']])links.append(btn(t,()=>go(id)));
 p.append(links)
}
