"""Build the Windows SMR zip from our unsigned 7.0.0 IoStore data.
Only tangent-space BC5 blocks are candidates for simplification.
The local Steam release remains byte-identical.
"""
import ctypes as ct,struct,csv,hashlib,json,shutil,sys,time,collections,os
from pathlib import Path
from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
work=Path('D:/HighwaterQA-700'); dist=Path('D:/Highwater/Highwater-7.0.0')
src=work/'HWPlay/FactoryGame/Mods/Highwater'
product=work/'Upload/Windows'
project=Path(__file__).resolve().parents[1]
logs=project.parents[1]/'tmp/HWLogs'
pak=Path('Content/Paks/Windows/HighwaterFactoryGame-Windows')
assert (src/pak.with_suffix('.utoc')).exists()
dll='Binaries/Win64/FactoryGameSteam-Highwater-Win64-Shipping.dll'
tool=ct.CDLL(str(logs/'blockpack7.dll'))
lib=ct.CDLL('D:/UECSS87/Engine/Binaries/DotNET/AutomationTool/oo2core_9_win64.dll')
ptr=ct.c_void_p;size=ct.c_ssize_t;num=ct.c_int
unpack=lib.OodleLZ_Decompress
unpack.restype=size;unpack.argtypes=[ptr,size,ptr,size,num,num,num,ptr,size,ptr,ptr,ptr,size,num]
pack=lib.OodleLZ_Compress
pack.restype=size;pack.argtypes=[num,ptr,size,ptr,num,ptr,ptr,ptr,ptr,size]
tool.digest20.argtypes=[ptr,size,ptr];tool.digest20.restype=None
tool.packxy.argtypes=[ptr,num,num];tool.packxy.restype=num
def digest(p):
 a=ct.create_string_buffer(20);tool.digest20(p,len(p),a);return a.raw
