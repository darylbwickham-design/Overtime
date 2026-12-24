"""SMM only. Keep the old, unused shell packages loadable for older saves.
Use their smallest streamed mip for their retired surfaces. Never touch the
active paint atlas, moving parts, inventory assets or HD archive.
"""
import csv, json, struct, ctypes as ct
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[3]
work = root/'tmp/Base9'
work.mkdir(exist_ok=True)
pak = Path('Windows/Content/Paks/Windows/HighwaterFactoryGame-Windows')
original, compact = work/pak, work/'compact'/pak
compact.parent.mkdir(parents=True,exist_ok=True)
with ZipFile(root/'output/Overtime-Dev/SMM-8.0.0-dev.8/Highwater.zip') as z:
    for ext in ('.utoc','.ucas'):
        z.extract(pak.with_suffix(ext).as_posix(),work)
grid = json.loads((root/'tmp/OTWorkshop6/OTProfiles/grid9.json').read_text())
retired = {r['id'] for r in grid if r['key'].startswith(('Grid9_', 'DPRefit'))}
assert len(retired)==32 and retired.isdisjoint({r['key'] for r in grid})
textures = {'T_HW'+key+channel+'.ubulk' for key in retired for channel in ('Finish','Surface','Normal')}
from pack import run_pak
run_pak('-ListContainer='+str(original.with_suffix('.utoc')),'-Csv='+str(work/'base.csv'))
with (work/'base.csv').open(encoding='utf-8-sig',newline='') as f:
    rows = {bytes.fromhex(row['ChunkId']):row for row in csv.DictReader(f,skipinitialspace=True)
            if Path(row['Filename']).name in textures}
assert len(rows)==len(textures)

tool=ct.CDLL(str(root/'tmp/HWLogs/blockpack7.dll'))
lib=ct.CDLL('D:/UECSS87/Engine/Binaries/DotNET/AutomationTool/oo2core_9_win64.dll')
ptr,size,num=ct.c_void_p,ct.c_ssize_t,ct.c_int
unpack=lib.OodleLZ_Decompress
unpack.restype=size
unpack.argtypes=[ptr,size,ptr,size,num,num,num,ptr,size,ptr,ptr,ptr,size,num]
pack=lib.OodleLZ_Compress
pack.restype=size
pack.argtypes=[num,ptr,size,ptr,num,ptr,ptr,ptr,ptr,size]
tool.digest20.argtypes=[ptr,size,ptr]
tool.digest20.restype=None
def digest(buf):
    out=ct.create_string_buffer(20)
    tool.digest20(buf,len(buf),out)
    return out.raw

def index(file):
    t=bytearray(file.with_suffix('.utoc').read_bytes())
    assert t[:16]==b'-==--==--==--==-'
    ver,h,n,count,stride,methods,w,block,sz,parts=struct.unpack_from('<10I',t,16)
    assert (ver,h,n,stride,methods,w,block,parts,t[80])==(8,144,2791,12,1,32,65536,1,9)
    b=h+n*22+4*(int.from_bytes(t[84:88],'little')+int.from_bytes(t[96:100],'little'))
    assert t[b+12*count:b+12*count+5]==b'Oodle' and b+12*count+32+sz+24*n==len(t)
    data=[]
    for j in range(b,b+12*count,12):
        data.append(tuple(int.from_bytes(t[j+l:j+m],'little') for l,m in ((0,5),(5,8),(8,11),(11,12))))
    chunks={}
    for k in range(n):
        j=h+12*n+10*k
        off=int.from_bytes(t[j:j+5],'big')
        length=int.from_bytes(t[j+5:j+10],'big')
        assert off%block==0 and length>0
        chunks[bytes(t[h+12*k:h+12*k+12])]=(off//block,(off+length+block-1)//block,len(t)-24*(n-k))
    return t,b,data,chunks

def read_chunk(stream,table,entry,toc):
    a,z,meta=entry
    buf=bytearray()
    for off,n,length,method in table[a:z]:
        stream.seek(off)
        enc=stream.read(n)
        if method:
            raw=ct.create_string_buffer(length)
            assert method==1 and unpack(enc,n,raw,length,1,0,0,None,0,None,None,None,0,3)==length
            enc=raw.raw
        assert len(enc)==length
        buf.extend(enc)
    raw=bytes(buf)
    assert digest(raw)==toc[meta:meta+20]
    return raw

def fallback(raw):
    # 16 bytes per 4x4 block. Preserve valid, source-specific BC blocks.
    assert len(raw)==sum(n*n for n in (2048,1024,512,256,128))
    tiny=raw[-128*128:]
    return b''.join(b''.join(tiny[j:j+16]*s for j in range(i,i+512,16))*s
                    for s in (16,8,4,2,1) for i in range(0,len(tiny),512))

toc,b,table,chunks=index(original)
todo={chunks[key][0]:chunks[key] for key in rows}
end=0
with original.with_suffix('.ucas').open('rb') as src, compact.with_suffix('.ucas').open('wb') as dst:
    for i,(off,n,length,method) in enumerate(table):
        if i in todo:
            start,end,meta=todo[i]
            raw=fallback(read_chunk(src,table,todo[i],toc))
            toc[meta:meta+20]=digest(raw)
        if i<end:
            p=(i-start)*65536
            buf=ct.create_string_buffer(length+32768)
            assert p+length<=len(raw)
            n=pack(8,raw[p:p+length],length,buf,3,None,None,None,None,0)
            assert 0<n<length
            enc,method=buf.raw[:n],1
        else:
            src.seek(off)
            enc=src.read(n)
        j=b+i*12
        toc[j:j+5]=dst.tell().to_bytes(5,'little')
        toc[j+5:j+8]=len(enc).to_bytes(3,'little')
        toc[j+11]=method
        dst.write(enc)
        dst.write(bytes(-len(enc)%16))
compact.with_suffix('.utoc').write_bytes(toc)
out,_,blocks,items=index(compact)
assert chunks==items
with compact.with_suffix('.ucas').open('rb') as f:
    for item in items.values():
        read_chunk(f,blocks,item,out)
print('Verified',len(items),'chunks.',len(rows),'retired texture mips compacted.',compact.with_suffix('.ucas').stat().st_size)
