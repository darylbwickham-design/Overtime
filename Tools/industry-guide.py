from pathlib import Path
import json,html,base64,re
root=Path(__file__).resolve().parents[1]
out=root.parents[1]/'output/Overtime-Dev'
d=json.loads((root/'Design/campaign.json').read_text())
jobs={r['id']:r for r in d['recipes']}
machines={b['n']:b['id'] for b in d['buildings']}
names={i['n']:i.get('title',i['n']) for i in d['items']}
def label(k):return names.get(k,re.sub('([a-z])([A-Z])',r'\1 \2',k.removeprefix('Desc_').removesuffix('_C')))
def bill(a):return ' + '.join(str(n)+' '+html.escape(label(k)) for k,n in a.items())
cards=[]
for row,line in zip((root/'Design/Industry.md').read_text().splitlines()[4:],(root/'Design/industry-branches.txt').read_text().splitlines()):
 t,title,pre,_,cost=map(str.strip,row.strip('|').split('|'))
 recipes=''
 image=''
 for key in line.split('|')[-1].split():
  r=jobs[key]
  pic=out/'Viewer'/(machines.get(r['machine'],'')+'.png')
  if not image and pic.is_file():image='<img alt="" src="data:image/png;base64,'+base64.b64encode(pic.read_bytes()).decode()+'">'
  station=html.escape(r.get('station',r['machine']))
  recipes+='<li><b>'+html.escape(r['title'])+'</b> · '+station+' · '+str(r['s'])+' s<div>'+bill(r['i'])+' → '+bill(r['o'])+'</div></li>'
 cards.append(f'<details data-tier="{t}" id="{title}"><summary>{image}<small>TIER {t}</small><h2>{title}</h2><p>Requires {pre}</p><strong>{cost}</strong></summary><ul>{recipes}</ul></details>')
assert len(cards)==86 and sum(c.count('<li>') for c in cards)==244
page="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Overtime 8.1.1 · Outpost technology</title>
<style>
*{box-sizing:border-box}body{color:#eef3f4;background:#10161a;font:16px/1.45 system-ui;margin:0 auto;max-width:1300px;padding:3vw}
small,strong{color:#ffad52}small{font-weight:750;letter-spacing:.12em}h1{font-size:clamp(32px,5vw,62px);margin:6px 0;letter-spacing:-.04em}
nav{padding:18px 0;display:flex;gap:10px;flex-wrap:wrap;position:sticky;top:0;background:#10161a;z-index:2}
input,select,button{background:#253339;color:white;padding:12px;border:1px solid #52666d;border-radius:4px;font:inherit}input{flex:1;min-width:180px}
main{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));align-items:start}
details{background:#1b262b;border-top:2px solid #5fc8c1;border-radius:4px}
summary{display:block;padding:20px;min-height:185px;cursor:pointer}summary:hover{background:#223239}h2{margin:4px 0;font-size:22px}img{float:right;width:27%;max-height:126px;object-fit:contain}
p{margin:6px 0;color:#bdcdd2}li{list-style:none;border-top:1px solid #3b5057;padding:10px 0}ul{margin:0;padding:0 20px 12px}li div{color:#a7dcd9;margin-top:5px}
</style><small>OVERTIME &nbsp; / &nbsp; 8.1.1</small><h1>Outpost technology</h1>
<p>86 industrial milestones · 244 production recipes. Open a milestone to see machines, batch sizes and base cycle times. Figures exclude overclocking and workshop speed modifiers.</p>
<nav><input type=search placeholder="Find a part, machine or milestone" aria-label="Search"><select aria-label="Tier"><option value="">All tiers</option>"""+''.join(f'<option value="{i}">Tier {i}</option>' for i in range(1,10))+"""</select><button>Expand all</button></nav><main>"""+''.join(cards)+"""</main><script>
const q=document.querySelector('nav input'),s=document.querySelector('nav select'),b=document.querySelector('nav button'),cards=[...document.querySelectorAll('details')];
function filter(){for(const c of cards)c.hidden=!!(s.value&&c.dataset.tier!==s.value)||!c.textContent.toLowerCase().includes(q.value.trim().toLowerCase())}
q.oninput=s.onchange=filter;b.onclick=()=>{let expand=b.textContent==='Expand all';for(let c of cards)c.open=expand;b.textContent=expand?'Collapse all':'Expand all'}
</script></html>"""
def groups(text):
    return [x.strip() for x in text.split(', ') if x.strip()!='-']
def table(text):
    return [[cell.strip() for cell in line.strip('|').split('|')] for line in text.splitlines() if line.startswith('| ')][1:]
audit=(root/'Design/Journey.md').read_text(encoding='utf8').split('## First deliveries')[1]
needs={n:[groups(h),groups(m)] for n,h,m in table(audit)}
bills=table((root/'Design/Commissioning.md').read_text(encoding='utf8').split('## Reserved systems')[0])
rows=[[n,goal,groups(cost),*needs.get(n,[[],[]])] for n,cost,goal in bills]
assert len(rows)==33 and set(needs)<=set(r[0] for r in rows)
view=(root/'Tools/journey-view.html').read_text().replace('__DATA__',json.dumps(rows))
page=page.replace('<nav>',view+'<nav>')
(out/'Industry-8.1.1.html').write_text(page,encoding='utf8')
print(len(page),page.count('<img'))
