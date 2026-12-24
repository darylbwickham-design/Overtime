from pathlib import Path
import json,base64,random,html
root=Path(__file__).resolve().parents[3]
mod=Path(__file__).resolve().parents[1]
sample=json.loads((mod/'Design/part-review-dev5.json').read_text())
pool=[i for i in json.loads((mod/'Design/parts-dev5.json').read_text()) if i['key'] not in ('TapBox','OT_Cement','OT_Cable')]
items=sample['items']
assert [i['k'] for i in items]==[i['k'] for i in random.Random(sample['seed']).sample(pool,len(pool)//3)]
assert len(set(i['k'] for i in items))==173
redo={
2:'The strapped blocks read as ingots. Use a gusseted bulk bag with four lifting loops and a dark fill spout.',
10:'The initials dominate a generic tin. Give the waste oil a dented drain can, a screw bung and a stained lip.',
11:'The jacket looks rigid. Fold a high-visibility jacket with a zip, taped cuffs and reflective bands.',
21:'The board has just a few tall blocks. Add connector sockets, plated through-holes and a populated edge.',
35:'The blank dial needs a scale, needle, brass process fitting and a rolled bezel.',
40:'The SI badge overwhelms the sack. Use a stitched white sack with a blue dust band and fine powder creases.',
42:'The tray looks like four cushions. Show a pressed, wet filter cake in a draining tote.',
47:'The glowing cylinder floats between oversized caps. Add an enclosing cage, recessed seals and a base flange.',
48:'The faceted tied sack needs a real gathered neck, seams, soft corners and an oxide grade stripe.',
49:'Plain twin drums obscure the gearbox. Add a split cast housing, mounting feet, shaft key and oil plug.',
57:'An unmarked cylinder gives no clue to the contents. Use a sealed moisture-proof pail with a tear strip and flake graphic.',
60:'Almost identical to coal gas. Give the refinery bottle a valve guard, pressure gauge and twin bands.',
68:'The coil has polygonal corners. Use circular fine wraps, binding ties and a loose clipped tail.',
71:'The square chips look like tiles. Use angular salt crystals in a lined, open tote.',
81:'The ML can looks like paint. Use a sample vessel with a level window and salt deposits.',
82:'The angular can lacks a closure. Add moulded ribs, a vent and a tethered cap.',
86:'A padlock alone misses the freight connection. Show a locking pin with a keeper and retaining cable.',
90:'The large TR label dominates. Use a graduated dosing bottle with a ribbed child-resistant cap.',
93:'The loop needs recognisable branching wires, harness tape and keyed connector plugs.',
95:'The oversized GL tag covers the flask. Add a liquid line, etched graduations and a smaller sample label.',
101:'The chips look like folded triangles. Replace them with mixed fibre lengths and curled shavings.',
112:'The V symbol reads as a badge. Use a folded seed envelope with a plant illustration and a sealed flap.',
118:'The pellets resemble large metal slugs. Show small plastic beads spilling from a clear sack.',
120:'Too close to the dirty oil tin. Add a recessed handle, capped neck and moulded shoulders.',
122:'Three gold cones do not read as seed. Show a loose pile of irregular husks in a shallow scoop.',
123:'The smooth discs read as reels. Use broken pressed feed cakes with visible fibres and crumbs.',
131:'Plain yellow drum. Add a clamp ring, bung, residue marks and a legible hazard panel.',
133:'The MO label is the main feature. Use a vented oil jug with a translucent level strip and pour spout.',
134:'The pipe with three dangling rods is ambiguous. Show the purge valve and an elbow discharging into a drain.',
146:'The SR can looks like clean product. Use a return container with a stained drain valve and a cloudy sight glass.',
150:'The floating shards look mineral. Show a small tied bale with loose woven edges.',
165:'Three pins on a board do not convey power routing. Add insulated busbars, terminal covers and mounting clips.',
166:'The solid cubes suggest masonry. Use coarse crystals in a lined salt sack.',
171:'The dispenser has no visible outlet. Add a recessed trigger, spray nozzle and fill line.'
}
detail={
3:'Stagger the bar ends and add mill scale and wire ties.',4:'Add a ladder, handrail and valve box to establish scale.',7:'Give the infill cast pores and a chipped corner.',13:'Add end grain, knots and saw marks to the cut faces.',14:'Show the corner gussets and through bolts named by the part.',17:'Add cropped fishplate holes and polish the running face.',22:'Cut finer tread channels and mould lettering into the sidewall.',24:'Vary the rolled edges and oxide colour between slabs.',25:'Add a hub nut and swept blade roots.',29:'Stain the cartridge ribs and darken the used media.',31:'Detail the isolation valve and replace the oversized initials with a neck tag.',33:'Give the processor a pin array and a small etched alignment mark.',37:'Add an underside discharge gate.',38:'Space the runners and show nail heads in the planks.',41:'Show cutting flutes so it separates from Splined Shaft.',45:'Add a diaphragm nipple and adjustment screw.',50:'Show a towing eye and braced drawbar.',51:'Glaze the socket and darken the inner bore.',52:'Add a polarity stripe and folded foil end caps.',55:'Show the cut profile and band the lengths together.',58:'Give the fracture edges a translucent mineral finish.',59:'Add a sheared edge and burrs to each opening.',61:'Show bearing cap bolts and a grease fitting.',62:'Add latch tabs to the four corners.',67:'Add concrete pores and a lifting mark.',69:'Give the spool a winding label and a taped wire end.',73:'Mark the end caps with individual batch rings.',74:'Add a frayed selvedge and a visible filter stain.',78:'Add a recessed display and two tactile controls.',80:'Tighten the winding and show a cut copper end.',84:'Add a paper release liner beneath the foil.',91:'Add pressed bushings and a forged waist.',98:'Add flange holes and an exposed bore.',108:'Show abrasive grain and a paper hub label.',115:'Use a return cap and an emulsion stain.',124:'Add pitting and discoloured grease around the exposed race.',128:'Add a cardboard core and printed edge code.',129:'Give the cut end a fibrous edge.',130:'Add a keyed collar to distinguish it from the residue drum.',138:'Show a shear line, small burrs and brushed faces.',140:'Add perforations and a colour indicator window.',142:'Show saw-cut ends and a removable stock tag.',143:'Show a chipped tooth and worn tips.',147:'Use a ceramic base and fine electrode contacts.',148:'Show the refractory grain and a hairline heat crack.',158:'Add rear I/O and ventilation slots.',163:'Give the pitch a torn liner and glossy fracture faces.',164:'Expose the rock ends in a labelled, divided core tray.',167:'Use a clear faceted edge with stronger internal reflections.',173:'Add wet highlights and clumps to the tray.'}
assert not redo.keys() & detail.keys()
rows=[]
for n,item in enumerate(items,1):
 kind='Rework' if n in redo else 'Detail' if n in detail else 'Keep'
 note=redo.get(n,detail.get(n,''))
 image=root/'tmp/OTFinish6/OTProfiles/Raw'/('I_'+item['k']+'.png')
 icon=base64.b64encode(image.read_bytes()).decode()
 before=base64.b64encode(Path(str(image).replace('OTFinish6','OTFinish5')).read_bytes()).decode()
 if kind!='Keep':assert icon!=before,item['title']
 rows.append(f'<tr data-group="{kind}"><td>{n}</td><td><img width="64" src="data:image/png;base64,{before}"></td><td><img width="64" src="data:image/png;base64,{icon}"></td><td>{html.escape(item["title"])}</td><td>{kind}</td><td>{html.escape(note)}</td></tr>')
counts=f'{len(redo)} reworks · {len(detail)} detail passes · {len(items)-len(redo)-len(detail)} keep'
print(counts)
page="""<!DOCTYPE html><meta charset=utf-8><title>Overtime | Part review</title>
<style>body{max-width:1050px;margin:36px auto;background:#19232a;color:#eee;font:16px/1.45 system-ui}h1{border-left:6px solid #eb953d;padding-left:16px}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #425259;padding:6px 13px}td:nth-child(4){width:21%;font-weight:bold}img{background:#ccc;vertical-align:middle;border-radius:3px}button{background:#34444d;border:0;color:white;font:inherit;padding:7px 17px;cursor:pointer}button[aria-pressed=true]{background:#eb953d;color:#19232a}nav{position:sticky;top:0;background:#19232a;padding:12px 0}tr[data-group=Rework] td:nth-child(5){color:#ffac55}tr[data-group=Detail] td:nth-child(5){color:#60e1cf}</style>
<h1>Overtime dev.5 · Part review</h1><p>173 of 519 remaining parts, randomly drawn without replacement using seed 335760608. Excludes Chalk Concrete, Cable Junction Box and Insulated Cable. The original review notes explain the priorities. Compare the previous icons on the left with the revised dev.5 renders on the right. Hover over an icon for a closer look.</p><style>img:hover{transform:scale(3);position:relative}</style><p>"""+counts+"""</p><nav></nav><table><thead><tr><th>#</th><th>Before</th><th>After</th><th>Part</th><th>Pass</th><th>Original review</th></tr></thead>"""+''.join(rows)+"""</table><script>
for(const s of ['All','Rework','Detail','Keep']){let b=document.createElement('button');b.textContent=s;b.onclick=()=>{for(let t of document.querySelectorAll('tr[data-group]'))t.hidden=s!='All'&&t.dataset.group!=s;for(let a of document.querySelectorAll('button'))a.setAttribute('aria-pressed',a===b)};document.querySelector('nav').append(b)}document.querySelector('button').click()</script>"""
(root/'output/Overtime-Dev/Parts-dev5/Review.html').write_text(page,encoding='utf-8')

