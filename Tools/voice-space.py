"""Render matched mono dialogue auditions without modifying the dry masters."""
from array import array
from pathlib import Path
from math import exp, sqrt, log
from concurrent.futures import ProcessPoolExecutor
import wave, sys

root = Path(__file__).resolve().parents[1]
rate = 24000
presets = {
    # early reflections in ms, pre-delay, RT60, diffuse level, low pass
    'A-Intercom': ([(14,.13),(23,-.08),(37,.072),(58,.05)], 20, .39, .125, .64),
    'B-Operations': ([(23,.14),(41,.11),(66,-.09),(92,.09)], 36, .86, .245, .51),
    'C-Relay': ([(19,.10),(51,-.08),(122,.265),(244,.118),(366,.052)], 47, 1.23, .285, .42),
}

def render(src, dst, profile):
    taps, predelay, tail, level, damping = presets[profile]
    with wave.open(str(src)) as w:
        assert (w.getframerate(),w.getsampwidth(),w.getnchannels()) == (rate,2,1)
        dry = array('h',w.readframes(w.getnframes()))
    n = len(dry) + int(rate*(tail+.14))
    out = list(dry)+[0.]*(n-len(dry))
    # Band-limit only the reflections so consonants stay clear in the direct signal.
    wet = [0.]*n
    lo = hi = 0.
    for i,x in enumerate(dry):
        lo += damping*(x-lo)
        hi += .043*(lo-hi)
        wet[i] = lo-hi
    for delay,gain in taps:
        offset = round(rate*delay/1000)
        for j in range(len(dry)):
            out[j+offset] += gain*wet[j]
    # Parallel damped combs and short all-pass diffusers.
    room = [0.]*n
    for k,d in enumerate((659,787,907,1013,1129,1229,1327,1453)):
        feedback = exp(log(.001)*d/(rate*tail))
        buf = [0.]*d
        filt = 0.
        gain = (-1 if k%2 else 1)*sqrt((1-feedback**2)/8)
        for i in range(n):
            j = i%d
            y = buf[j]
            filt += .68*(y-filt)
            buf[j] = wet[i]+feedback*filt
            room[i] += gain*y
    for d in (337,239,113,79):
        buf = [0.]*d
        for i,x in enumerate(room):
            j = i%d
            y = buf[j]-.57*x
            buf[j] = x+.57*y
            room[i] = y
    shift = int(rate*predelay/1000)
    for i in range(shift,n):
        out[i] += level*room[i-shift]
    gain = min(sqrt(sum(x*x for x in dry)/sum(x*x for x in out)),30000/max(map(abs,out)))
    if dst is None:
        return [gain*x for x in out]
    with wave.open(str(dst),'wb') as w:
        w.setparams((1,2,rate,0,'NONE',''))
        w.writeframes(array('h',(round(gain*x) for x in out)).tobytes())
    print(profile,round(n/rate,2),round(gain*max(map(abs,out))))

def write_pcm(dst, data):
    with wave.open(str(dst),'wb') as w:
        w.setparams((1,2,rate,0,'NONE',''))
        w.writeframes(array('h',(round(x) for x in data)).tobytes())

def finish(src):
    from itertools import zip_longest
    a,b = (render(src,None,name) for name in ('A-Intercom','B-Operations'))
    mixed = [(x+y)*.5 for x,y in zip_longest(a,b,fillvalue=0.)]
    write_pcm(root.parents[1]/'tmp/OvertimeRadio'/src.name,mixed)

if __name__ == '__main__' and '--all' in sys.argv:
    (root.parents[1]/'tmp/OvertimeRadio').mkdir(exist_ok=True)
    with ProcessPoolExecutor(max_workers=3) as pool:
        print(len(list(pool.map(finish,sorted((root/'Resources/Voice').glob('*.wav'))))),'voices mixed')
elif __name__ == '__main__':
    dest = root.parents[1]/'output/Outpost/ADA'
    dest.mkdir(parents=True,exist_ok=True)
    for name in presets:
        render(root/'Resources/Voice/Exp33.wav',dest/(name+'.wav'),name)
