from pathlib import Path
import json,re,wave,subprocess
root=Path(__file__).resolve().parents[1]
src=root/'Source/Highwater/Private'
cat=(src/'WorksCatalog.cpp').read_text()
rows=json.loads((root/'Design/expedition.json').read_text())
design=json.loads((root/'Design/campaign.json').read_text())
paths=dict(re.findall(r'BaseHub(\d+)=LoadClass<UObject>\(nullptr,TEXT\("([^"]+)',cat))
stages=[]; voice=[]; guide=['# Overtime | Outpost commissioning','', 'F8 opens the delivery board. Choose Production / Field Workshop in the Build Gun and scroll to rotate the Outpost before placing it. Allow 45 m of clear space around the centre. Walk inside the wing marked HUB and approach the illuminated desk for Outpost upgrades. Use the outdoor intake facing the HUB for Rift orders. Press Use (E by default) at the desk and complete Tier 0 in sequence. Skipping onboarding grants the six training cards once the Outpost is placed. Both routes require Rift I commissioning in Tier 1. Pay through the native terminal. Partial payments persist. In Mods / Overtime, enable Rift phase controls for a visual preview. Page Up and Page Down change phase, Insert replays, Home resets, End pulses and F10 plays all stages. Disable the toggle to restore the campaign view.','', 'One Outpost can be deployed at a time. To relocate it, dismantle the platform and use the returned kit under Production / Field Workshop. Milestones and Rift progress follow the Outpost. Dismantle any workshops you want to move separately. The twelve pads share the available drive pool with Field Drills.','', 'Each row follows the previous one. Machines listed are additions. Optional research remains available through the MAM.','', '| Order | Supply | Commission |','|---|---|---|']
extra={int(i):bill for i,bill in json.loads((root/'Design/rift-trials.json').read_text()).items()}
names={i['id']:i['title'] for i in design['items']}
names.update({i['id']:i['title'] for i in design['buildings']+design['recipes']})
names.update({i['n']:i['title'] for i in design['items']})
extra={i:{next(it['n'] for it in design['items'] if it['id']==key):n for key,n in bill.items()} for i,bill in extra.items()}
names.update(json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(Object.fromEntries(Object.entries(require('./Tools/database.cjs').by).filter(([k,v])=>k.startsWith('Desc_')&&v.mDisplayName).map(([k,v])=>[k,v.mDisplayName]))))"],cwd=root)))
names.update({i['source']:i['title'] for i in design['industrialProducts']})
guide[4]='Collect nine Mercer Spheres for the campaign. Commissioning takes one at the Outpost desk. Each of the eight outdoor shipments takes one more, starting with Orbital frame. After commissioning, aim at a storage container within 35 m of the centre and press Alt + F5 to link it. Only active Rift orders take materials automatically. Alt + F5 disconnects it. Outpost upgrades always use personal deliveries.\n\nAll twelve workshop pads are usable from the start. Field Drills and workshops draw from eight shared drives. Rift I and III each add one. Outpost 12 opens the final pair. Research optical seals, vacuum pumps, vacuum deposition and emission spectroscopy at the MAM before the corresponding instrument deliveries.'
lines=json.loads((root/'Design/expedition-voice.json').read_text())
assert set(lines)=={'Exp'+str(i) for i in range(36)}
for key,phrases in lines.items():
    caption=' '.join(phrases)
    with wave.open(str(root/f'Resources/Voice/{key}.wav')) as w:
        assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(24000,1,2)
        voice.append(f'{{TEXT("{key}"), TEXT("{caption}"), {w.getnframes()/24000:.5f}f}},')
for i,(title,h,p,caption) in enumerate(rows):
    assert lines['Exp'+str(i)]==[caption],title
    if h>=0:
        s=next(s for s in design['schematics'] if s['id']=='Hub'+str(h))
        bill=s['i'] if h else {}
        jobs=s.get('builds',[])+s.get('recipes',[])
        goal,*branches=json.loads((root/'Design/journey.json').read_text())[i]
        unlock=goal+(' Related orders include '+', '.join(branches)+'.' if branches else '')
    elif p:
        bill=design['phases'][p-1]['i'];unlock=rows[i+1][0] if i+1<len(rows) else 'Continued production'
    else:bill=extra[i];unlock=rows[i+1][0]
    if i==0:
        bill={'Outpost Kit':1}
        unlock='Dismantle your landing pod for one kit. Skipping onboarding supplies it directly. Place the Outpost, then set a Field Drill on a siderite node.'
    if i==1:
        for idx,key in enumerate(design['training'][1:],1):
            lesson=next(x for x in design['stock'] if x['id']==key)
            guide.append('| Tier 0.'+str(idx)+' / '+lesson['title']+' | '+', '.join(str(v)+' x '+names.get(k,k).replace('Desc_','').removesuffix('_C') for k,v in lesson['i'].items())+' | '+lesson['text']+' |')
    if i==2:
        bill={('Mercer Sphere' if k=='Desc_WAT2_C' else k):v for k,v in design['commission'].items()}
        unlock='Deploy Rift I. This fulfils the Space Elevator objective and activates the outdoor terminal.' 
    if i==7:
        unlock='High capacity feed and Mine Head blueprints. Send the orbital frame from the outdoor console.'
    if h<0:bill={'Mercer Sphere':1,**bill}
    t=title.replace(' | ',' / ')
    if i==1:paths[str(h)]=next(x['path'] for x in design['stock'] if x['id']==design['training'][-1])
    if i==2:paths[str(h)]='/Script/Highwater.HWRiftCommission'
    stages.append(f'{{TEXT("{t}"),TEXT("{paths.get(str(h),"")}"),{p}}},')
    if i==1:continue
    guide.append('| '+t+' | '+(', '.join(str(v)+' × '+names.get(k,k).replace('Desc_','').removesuffix('_C') for k,v in bill.items()) or 'Landing kit')+' | '+unlock.replace('|','/')+' |')
