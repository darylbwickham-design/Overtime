"""Verify Google's PCM output and write deterministic cue metadata without opening an audio device."""
import hashlib,math,json,sys,wave
from array import array
from pathlib import Path
base=Path(__file__).resolve().parents[1]
lines=json.loads((base/'Design/radio.json').read_text(encoding='utf-8'))
expected={s['id'] for s in json.loads((base/'Design/campaign.json').read_text(encoding='utf-8'))['schematics']}
expected|={f'{kind}{i}' for i in range(1,6) for kind in ('Trial','Order')}
assert expected==lines.keys()
meta={}
for key,phrases in lines.items():
    source=base/'Resources/Voice'/f'{key}.wav'
    raw=source.read_bytes()
    with wave.open(str(source),'rb') as clip:
        assert (clip.getnchannels(),clip.getframerate(),clip.getsampwidth(),clip.getcomptype())==(1,24000,2,'NONE')
        pcm=array('h',clip.readframes(clip.getnframes()))
    maximum=max(abs(x) for x in pcm)
    rms=math.sqrt(sum(float(x*x) for x in pcm)/len(pcm))
    assert 1000<maximum<32767 and rms>100 and 48000<len(pcm)<480000,(key,maximum,rms)
    assert all(ord(c)<128 for c in ''.join(phrases))
    meta[key]=dict(seconds=round(len(pcm)/24000,4),sha256=hashlib.sha256(raw).hexdigest(),peak=round(20*math.log10(maximum/32768),1),rms=round(20*math.log10(rms/32768),1))
assert len({entry['sha256'] for entry in meta.values()})==len(lines)
assert {s.stem for s in (base/'Resources/Voice').glob('*.wav')}==expected
(base/'Design/audio.json').write_text(json.dumps(meta,indent=2)+'\n')
print(len(lines),'distinct 24kHz mono speech cues,',round(sum(m['seconds'] for m in meta.values()),1),'s, peak',max(m['peak'] for m in meta.values()),'dBFS')
