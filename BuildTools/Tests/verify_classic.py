"""Offline checks on the actual Classic data. No game, profile, or network access."""
from pathlib import Path
from collections import Counter
from itertools import combinations
import argparse
import hashlib
import json
import re
import struct
import wave
import zlib

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'Source/Highwater/Private'
ART = ROOT / 'Content/Works'
REF = ROOT / 'Reference/Alignment-Verified'
QA = REF / 'IndustryGrid/ModelQA'
INDUSTRY = REF / 'Modules/FactoryIndustry'
CAT = (SRC / 'WorksCatalog.cpp').read_text(encoding='utf8')


def text(name):
    return (SRC / name).read_text(encoding='utf8')


def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def blocks(file):
    return dict(re.findall(r'if\(FCString::Strcmp\(Key,TEXT\("(\w+)"\)\)==0\)\{(.*?)\n\}', text(file), re.S))


def grid(art):
    plans = json.loads((INDUSTRY / 'Tools/grid_layout.json').read_text())['plans']
    early = set(re.findall(r'ModelQA/(\w+)-assembled', (REF / 'IndustryGrid/Tiers-0-1.md').read_text(encoding='utf8')))
    layout = {m['id']: m for m in plans if m['slots']}
    clearance = json.loads((QA / 'clearance.json').read_text())
    sockets, volumes = blocks('WorksSockets.inl'), blocks('WorksVolumes.inl')
    assert len(layout) == 78 and len(early) == 14 and set(layout) == set(sockets)
    for key in ['Sockets','Volumes','Motion','Tracks','Access','Web','Refits']:
        file = 'Works' + key + '.inl'
        assert text(file) == (INDUSTRY / 'Source/FactoryIndustry/Private' / file).read_text(encoding='utf8'), file
    totals = Counter()
    rows = []
    for key, plan in layout.items():
        name = plan['name']
        assert (name == 'SM_' + key or f'TEXT("{key}"))==0)return TEXT("{name[3:]}")' in text('WorksRefits.inl')), key
        saved = json.loads((QA / (name + '.saved.json')).read_text())
        model = json.loads((QA / (key + '.json')).read_text())
        assert sha(QA / 'Raw' / (name + '.json')) == saved['model'], key
        assert sha(INDUSTRY / 'Content/Works' / (name + '.uasset')) == saved['asset'], key
        assert saved['triangles'] == model['triangles'] > 0, key
        if art:
            body = (ART / (name + '.uasset')).read_bytes()
            assert b'/FactoryIndustry/' not in body and b'/FactoryParts/' not in body, name
            assert ('/Highwater/Works/' + name).encode() in body, name
            material = saved['material'].split('/')[-1].split('.')[0]
            assert ('/Highwater/Works/' + material).encode() in body and (ART / (material+'.uasset')).exists(), name
        boxes = [list(map(int, b.split(','))) for b in re.findall(r'Add\(([^)]+)\)', volumes[key])]
        assert boxes == clearance[key], key
        assert all(boxes[0][i+3] == plan[axis]/2-4 and boxes[0][i] == -boxes[0][i+3]
                   for i,axis in enumerate(['length','width'])), key
        pins = {(int(end),int(idx)): ([int(v) for v in xyz.split(',')], int(yaw))
                for end,idx,xyz,yaw in re.findall(r'End==(\d) && Idx==(\d+)\)\{ Position=FVector\(([^)]+)\); Yaw=(\d+)', sockets[key])}
        assert len(pins) == len(plan['slots']), key
        if key == 'Rollstand':
            assert [pins[0,n][0] for n in range(3)] == [[-700,-400,100],[-700,0,100],[-800,400,180]]
            assert [pins[1,n][0] for n in range(2)] == [[700,-200,100],[700,200,100]]
        spec = re.search(r'InitWorks\(TEXT\("' + key + r'"\),.*?,(\d+),(\d+),(\d+),(\d+)\);', CAT)
        counts = list(map(int,spec.groups()))
        assert counts == [sum(p['fluid']==fluid and p['s']==side for p in plan['slots'])
                          for fluid in [False,True] for side in [-1,1]], key
        for a,b in combinations(plan['slots'],2):
            if a['yaw']==b['yaw']:
                axis = 'x' if a['yaw']==90 else 'y'
                assert abs(a[axis]-b[axis]) >= 400, (key,a,b)
        for slot in plan['slots']:
            xyz,yaw = pins[int(slot['s']>0),slot['j']]
            pipe = slot['fluid']
            assert pipe == (slot['j']>=counts[int(slot['s']>0)])
            assert (xyz,yaw)==(slot['pin'],slot['yaw'])
            x,y,z=xyz
            assert x%100==y%100==0 and z==(180 if pipe else 100)
            assert slot['trim']==(-14 if pipe else 38)
            if pipe:
                totals['pipes']+=1
                continue
            totals['belts']+=1
            totals['early']+=int(key in early)
            assert x == slot['s']*(plan['length']/2-100) and y%200==0 and abs(y)+150<=plan['width']/2
            for turn in range(4):
                # On an 8 m foundation a straight pole one full tile from
                # the lip must be on a metre grid and point back to the pin.
                px,py=slot['s']*(plan['length']//2+800),slot['y']
                bx,by=x,y
                dx,dy=slot['s'],0
                for _i in range(turn):
                    px,py,bx,by,dx,dy=-py,px,-by,bx,-dy,dx
                assert px%100==py%100==0 and (px-bx,py-by)==(900*dx,900*dy)
                totals['rotations']+=1
        title=re.search(r'InitWorks\(TEXT\("'+key+r'"\),TEXT\("([^"]+)"', CAT)[1]
        connectors=[dict(side='out' if slot['s']>0 else 'in', index=slot['j'],
                         type='pipe' if slot['fluid'] else 'belt',pinCm=slot['pin'],
                         yawDegrees=slot['yaw'],trimCm=slot['trim']) for slot in plan['slots']]
        rows.append(dict(id=key,title=title,body=name,early=key in early,ports=counts,
                         widthCm=plan['width'],lengthCm=plan['length'],connectors=connectors,
                         clearanceCm=boxes,triangles=saved['triangles'],raw=saved['model'],
                         reference=saved['asset'],classic=sha(ART/(name+'.uasset')) if art else None,
                         nativePlacement='untested'))
    assert totals == dict(belts=229,pipes=140,early=60,rotations=916), totals
    print('PASS 78 housing, socket, motion and clearance sets, 14 early machines', dict(totals))
    if art:
        assert len(list((ROOT/'Content').rglob('*.uasset')))==4179
        print('PASS 78 Highwater meshes and material paths, 4179 editable assets')
    return rows


def studies():
    trees = re.findall(r'GetMutableDefault<(UHWTree\d+)>\(\)->Layout\((.+?)\)\)\{UE_LOG',CAT)
    assert len(trees)==18
    studies={}
    for tree,body in trees:
        assert f'RegisterResearchTree(TEXT("Highwater"),{tree}::StaticClass())' in CAT
        positions={}
        for cls,x,y,parents in re.findall(r'\{(\w+)::StaticClass\(\), (\d+), (\d+), \{([^}]*)\}\}',body):
            at=(int(x),int(y))
            assert at not in positions and cls not in studies
            positions[at]=cls
            definitions = re.search(r'GetMutableDefault<'+cls+r'>\(\)->Setup\(TEXT\("([^"]+)"\).*?\},\{([^{}]*)\},\{',CAT)
            title,prereqs=definitions.groups()
            needs=set(re.findall(r'(?:BaseHub|UHW)\w+',prereqs))
            studies[cls]=(title,needs,at,re.findall(r'FIntPoint\((\d+),(\d+)\)', parents))
        for cls in positions.values():
            title,needs,at,parents=studies[cls]
            for x,y in parents:
                assert int(y)<at[1] and positions[int(x),int(y)] in needs, (title,needs)
    assert len(studies)==103,len(studies)
    assert studies['UHWStudy01'][1]=={'BaseHub3'}
    assert studies['UHWStudy02'][1]=={'BaseHub5','UHWStudy01'}
    assert studies['UHWTailWater'][1]=={'BaseHub8','UHWPolishWater','UHWStudy05'}
    assert len(studies['UHWDPCPolymer'][1])==14
    for parent,step in [('BaseHub3','Outpost 4 / Assembly line'), ('BaseHub5','Outpost 6 / Heavy rolling')]:
        target = re.search(r'UClass\* '+parent+r'=LoadClass<UObject>\(nullptr,TEXT\("([^"]+)"',CAT)[1]
        assert f'TEXT("{step}"),TEXT("{target}")' in text('ExpeditionSteps.inl')
    research = text('Research.cpp')
    for clause in ['TArray<TStrongObjectPtr<UFGResearchTreeNode>> Pending',
                   'ResearchObjects().Emplace(Node.Get())', 'GetSchematicDisplayName(Parent)',
                   'FString::Join(Names, TEXT(" + "))', 'mHiddenUntilDependenciesMet = false']:
        assert clause in research
    assert 'TMap<FString,TStrongObjectPtr<T>> Library' in text('Works.cpp')
    milestones=set(re.findall(r'Place\((\w+)::StaticClass',text('RiftTiers.inl')))
    for cls,(title,needs,_,_) in studies.items():
        for dep in needs:
            assert dep in studies or dep in milestones or f'UClass* {dep}=' in CAT,(title,dep)
    print('PASS 18 trees, 103 studies, all drawn parents, Diagnostics / Monitor / Heavy rolling, Tailings Recovery, 14 polymer prerequisites')


def outpost_icon():
    png=(ROOT/'Resources/Rift/Outpost.png').read_bytes()
    assert png[:8]==b'\x89PNG\r\n\x1a\n'
    offset=8
    compressed=bytearray()
    while offset<len(png):
        length,kind=struct.unpack_from('>I4s',png,offset)
        data=png[offset+8:offset+8+length]
        assert zlib.crc32(kind+data)==struct.unpack_from('>I',png,offset+8+length)[0]
        if kind==b'IHDR':
            assert struct.unpack('>IIBBBBB',data)==(512,512,8,6,0,0,0)
        if kind==b'IDAT':
            compressed.extend(data)
        offset+=12+length
    assert kind==b'IEND' and offset==len(png)
    # The rig renderer emits unfiltered RGBA rows. A clipped or blank render fails.
    rows=zlib.decompress(compressed)
    stride=1+512*4
    assert len(rows)==stride*512 and not any(rows[::stride])
    solid=0
    for y in range(512):
        alpha=rows[y*stride+4:(y+1)*stride:4]
        assert not any(alpha[:6]+alpha[-6:])
        if y<6 or y>=506:
            assert not any(alpha)
        solid+=sum(a>=128 for a in alpha)
    assert .20<solid/512**2<.80
    descriptor=text('Works.cpp').split('void UHWBuilding::Setup(',1)[1].split('void UHWPlan::Setup(',1)[0]
    assert 'HWRiftArtwork::Outpost()' in descriptor
    assert 'mSmallIcon=mPersistentBigIcon=Icon?' in descriptor and 'Desc_TradingPost' not in descriptor
    assert 'Load(TEXT("Outpost.png"))' in text('Research.cpp')
    print('PASS Outpost PNG, transparency, silhouette, both descriptor icons and packaged filename')


def other():
    outpost_icon()
    assert sha(ART/'M_HWStrata.uasset')==sha(ROOT/'Reference/Repair-Verified/Modules/Overtime/Content/Works/M_HWStrata.uasset')
    config=(ROOT/'BuildTools/Art/Config/DefaultEngine.ini').read_text()
    for shader in ('PCD3D_SM5','PCD3D_SM6','SF_VULKAN_SM5','SF_VULKAN_SM6'):
        assert shader in config
    lines=re.findall(r'TEXT\("(Exp3[34])"\).*?, ([\d.]+)f',text('ExpeditionVoice.inl'))
    assert [key for key,_ in lines]==['Exp33','Exp34']
    for key,duration in lines:
        with wave.open(str(ROOT/'Resources/Voice'/(key+'.wav'))) as wav:
            assert (wav.getnchannels(),wav.getsampwidth(),wav.getframerate())==(1,2,24000)
            seconds=wav.getnframes()/24000
            assert min(abs(seconds-float(duration)-tail) for tail in (0,1))<.005
            print('PASS',key,'24 kHz mono PCM',round(seconds,3),'seconds')
    assert 'ReleaseRiftDisplay();' in text('Expedition.cpp') and 'ReleaseRiftDisplay();' in text('Station.cpp')
    print('PASS strata digest, target shader config and Rift teardown call sites')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--before-resave',action='store_true')
    parser.add_argument('--report',type=Path)
    args=parser.parse_args()
    if not __debug__:
        raise RuntimeError('Run without -O')
    other()
    studies()
    rows=grid(not args.before_resave)
    if args.report:
        args.report.write_text(json.dumps(rows,indent=2))
