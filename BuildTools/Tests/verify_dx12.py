"""Check sanitized Classic runtime evidence. These checks never launch the game."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(folder, name):
    data = json.loads((folder / (name + '.json')).read_text(encoding='utf8'))
    require(data['run'] == name and data['confirmedMod'] and data['moduleChecked'], name + ' module')
    require(data['rhi'] == [['D3D12', 'SM6']] and data['api'] == 'dx12', name + ' renderer')
    require(data['profileInCommand'] and not data['missingFlags'] and not data['restartRequested']
            and not data['visibleWindowObserved'] and data['wwiseDisabled']
            and data['unrealAudioDisabled'], name + ' isolation')
    require(not data['gameCrash'] and data['orderlyExit'] and data['privateProcessExited'], name + ' exit')
    require(not data['analysis']['rejectedRecipes'] and not data['analysis']['clearedRecipes'],
            name + ' recipe lost on load')
    return data, '\n'.join(line for _, line in data['evidence'])


def check(folder):
    for name, transition in [('SessionB', 'LoadSaveFile'), ('SessionNew', 'CreateNewGame')]:
        data, log = read(folder, name)
        events = data['analysis']['events']
        require('QA invoking ' + transition in log and 'QA in-world ' + transition in log
                and log.count('QA world Persistent_Level') == 2 and 'QA back at menu' in log
                and len(events['session']) >= 2, name + ' travel')
        if name == 'SessionB':
            require(len(events['load']) == 2 and log.count('queuing Exp33') == 1, name + ' restore')
    print('PASS menu and in-world travel with save, reload, new game and return')

    data, log = read(folder, 'LongKit')
    times = data['analysis']['intervalsSeconds']
    require(times['submit to shutdown'] >= 600 and 'submit to fallback' in times,
            'Insufficient native message observation or no fallback')
    require(log.count('QA manual save result=1') == 2 and 'QA field drill recipe=HWDrillSiderite' in log,
            'Missing manual saves or drill')
    for index in [2, 0]:
        slot = 'Classic826PodDX_autosave_' + str(index) + '.sav'
        counts = next(s['tokenCounts'] for s in data['saves'] if s['file'] == slot)
        for token in ['bLandingAnnounced', 'bKitAnnounced', 'Exp34', 'HWFieldDrill',
                      '/Script/Highwater.Default__HWKitMessage']:
            require(counts[token] > 0, slot + ' missing ' + token)
    print('PASS muted fallback and stable message reference in both autosaves')

    landing, timeline = read(folder, 'FreshLanding')
    sequence = landing['analysis']['events']
    require(not landing['onboardingSkipRequested'] and not landing['probe']
            and 'step=OS_PlanetFall' in timeline, 'Need the default unskipped intro')
    require(len(sequence['replace']) == len(sequence['release']) == len(sequence['queue33']) == 1
            and sequence['replace'][0] < sequence['release'][0] <= sequence['queue33'][0],
            'Landing message replacement and tutorial order')
    require('QA pod ready=1 refund=1' in timeline and 'Outpost kit available=1 fallback=0' in timeline
            and re.search(r'flags=1/0 kit=0 inbox=0 notice=1 .*active=0 pending=0 queued=0', timeline)
            and re.search(r'flags=1/1 kit=1 inbox=0 notice=1 .*active=0 pending=0 queued=0', timeline),
            'Landing or kit caption missing from an idle message queue')
    print('PASS unskipped landing, single replacement, caption order and kit salvage with audio off')

    for name in ['LongKit', 'Grid']:
        _, log = read(folder, name)
        cycles = re.findall(r'replace cycle=(\d+) live=1 used=2 total=8 pending=0/0', log)
        require(list(map(int, cycles)) == list(range(24)), name + ' drive accounting')
        for recipe in ('Outpost', 'FieldPress'):
            require(re.search('QA place HWPlace' + recipe + ' .*allowed=0 checkOnly=1', log),
                    name + ' duplicate ' + recipe)
    print('PASS initial placement and 23 workshop replacements in both biomes')

    old = json.loads((folder / 'KitReload.json').read_text(encoding='utf8'))
    updated, log = read(folder, 'DrillsB')
    source = json.loads((folder / 'KitWorks.json').read_text(encoding='utf8'))
    original_sha = next(s['sha256'] for s in source['saves'] if s['file'] == 'Classic826Works.sav')
    # Both clients wrote a new copy to their own slot after observing the restored job.
    for sample in (old, updated):
        require(sample['loadSlot'] == 'Classic826Works' and sample['copiedFromRun'] == 'KitWorks'
                and sample['sourceSaveSha256'] == original_sha and sample['loadedSave'],
                sample['run'] + ' mismatched recipe test input')
    require('HWDrillSiderite' in old['analysis']['clearedRecipes'] and
            'HWPlaceFieldDrill' in old['analysis']['rejectedRecipes'] and
            'tray t=8 plan=HWDrillSiderite filter=HWPartSiderite contents=HWPartSiderite count=27 '
            in log, 'Recipe loss comparison')
    print('PASS matched save input, reproduction of cleared recipe, restored job with 27 siderite')
    require('lessons=0 iron=1 copper=0 chalk=0 coal=0 miner=0' in log and
            'lessons=6 iron=1 copper=1 chalk=1 coal=0 miner=1' in log, 'Drill unlocks')
    require(len(set(re.findall(r'powered miner snap=1 delta=0\.000 yaw=([-\d.]+)', log))) == 6,
            'Powered Miner socket or yaw')
    _, reload_log = read(folder, 'HudA')
    for ore in ['Marl', 'Chalcopyrite', 'Siderite']:
        pattern = r'tray t=(\d+) plan=HWDrill{0} filter=HWPart{0} contents=HWPart{0} count=(\d+) power=1 standby=(\d)'.format(ore)
        rows = {int(t): (int(amount), int(paused)) for t, amount, paused in re.findall(pattern, log)}
        require(rows[33][0] == rows[42][0] < rows[53][0] and rows[42][1] and not rows[53][1],
                ore + ' standby')
        require(re.search(pattern, reload_log), ore + ' load')
    print('PASS ore filters, inventories, standby, restart, reload and six powered miner rotations')

    _, first = read(folder, 'StudiesB')
    _, restored = read(folder, 'GridB')
    for study in ['HWStudy01', 'HWStudy02', 'HWTailWater', 'HWDPCPolymer']:
        require('research begin ' + study + ' gate=1 payable=1 can=1 active=1' in first and
                'research claim ' + study + ' complete=1 purchased=1' in first, study)
    for gate in ['0000', '1000', '1100', '1110', '1111']:
        require('gates=' + gate in first, 'Missing research gate ' + gate)
    require('supplied 13/14' in first and 'purchased=1111' in restored and
            restored.count('widgets=1 active=BPW_MAM_C') >= 2, 'MAM restore')
    require('coal=1 coke=1' in restored and
            restored.count('interaction count=1 active=Widget_Manufacturing_C') == 2, 'Boiler UI')
    print('PASS four research claims and reload, MAM and boiler reopen')

    cold, _ = read(folder, 'HudA')
    warm, _ = read(folder, 'HudWarm')
    require(warm['copiedPipelineCache'] and len(warm['pipelineCacheEntries']) >
            len(cold['pipelineCacheEntries']), 'No private user cache loaded')
    paid, activity = read(folder, 'GridC')
    require('selectable=1 costs=3 gate=1' in activity and 'parts=3 paid=1' in activity
            and 'QA HUD t=25 active=None purchased=1' in activity
            and 'QA HUD t=180 active=None purchased=1' in activity, 'Milestone purchase or reset')
    for run in (cold, warm, paid):
        require(run['analysis']['possibleHudWarnings'] == 0, run['run'] + ' HUD warnings')
    print('PASS three-cost milestone, cleared target, cache reuse and warning counts')

    _, grid = read(folder, 'GridE')
    layout = json.loads((folder.parent / 'grid-check.json').read_text(encoding='utf8'))
    early = [row for row in layout if row['early']]
    require(len(early) == 14, 'Early machine list')
    for row in early:
        recipe = 'HWPlace' + row['id']
        require('QA grid ' + recipe + ' base=Build_Foundation_8x1_01_C snap=0 ready=1 '
                'fault=none delta=0.00/0.00/0.00 ' in grid, recipe + ' foundation or placement')
        measured = {key: [float(x) for x in values.split()] for key, values in
                    re.findall('QA pin ' + recipe + r' (\w+) ([-\d. ]+)', grid)}
        require(len(measured) == len(row['connectors']), recipe + ' connector count')
        for slot in row['connectors']:
            kind = 'Pipe' if slot['type'] == 'pipe' else 'FactoryConnection'
            direction = 'Input' if slot['side'] == 'in' else 'Output'
            actual = measured[kind + direction + str(slot['index'] + 1)]
            expected = [*slot['pinCm'], math.cos(math.radians(slot['yawDegrees']))]
            require(len(actual) == 4 and all(abs(a-b) <= .01 for a, b in zip(actual, expected)),
                    recipe + ' connector transform')
    require('QA kiln refund stacks=5' in grid and
            'QA overlapping mill ready=0 disqualifiers=1 first=FGCDIdenticalOverlappingBuildable'
            in grid, 'Kiln refund or duplicate mill')
    for item in ['ConveyorBeltMk3', 'Pipeline']:
        require(re.search(r'QA link Recipe_' + item + r'_C snaps=1/1 ready=1 done=1 built=Build_'
                          + item + r'_C_\d+ connected=1/1', grid), item + ' construction')
    print('PASS 14 native previews, ports, mill overlap, connected Mk.3 belt and pipe, kiln refund')

    package = json.loads((folder / 'package.json').read_text(encoding='utf8'))
    steam = package['files']['Windows/Binaries/Win64/FactoryGameSteam-Highwater-Win64-Shipping.dll']
    for name, source in [('ReleaseDesk', None), ('ReleaseKit', 'FreshLanding'),
                         ('ReleaseReload', 'LongKit')]:
        data, log = read(folder, name)
        require(data['flavor'] == 'Release' and data['dll'].lower() == steam.lower()
                and not any(d.startswith('QA') for d in data['diagnostics']), name + ' DLL')
        require('HighwaterCheck orders=5 errors=0' in log and 'stale=0 strata=10' in log
                and 'RiftDeskCheck selectable industrial branches=5' in log, name + ' startup')
        if source:
            original, _ = read(folder, source)
            slot = data['loadSlot'] + '.sav'
            saved = {item['file']: item['sha256'] for item in original['saves']}
            require(data['loadedSave'] and any(s['file'] == slot and s['sha256'] == saved[slot]
                    for s in data['saves']), name + ' input save')
        # The gallery creates a new virtual origin, unsuitable for an existing Outpost.
        if name != 'ReleaseReload':
            require('stack 1 BPW_Hub_C' in log and 'stack 1 BPW_SpaceElevator_C' in log,
                    name + ' terminal interaction')
        if name == 'ReleaseDesk':
            require('elevator before=0 after=1 story=1 hardware=1' in log, 'Rift receipt')
        if name == 'ReleaseKit':
            for index in range(15):
                frame = f'ReleaseKit-Forge{index:02}.png'
                digest = hashlib.sha256((folder / 'Frames' / frame).read_bytes()).hexdigest()
                require(digest == data['frames'][frame], frame)
    print('PASS signed Steam DLL, two save restores, fresh gallery terminals and 15 Rift frames')

    rebuilt, teardown = read(folder, 'SiteB')
    require('QA site panel t=16 count=1 active=BPW_Hub_C' in teardown
            and 'QA site refund=1 children=2' in teardown
            and 'QA site t=30 platforms=1 live=0 packed=1 display=0 parts=0 rig=1' in teardown
            and 'QA site t=34 platforms=0 live=0 packed=1 display=0 parts=0 rig=1 desk=0 old=0'
            in teardown, 'Original site and rig teardown')
    restored_site = 'platforms=1 live=1 packed=0 display=1 parts=73 rig=1'
    require('QA site t=40 ' + restored_site in teardown and 'QA manual save result=1' in teardown
            and 'QA site panel t=47 count=1 active=BPW_SpaceElevator_C' in teardown,
            'Rebuilt site or elevator unavailable')
    reload, after = read(folder, 'SiteReload')
    slot = next(s['sha256'] for s in rebuilt['saves'] if s['file'] == 'Classic826Site.sav')
    require(reload['loadedSave'] and reload['sourceSaveSha256'] == slot
            and any(s['sha256'] == slot for s in reload['saves'])
            and 'QA site t=10 ' + restored_site in after
            and 'QA site panel t=16 count=1 active=BPW_Hub_C' in after
            and 'QA site panel t=27 count=1 active=BPW_SpaceElevator_C' in after,
            'Rebuilt Outpost reload and interaction')
    print('PASS Rift teardown, single rebuilt platform, restored display and both native panels')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('evidence', type=Path)
    check(parser.parse_args().evidence)
