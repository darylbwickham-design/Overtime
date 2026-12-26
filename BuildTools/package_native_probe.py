"""Package the Steam native ADA prototype as an overlay for Overtime 8.2.5."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json
import wave


source = Path(__file__).resolve().parents[1]
workspace = source.parents[1]
baseline = workspace / 'tmp/ot825test/Distribution/Overtime-8.2.5-Windows.zip'
binary_name = 'FactoryGameSteam-Highwater-Win64-Shipping.dll'
binary = workspace / 'tmp/ot826sdk/Mods/Highwater/Binaries/Win64' / binary_name
dest = workspace / 'output/Overtime-8.2.6-native-ada-probe-Steam-overlay.zip'
descriptor = source / 'Highwater.uplugin'
recording = source / 'Resources/Voice/Exp34.wav'
changes = {
    'Windows/Highwater.uplugin': descriptor,
    'Windows/Resources/Voice/Exp34.wav': recording,
    'Windows/Binaries/Win64/' + binary_name: binary,
}

if binary.stat().st_mtime < max(p.stat().st_mtime for p in [recording, *source.glob('Source/**/*.*')]):
    raise ValueError('The Steam binary predates the prototype source or recording')

with wave.open(str(recording)) as audio:
    assert (audio.getnchannels(), audio.getsampwidth(), audio.getframerate()) == (1, 2, 24000)
    assert abs(audio.getnframes()/24000 - 9.35979) < .005

temporary = dest.with_suffix('.partial')
with ZipFile(baseline) as original, ZipFile(temporary, 'w', compression=ZIP_DEFLATED) as result:
    assert json.loads(original.read('Windows/Highwater.uplugin'))['SemVersion'] == '8.2.5'
    assert changes.keys() <= set(original.namelist())
    for name, file in changes.items():
        result.write(file, name)
    result.write(source / 'CHANGELOG-826-PROTOTYPE.md', 'Windows/CHANGELOG-826-PROTOTYPE.md')

with ZipFile(temporary) as checked:
    assert checked.testzip() is None
    assert json.loads(checked.read('Windows/Highwater.uplugin'))['SemVersion'] == '8.2.6'
    assert len(checked.namelist()) == len(set(checked.namelist()))
temporary.replace(dest)
print(dest)
