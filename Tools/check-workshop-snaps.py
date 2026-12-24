"""Check exported dock transforms and the workshop clearance contract, in cm."""
from math import cos, sin, radians, dist
from pathlib import Path
import re

private = Path(__file__).resolve().parents[1] / 'Source/Highwater/Private'
station = (private / 'Station.cpp').read_text()
works = (private / 'Works.cpp').read_text()
source = station.split('static const HWInduction::FRow* HWWorkshopSeat', 1)[1].split('#include', 1)[0]
assert 'SiteStage' not in source and 'Bays(int){return 12;}' in station
assert 'IgnoredActors.Add(*It)' in source and 'Super::GetIgnoredClearanceActors' in source
assert 'AHWFieldStand::StaticClass()' in source
assert 'Add(-99,-99,1,99,99,H)' in works
assert 'AHWFieldStand::HasFreeDrive' in (private / 'FieldStand.cpp').read_text()
# These pads have a dedicated Build Gun target even on recovered foundations.
assert 'Pad->SetupAttachment(DeckFrame)' in station and 'Pad->RegisterComponent()' in station
assert 'AHWOutpostPreview::GetIgnoredClearanceActors' in source
assert 'HWWorkshopSeat(At,1.,1.)' in source
assert 'SetBuiltWithRecipe(UHWPlaceOutpost::StaticClass())' in station
assert 'RM->RemoveAvailableRecipes({Recipe})' not in works.split('void UHighwaterWorld::MaintainOutpostMenu()',1)[1].split('\n}',1)[0]
assert works.count('!Site->Book->NeedsOutpost()') == 2
assert 'Site->Book->Expedition=FMath::Max(1,Site->Book->Expedition)' in works
assert 'UPROPERTY(SaveGame) bool bOutpostPacked=false;' in (private/'Works.h').read_text()
assert 'Ledger->bOutpostPacked=true;' in (private/'Expedition.cpp').read_text()

hit, seat = [tuple(map(float, pair)) for pair in re.findall(
    r'HWWorkshopSeat\((?:Deck.InverseTransformPosition\(Hit.ImpactPoint\)|Local),([.\d]+),([.\d]+)\)', source)]
split, near, far = map(float, re.search(r'R->Index<(\d+)\?(-?[.\d]+):(-?[.\d]+)', source).groups())
assert 'R->Z+7.' in source and 'R.Z+7.' in source
stages = [{} for _ in range(9)]
for row in (private / 'RiftParts.inl').read_text().splitlines():
    if 'ERiftRig::Bay,' not in row:
        continue
    stage, _, i, _, x, y, z, *_ = row.strip('{}, ').split(', ')
    stages[int(stage)][int(i)] = float(x), float(y), float(z)+7
docks = stages[0]
assert set(docks) == set(range(12)) and all(s == docks for s in stages)

def rotate(x, y, angle):
    c, s = cos(radians(angle)), sin(radians(angle))
    return c*x-s*y, s*x+c*y

def matches(point, tolerance):
    x, y, z = point
    return [i for i,(a,b,c) in docks.items()
            if max(abs(a-x),abs(b-y)) <= tolerance[0] and abs(c-z) <= tolerance[1]]

for yaw in range(0, 360, 5):
    for i, (x,y,z) in docks.items():
        # Independent world-to-deck round trip at a distant Outpost.
        for dx,dy,dz in [(0,0,0),(-134,134,9),(134,-134,-7)]:
            a,b = rotate(x+dx,y+dy,yaw)
            world = a+123456,b-234567,z+dz+190
            point = *rotate(world[0]-123456,world[1]+234567,-yaw),world[2]-190
            assert matches(point,hit) == [i]
            assert matches(point,seat) == ([i] if dx == 0 else [])
        assert matches((x+10,y,z),seat) == [] and matches((x,y,z+10),seat) == []
        assert matches((x+137,y,z),hit) == []
        # Local -Y points from the face to the central aisle, even after rotation.
        aisle = (x+docks[(i+6)%12][0])/2
        facing = rotate(0,-1,yaw+(near if i<split else far))
        assert dist(facing,rotate(1 if aisle>x else -1,0,yaw)) < 1e-6
        # A second occupied 198 cm clearance box collides only on the same seat.
        assert [j for j,(a,b,_) in docks.items() if max(abs(x-a),abs(y-b)) < 198] == [i]
print('12 workshop seats, 9 Rift layouts, 72 headings: snap, facing and clearance geometry passed')