(src/'ExpeditionSteps.inl').write_text('\n'.join(stages)+'\n')
(src/'ExpeditionVoice.inl').write_text('\n'.join(voice)+'\n')
guide+=['','## Reserved systems','','Portable Rift · after Rift II. Optional Tier 5 receiver prototype after Heavy rolling. One sphere, two relay racks, 16 cable and four modular frames. Placeable only. The closed iris and cladding reuse the Outpost tooling. References include the [HiCube vacuum station](https://www.ajvs.com/pfeiffer-hicube-80-eco-turbo-pumping-station-6803) and [Orbital Gateway](https://petedimitrovart.com/p/orbital-gateway-013/).','','Field Drills use one shared drive and store one stack for hand collection. Copper Service unlocks the 5 MW Powered Miner for conveyor extraction. Utility variants currently reuse the engine actors. Peat harvesting, compact production, orbital deployment and repeatable orders are future work.']
guide.insert(4,'See Journey.md for recommended routes and Industry.md for prerequisites. After Factory floor, aim at the HUB desk and use Shift + F8 to cycle industrial orders before opening the terminal. Select and pay for orders in the HUB screen. F8 closes it and returns you to the main sequence when reopened. Partial deliveries stay with their own order. Use the Equipment Workshop for equipment and field workshops for starter manufacturing.\n')
guide+=['','## Additional HUB milestones','','These are available alongside the main contracts. The order list in the terminal shows which ones you can currently purchase.','','| Tier | Order | Materials | Purpose |','|---|---|---|---|']
for card in sorted((c for c in design['stock'] if c['kind']=='schematic' and not c.get('grant')),key=lambda c:c['id']):
    need=', '.join(str(v)+' x '+names.get(k,k) for k,v in card['i'].items())
    guide.append('| '+card['id'].split('_')[1][0]+' | '+card['title']+' | '+need+' | '+card['text']+' |')
guide.append('| 5 | Outpost / Portable receiver | 1 x Relay Rack, 12 x Cable | Unlocks the Portable Rift placement prototype. |')
guide+=['','## Industrial orders','','Complete these at the Outpost as needed. Research branches remain at the MAM.','', '| Tier | Order | Prerequisites | Materials | What it adds |','|---|---|---|---|---|']
tech={s['id']:s['title'] for s in design['schematics']}
orders={job:row[2] for line in (root/'Design/industry-branches.txt').read_text().splitlines() for row in [line.split('|')] for job in row[4].split()}
for s in sorted((s for s in design['schematics'] if s.get('works')),key=lambda s:s['t']):
    need=', '.join(tech.get(k,k) for k in s['parent'])
    materials=', '.join(str(v)+' × '+names.get(k,k) for k,v in s['i'].items())
    guide.append(f"| {s['t']} | {s['title']} | {need} | {materials} | {s['text']} |")
guide+=['','## Production planning','','For each shipment the following lines show a direct production method and its research gate. Quantities are per batch. Other recipes may trade a different feedstock for yield.']
for i,(title,h,p,caption) in enumerate(rows):
    if h>=0:continue
    guide+=['','### '+title.replace(' | ',' · '),'']
    for key in (design['phases'][p-1]['i'] if p else extra[i]):
        variants=[r for r in design['recipes'] if key in r['o']]
        if not variants:
            plan=next((r for r in design['stock'] if r['id']=='Recipe_'+key.removeprefix('Desc_')),None)
            if plan:
                inputs=' + '.join(str(v)+' x '+names.get(k,k) for k,v in plan['i'].items())
                guide.append('- **'+names.get(key,key)+'** from '+inputs)
            continue
        r=variants[0]
        inputs=' + '.join(str(v)+' × '+names.get(k,k) for k,v in r['i'].items())
        guide.append(f"- **{names.get(key,key)}** · {r['station']} · {orders.get(r['id'],tech.get(r['gate'],r['gate']))} · {inputs} → {r['o'][key]} per batch")
(root/'Design/Commissioning.md').write_text('\n'.join(guide)+'\n',encoding='utf8')
