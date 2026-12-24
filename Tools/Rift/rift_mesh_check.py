"""Compare exported mechanical components to within one JSON quantisation step."""
from functools import lru_cache
from pathlib import Path
import json

@lru_cache(maxsize=16)
def mesh(path):
    return json.loads(Path(path).read_bytes())

@lru_cache(maxsize=128)
def same_mesh(a,b):
    if a==b: return True
    l,r=mesh(a),mesh(b)
    if l['tri']!=r['tri']: return False
    for field in ('v','n','uv'):
        if len(l[field])!=len(r[field]): return False
        if any(abs(x-y)>1.001e-5 for p,q in zip(l[field],r[field]) for x,y in zip(p,q)): return False
    return True