assert digest(b'').hex()=='af1349b9f5f9a1a6a0404dea36dcc9499bcb25c9'
def index(root):
 t=bytearray((root/pak.with_suffix('.utoc')).read_bytes())
 assert t[:16]==b'-==--==--==--==-'
 ver,h,n,count,stride,methods,w,block,sz,parts=struct.unpack_from('<10I',t,16)
 assert (ver,h,n,stride,methods,w,block,parts,t[80])==(8,144,2791,12,1,32,65536,1,9)
 b=h+n*22+4*(int.from_bytes(t[84:88],'little')+int.from_bytes(t[96:100],'little'))
 assert t[b+12*count:b+12*count+5]==b'Oodle' and b+12*count+32+sz+24*n==len(t)
 data=[]
 for i in range(count):
  j=b+12*i
  data.append(tuple(int.from_bytes(t[j+l:j+m],'little') for l,m in ((0,5),(5,8),(8,11),(11,12))))
 assert sorted(range(count),key=lambda i:data[i][0])==list(range(count))
 chunks={}
 for k in range(n):
  j=h+12*n+10*k
  off=int.from_bytes(t[j:j+5],'big');length=int.from_bytes(t[j+5:j+10],'big')
  assert off%block==0 and length>0
  chunks[t[h+12*k:h+12*k+12].hex()]=(off//block,(off+length+block-1)//block,len(t)-24*(n-k))
 return t,b,data,chunks
t,b,data,chunks=index(src)
rows=list(csv.DictReader((work/'index.csv').open(encoding='utf-8-sig'),skipinitialspace=True))
norms={};byblock={}
for row in rows:
 start,end,meta=chunks[row['ChunkId']]
 assert t[meta:meta+20].hex()==row['Hash'][2:]
 if row['Filename'].endswith('Normal.ubulk') and row['ChunkType']=='BulkData' and int(row['Size'])==5586944:
  assert end-start==86
  norms[start]=(end,meta,row['Filename'])
  byblock.update({n:start for n in range(start,end)})
assert len(norms)==96
def blockdata(enc,l,m):
 if not m:
  assert len(enc)==l
  return enc
 raw=ct.create_string_buffer(l)
 assert m==1 and unpack(enc,len(enc),raw,l,1,0,0,None,0,None,None,None,0,3)==l
 return raw.raw
def compressed(raw):
 out=ct.create_string_buffer(len(raw)+32768)
 n=pack(8,raw,len(raw),out,3,None,None,None,None,0)
 assert n>0
 if n>=len(raw):return raw,0
 return out.raw[:n],1
def trim(raw,limit):
 buf=ct.create_string_buffer(raw,len(raw));count=tool.packxy(buf,len(raw),limit)
 return buf.raw,count
def estimate():
 with (src/pak.with_suffix('.ucas')).open('rb') as reader:
  for limit in [2,4,6,8,10,12,16,24]:
   old=new=tot=0
   for k in list(norms)[::4]:
    for i in [0,8,17,31,45,55,66,74,81]:
     off,n,l,m=data[k+i];reader.seek(off)
     raw=blockdata(reader.read(n),l,m);modified,p=trim(raw,limit)
     tot+=p;new+=len(compressed(modified)[0]);old+=n
   print('limit',limit,'flat %',round(tot*800/(24*9*65536),1),'projected ZIP MiB',round((1266618028-385669285*(1-new/old))/1048576,2),flush=True)
if __name__=='__main__' and '--estimate' in sys.argv:estimate()
def build(limit):
 product.mkdir(parents=True,exist_ok=True);(product/pak).parent.mkdir(parents=True,exist_ok=True)
 sourcezip=dist/'Highwater-7.0.0-Steam-Win64.zip'
 assert hashlib.file_digest(sourcezip.open('rb'),'sha256').hexdigest()=='a4b07cdc7010c14d8279c3a24250fab65d5e1eaff840a4f04bb502b96952d58b'
 with ZipFile(sourcezip) as orig:
  for name in orig.namelist():
   leaf=name.removeprefix('Highwater/')
   if leaf.endswith(('.utoc','.ucas')):continue
   dst=product/leaf;assert dst.resolve().is_relative_to(product.resolve())
   dst.parent.mkdir(parents=True,exist_ok=True)
   dst.write_bytes(orig.read(name))
 u=product/'Highwater.uplugin'
 desc=json.loads(u.read_bytes());desc['Version']=7
 desc['Description']='Highwater reworks the journey from raw minerals to the Space Elevator. Start a new world. Steam Windows client, CL 588266.'
 u.write_text(json.dumps(desc,indent=2)+'\n',encoding='utf-8')
 assert b'H\x00W\x00V\x00i\x00e\x00w\x00L\x00a\x00b' not in (product/dll).read_bytes()
 old=bytearray();fresh=bytearray();changes=total=0
 start=time.time()
 with (src/pak.with_suffix('.ucas')).open('rb') as reader,(product/pak.with_suffix('.ucas')).open('wb') as out:
  for i,(off,n,l,m) in enumerate(data):
   reader.seek(off);enc=reader.read(n)
   if i in byblock:
    end,meta,name=norms[byblock[i]]
    before=blockdata(enc,l,m)
    after,c=trim(before,limit)
    changes+=c;total+=l//8
    if before!=after:
     enc,m=compressed(after)
     assert blockdata(enc,l,m)==after
    old.extend(before);fresh.extend(after)
    if i==end-1:
     assert digest(bytes(old))==t[meta:meta+20] and len(fresh)==5586944
     t[meta:meta+20]=digest(bytes(fresh))
     old.clear();fresh.clear()
   j=b+i*12
   t[j:j+5]=out.tell().to_bytes(5,'little')
   t[j+5:j+8]=len(enc).to_bytes(3,'little')
   t[j+11]=m
   out.write(enc);out.write(bytes(-len(enc)%16))
  assert not old
 (product/pak.with_suffix('.utoc')).write_bytes(t)
 print('BC5 flat components',changes,total,'time',round(time.time()-start),flush=True)
 # Decode and hash every entry in the resulting container, including unchanged geometry.
 toc,base,table,entries=index(product)
 assert set(entries)==set(chunks)
 with (product/pak.with_suffix('.ucas')).open('rb') as f:
  for a,z,meta in sorted(entries.values()):
   raw=bytearray()
   for offset,n,l,m in table[a:z]:
    f.seek(offset);raw.extend(blockdata(f.read(n),l,m))
   assert digest(bytes(raw))==toc[meta:meta+20],(a,z,meta)
 print('Validated',len(entries),'IoStore chunk hashes',flush=True)
 output=dist/'SMM'
 output.mkdir(exist_ok=True)
 zipfile=output/'Highwater.zip'
 with ZipFile(zipfile,'w',compression=ZIP_DEFLATED,compresslevel=8) as archive:
  for f in sorted(product.rglob('*')):
   if f.is_file():archive.write(f,f.relative_to(product.parent),compress_type=ZIP_STORED if f.suffix=='.ucas' else ZIP_DEFLATED)
 with ZipFile(zipfile) as archive:
  assert len(archive.namelist())==26 and all(n.startswith('Windows/') for n in archive.namelist())
  assert archive.testzip() is None
  assert json.loads(archive.read('Windows/Highwater.uplugin'))['Version']==7
 print('Size',zipfile.stat().st_size,'SHA256',hashlib.file_digest(zipfile.open('rb'),'sha256').hexdigest())
 assert zipfile.stat().st_size<1024**3-65536
if __name__=='__main__' and '--build' in sys.argv:build(int(sys.argv[-1]))
