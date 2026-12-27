"""Check measured Windows process audio and the matching Classic pod logs."""
import argparse
import hashlib
import json
import wave
from pathlib import Path


def check(ok, description):
    if not ok:
        raise ValueError(description)


def verify(root):
    def read(name):
        return json.loads((root / (name + '.json')).read_text(encoding='utf-8'))

    package = read('package')
    dll = package['files']['Windows/Binaries/Win64/FactoryGameSteam-Highwater-Win64-Shipping.dll']
    before = read('Descent-transition')['priorSpeechWindow']['rmsDbfs']
    check(before > -40, 'missing audible baseline')
    for name, expected in [('ExitCue', ['Exp33', 'Exp34', 'Exp0', 'Exp28']),
                           ('SignedLanding', ['Exp33'])]:
        test = read(name)
        run = test['runInfo']
        script = (root / (name + '.log')).read_text(encoding='utf-8')
        handoff = read(name + '-transition')
        check(run['moduleChecked'] and run['api'] == 'dx12' and run['appIdChecked'], name)
        check(run['privateProcessExited'] and not run['remainingGameProcesses']
              and not run['visibleWindowObserved'] and run['captureExit'] == 0, name + ' isolation')
        check('Wwise SoundEngine successfully initialized' in script
              and 'FMixerPlatformXAudio2::StartAudioStream' in script, name + ' output')
        check('OS_EquipXenoZapper' in script and 'replacing MSG_Onboarding_Landing' in script,
              name + ' landing acknowledgement')
        check('intro captions retired=1 fadeMs=300' in script, name + ' early subtitle removal')
        check(handoff['exitLead'] > 2.3, name + ' pod sound ended too late')
        prior = handoff['priorSpeechWindow']['rmsDbfs']
        check(prior < before - 14 and handoff['beforeOvertime']['rmsDbfs'] < -42,
              name + ' unexpected energy in vanilla dialogue window')
        check(0 < test['peak'] < 32767, name + ' missing audio or clipping')
        check([item['name'] for item in test['events']] == expected, name + ' playback order')
        # Use the packaged client for the final word-level transition check.
        # The earlier diagnostic run drives the three subsequent gameplay actions.
        measured = test['events'][1:] if name == 'ExitCue' else test['events']
        for event in measured:
            cue = event['name']
            blocks = event['blocks']
            check(blocks[0]['from'] <= 0.5 and blocks[-1]['from'] >= event['durationSec'] - 2.5,
                  cue + ' incomplete voice reference')
            check(event['minimumBlockCorrelation'] > 0.80 and not event['peakHits'],
                  cue + ' source mismatch or clipping')
            clip = f'{name}-{cue}.wav'
            check(hashlib.sha256((root / clip).read_bytes()).hexdigest() == test['clipHashes'][clip], clip)
            with wave.open(str(root / clip)) as stream:
                check(stream.getframerate() == 48000 and stream.getnchannels() == 2
                      and stream.getnframes() >= 48000 * event['durationSec'], clip + ' format')
        if name == 'ExitCue':
            check(run['flavor'] == 'QA' and run['dll'].lower() != dll.lower()
                  and run.get('exitCode') == 0, 'diagnostic run')
            samples = [s for s in script.splitlines() if 'QA voice t=' in s]
            check(len(samples) >= 50 and all('active=0 pending=0 queued=0' in s for s in samples),
                  'native radio interference')
            check('QA pod ready=1' in script and 'OS_HubUpgrade2' in script
                  and 'QA alien batch' in script, 'pod, first lesson or alien challenge missing')
        else:
            check(run['flavor'] == 'Release' and run['dll'].lower() == dll.lower()
                  and 'QA private driver' not in script, 'signed module')
            check(2.3 < handoff['exitLead'] < 5, 'cinematic faded outside closing pause')
        print(f'PASS {name} landing window {prior:.1f} dBFS vs {before:.1f} before repair, '
              f'{len(measured)} measured Overtime cue(s), no clipping')
    print('Review the transition audio by ear as well. Energy and correlation cannot identify every speaker.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('evidence', type=Path)
    verify(parser.parse_args().evidence)
