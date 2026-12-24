from pathlib import Path
import json,shutil
root=Path(__file__).resolve().parents[1]
dst=root.parents[1]/'output/Outpost'
dst.mkdir(parents=True,exist_ok=True)
qa=root.parents[1]/'tmp/HWPlay'
orders=[r.strip('|').split(' | ') for r in (root/'Design/Commissioning.md').read_text(encoding='utf8').splitlines() if r.startswith(('| Outpost','| Rift'))]
assert len(orders)==28
for i,row in enumerate(orders):
    files=list(qa.rglob('Rift%02d.png'%(i+1)))
    if not files: raise SystemExit(f'Waiting for capture {i+1}')
    frame=max(files,key=lambda p:p.stat().st_mtime)
    shutil.copyfile(frame,dst/f'{i}.png')
    shutil.copyfile(root/f'Resources/Voice/Exp{i}.wav',dst/f'{i}.wav')
    row.append(json.loads((root/'Design/expedition.json').read_text())[i][3])
html="""<!doctype html><html lang="en"><meta charset="utf-8"><title>Overtime • Outpost and Rift</title>
<style>*{box-sizing:border-box}body{margin:0;font:16px system-ui;background:#10171e;color:#ecf3f8}main{display:grid;grid-template-columns:285px 1fr;max-width:1780px;margin:auto}nav{height:100vh;overflow:auto;background:#18212a;padding:18px 10px}article{padding:2vw;height:100vh;overflow:auto}button{display:block;text-align:left;font:14px system-ui;background:none;color:#b2c0ce;border:0;padding:10px;cursor:pointer;width:100%;border-radius:4px}button:hover{background:#293745}button.on{background:#f6a945;color:#09151f}h1{margin:6px 0 16px;font-size:29px}small,h3{font:700 12px system-ui;color:#7ee4de;letter-spacing:1.5px}img{width:100%;max-height:57vh;object-fit:contain;background:#080d12}section{display:grid;grid-template-columns:1fr 1fr;gap:32px;line-height:1.5}span{display:inline-block;padding:5px 10px;background:#253441;margin:3px;border-radius:4px}audio{width:100%;height:36px}p{color:#c8d5de}nav h3{margin-left:10px}@media(max-width:900px){main{display:block}nav{height:160px}article{height:auto}section{display:block}}</style>
<main><nav><h3>OVERTIME &nbsp; / &nbsp; CAMPAIGN</h3></nav><article><small id="position"></small><h1></h1><a target="_blank"><img alt="In-game stage view"></a><section><div><h3>DELIVERY</h3><div id="bill"></div></div><div><h3>COMMISSIONING</h3><div id="next"></div><p></p><audio controls></audio></div></section></article></main>
<script>const rows=DATA;let step=0;const q=s=>document.querySelector(s);
rows.forEach(([title],i)=>{let b=document.createElement('button');b.textContent=title;b.onclick=()=>show(i);q('nav').append(b)});
function show(i){step=i;let [title,bill,next,voice]=rows[i];q('h1').textContent=title;q('#position').textContent='STEAM TEST WORLD    /    '+(i+1)+' OF 28    /    ← →';q('img').src=q('a').href=i+'.png';q('audio').src=i+'.wav';q('p').textContent=voice;q('#next').textContent=next;q('#bill').replaceChildren(...bill.split(', ').map(t=>{let s=document.createElement('span');s.textContent=t;return s}));document.querySelectorAll('button').forEach((b,n)=>b.className=n===i?'on':'');q('.on').scrollIntoView({block:'nearest'});location.hash=i+1}
onkeydown=e=>{if(e.target.tagName!=='AUDIO'&&['ArrowRight','ArrowLeft'].includes(e.key))show(Math.min(27,Math.max(0,step+(e.key==='ArrowLeft'?-1:1))))};show(Math.min(27,Math.max(0,Number(location.hash.slice(1))-1||0)))</script></html>"""
(dst/'Campaign.html').write_text(html.replace('DATA',json.dumps(orders)),encoding='utf8')
