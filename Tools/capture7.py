"""Encode only closed, inventory-verified camera takes. No player files needed."""
from pathlib import Path
import sys,re,subprocess,json,time,hashlib
root=Path('D:/HighwaterQA-700')
dest=Path('D:/Highwater/Highwater-7.0.0/Media')
here=Path(__file__).resolve().parent.parent
d=json.loads((here/'Design/campaign.json').read_text(encoding='utf8'))
ffdir=Path('C:/Program Files/Tracktion/Waveform 13')
shots=dest/'Screenshots';movies=dest/'Clips'
for folder in (shots,movies):folder.mkdir(exist_ok=True,parents=True)
def run(*args):
 subprocess.run([str(ffdir/'ffmpeg.exe'),'-nostdin','-loglevel','error','-y',*map(str,args)],check=True,creationflags=subprocess.CREATE_NO_WINDOW)
def probe(f):
 return json.loads(subprocess.check_output([str(ffdir/'ffprobe.exe'),'-v','error','-show_streams','-of','json',str(f)],creationflags=subprocess.CREATE_NO_WINDOW))['streams']
def still(src,n,out):
 run('-f','rawvideo','-pix_fmt','bgr24','-video_size','1920x1080','-skip_initial_bytes',n*1920*1080*3,'-i',src,'-frames:v','1','-q:v','1','-pix_fmt','yuvj444p','-threads','2',out)
def title(x):return re.sub(r'[^A-Za-z0-9 .-]+',' ',x).strip()
run_id=sys.argv[1]
wide='Wide' in run_id
log=here.parents[1]/'tmp/HWLogs'/(run_id+'-stdout.log')
results=[];start=time.time()
for i,b in enumerate(d['buildings'][:17]):
 tag='%02d'%i; src=root/'HWPlay/Frames'/run_id/(tag+'-'+b['id']+'.bgr')
 while True:
  data=log.read_text(errors='ignore') if log.exists() else ''
  record=re.search(r'QA film recorded id='+tag+r' model=(\w+) vanilla=None frames=(\d+) high=(\d+) stock=0',data)
  if record:break
  assert time.time()-start<630 and 'Fatal error:' not in data and 'LogHighwater: Error' not in data and 'QA film complete' not in data,tag
  time.sleep(1)
 name,frames,live=record.groups();frames=int(frames)
 assert name==b['id'] and int(live)==frames and src.stat().st_size==frames*1920*1080*3,(tag,name,frames,live,src.stat().st_size)
 key=re.search(r'QA film work id='+tag+r' recipe=HWMake(\w+)',data)[1]
 recipe=next(r for r in d['recipes'] if r['id']==key)
 label='%02d - %s'%(i+1,title(b['title']))
 if wide:
  still(src,frames-2,shots/(label+' - Overview.jpg'));print(label,flush=True);continue
 finish=re.search(r'QA film work id='+tag+r' recipe=HWMake\w+ frame=(\d+) producing=1 progress=[\d.]+ cycle=[\d.]+ wraps=1',data)
 assert finish,(tag,key)
 stop=int(finish[1]);assert abs(stop-recipe['s']*30)<=1
 deliveries=re.findall(r'QA film product id='+tag+r' frame='+str(stop)+r' item=(\w+) stored=(\d+) batch=(\d+)',data)
 assert deliveries and all(int(held)>=int(batch)>0 for item,held,batch in deliveries),(key,deliveries)
 shot=[.45,.57,.71,.73,.63,.47,.56,.48,.60,.56,.66,.51,.44,.54,.72,.62,.77][i]
 still(src,int(stop*shot),shots/(label+' - Detail.jpg'))
 clip=movies/(label+' - '+title(recipe['title'])+'.mp4')
 if not clip.exists():
  run('-f','rawvideo','-pix_fmt','bgr24','-video_size','1920x1080','-framerate','30','-i',src,'-frames:v',stop,'-an','-c:v','libx264','-preset','veryfast','-crf','16','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart','-metadata','title='+b['title']+' - '+recipe['title'],clip)
 stream=probe(clip);assert len(stream)==1 and stream[0]['codec_name']=='h264' and int(stream[0]['nb_frames'])==stop
 results.append((clip,stop))
 print(label,stop,flush=True)
if wide:sys.exit(0)
with (root/'clips.txt').open('w') as files,(root/'chapters.txt').open('w') as meta:
 print(';FFMETADATA1\ntitle=Highwater 7.0.0 - Production cycles',file=meta)
 total=0
 for file,n in results:
  print("file '"+file.as_posix()+"'",file=files)
  print('[CHAPTER]\nTIMEBASE=1/30\nSTART=%d\nEND=%d\ntitle=%s'%(total,total+n,file.stem[5:]),file=meta)
  total+=n
film=dest/'Highwater - Production cycles.mp4'
run('-f','concat','-safe','0','-i',root/'clips.txt','-f','ffmetadata','-i',root/'chapters.txt','-map','0:v','-map_metadata','1','-map_chapters','1','-c','copy','-movflags','+faststart',film)
assert int(probe(film)[0]['nb_frames'])==total
print('Reel',total,film.stat().st_size,flush=True)
