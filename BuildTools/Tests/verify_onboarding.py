"""Check the sanitized Classic follow-up runs without starting a game or audio device."""
import argparse
import hashlib
import json
import re
from datetime import datetime
from pathlib import Path


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def session(folder, name):
    run=json.loads((folder/(name+'.json')).read_text(encoding='utf8'))
    check(run['run']==name and run['confirmedMod'] and run['moduleChecked'], name+' module')
    check(run['api']=='dx12' and run['rhi']==[['D3D12','SM6']], name+' RHI')
    check(run['status']=='exited' and run['exitCode']==0 and run['privateProcessExited'], name+' exit')
    for key in ('wwiseDisabled','unrealAudioDisabled','profileInCommand','appIdChecked'):
        check(run[key], name+' '+key)
    for key in ('missingFlags','gameCrash','visibleWindowObserved','remainingGameProcesses','restartRequested'):
        check(not run[key], name+' '+key)
    for filename,digest in run['frames'].items():
        check(Path(filename).name==filename and filename.startswith(name+'-'), 'unexpected screenshot')
        check(hashlib.sha256((folder/'Frames'/filename).read_bytes()).hexdigest()==digest, filename)
    return run


def timing(events,trigger,cue):
    def when(fragment):
        line=next(entry for entry in events if fragment in entry)
        return datetime.strptime(line[:23],'%Y.%m.%d-%H.%M.%S:%f')
    delta=(when('cue='+cue+' caption=1')-when(trigger)).total_seconds()
    # The diagnostic driver samples once per second. It never plays audio.
    check(0<=delta<3, f'{cue} late or before its trigger ({delta}s)')
    print(f'PASS {cue} caption observed {delta:.3f}s after {trigger}')


def verify(folder):
    skip=session(folder,'VoiceSkip')
    check(skip['skipRequested'], 'missing skipped tutorial case')
    log='\n'.join(skip['events'])
    check('suppressed 2 vanilla messages, retained 0' in log, 'mixed vanilla batch')
    check('QA skipped batch count=2 completed=1 active=0 pending=0 queued=0' in log,'post-tutorial state')
    check('QA skipped cue=Exp35 caption=1 active=0 pending=0 queued=0' in log,'Overtime radio')
    print('PASS skipped onboarding and diagnostic ADA / alien message pair')
    run=session(folder,'PodHandoff')
    events=run['events']
    log='\n'.join(events)
    check(run['pod'] and not run['skipRequested'] and not run['probe'],'normal pod required')
    check(log.count('replacing MSG_Onboarding_Landing')==1,'landing replacement')
    check('drop pod event=1 intro captions retired=1' in log,'cinematic presentation still active')
    check('QA pod ready=1' in log and 'OS_BuildHub' in log and 'OS_HubUpgrade2' in log,'progression')
    check('QA Outpost art px=512x512 small=1 large=1 kitDistinct=1' in log,'Outpost icon')
    check('QA skip vanilla' not in log and not run['voiceWarnings'],'manual skip or native playback')
    samples=[s for s in events if 'QA voice t=' in s]
    check(len(samples)>=50 and all('active=0 pending=0 queued=0' in s for s in samples),'queue conflict')
    cues=re.findall(r'QA voice t=\d+ cue=(Exp\d+) caption=1',log)
    check(list(dict.fromkeys(cues))==['Exp33','Exp34','Exp0','Exp28'],'unexpected caption order')
    for trigger,key in [('queuing Exp33','Exp33'),('Outpost kit available=1','Exp34'),
                        ('Outpost tier 0 order 1','Exp0'),('OS_HubUpgrade2','Exp28')]:
        timing(events,trigger,key)
    for frame in ('Landing','Kit','BuildGun','Deployed','Upgrade'):
        check(f'PodHandoff-{frame}.png' in run['frames'],frame+' evidence missing')
    print('PASS landing signal, caption sequence, both icon references and screenshot hashes')
    release=session(folder,'CleanDesk')
    check(any('RiftDeskCheck elevator before=0 after=1 story=1 hardware=1' in s
              for s in release['events']), 'Rift desk did not advance')
    package=json.loads((folder/'package.json').read_text())
    dll=package['files']['Windows/Binaries/Win64/FactoryGameSteam-Highwater-Win64-Shipping.dll']
    check(release['flavor']=='Release' and release['dll'].lower()==dll,'wrong release DLL')
    check(run['dll']!=release['dll'] and skip['dll']!=release['dll'],'QA build in package')
    print('PASS packaged Steam module and Rift commissioning in isolated DX12 client')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('evidence',type=Path)
    verify(parser.parse_args().evidence)
