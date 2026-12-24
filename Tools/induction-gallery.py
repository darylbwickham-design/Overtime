"""Build an offline gallery from a completed rift-gallery.ps1 -Core run."""
from html import escape
from pathlib import Path
import re
import shutil
import struct
import subprocess
import os


MOD = Path(__file__).resolve().parents[1]
PROJECT = MOD.parents[1]
PRIVATE = MOD / "Source/Highwater/Private"
CAPTURE = PROJECT / "tmp/HWPlay/RiftTestUser/Saved"
DEST = PROJECT / "output/Outpost/Induction"

# The QA camera uses the number of orders completed as its shot index.
# Secondary cameras stay on the last commissioned model until the next Rift.
DETAILS = {
    2: "HUB entrance",
    3: "Upgrade desk",
    4: "Rift intake",
    10: "Sphere reflector",
    11: "Data cassette",
    19: "Charge cycle",
    22: "First lift deployment",
    24: "Telescoping braces",
    26: "Transfer ring",
}


def shots():
    steps = (PRIVATE / "ExpeditionSteps.inl").read_text(encoding="utf-8-sig")
    names = re.findall(r'\{TEXT\("([^"]+)"\)', steps)
    stages = {i: name.split(" / ", 1) for i, name in enumerate(names, 1)
              if i == 1 or name.startswith("Rift ")}
    source = (PRIVATE / "Expedition.cpp").read_text(encoding="utf-8-sig")
    selection = re.search(r"while\(ShotIndex<\d+&&ShotIndex>(\d+)([^;]+)\)\+\+ShotIndex;", source)
    timing = re.search(r"const double T=Offset\*([.\d]+)-", source)
    cuts = re.search(r"int Cuts\[\]=\{([0-9,]+)\}", source)
    if not selection or not timing or not cuts:
        raise SystemExit("Check the gallery camera selection and frame interval in Expedition.cpp.")
    indices = set(range(1, int(selection[1]) + 1))
    indices.update(map(int, re.findall(r"ShotIndex!=(\d+)", selection[2])))
    if len(stages) != 9 or indices != set(stages) | set(DETAILS):
        raise SystemExit("Update the gallery labels to match the camera list in Expedition.cpp.")
    details = {i: (stages[max(n for n in stages if n <= i)][0], name)
               for i, name in DETAILS.items()}
    starts = [int(i) for i in cuts[1].split(",")]
    assert len(starts) == len(stages) and starts[0] == 0
    return stages, details, starts, float(timing[1])


def check_captures(paths):
    missing = [file.name for file in paths if not file.is_file()]
    if missing:
        raise SystemExit("Missing original captures — " + ", ".join(missing))
    start = paths[0].stat().st_mtime_ns
    expected = None
    for file in paths:
        if file.stat().st_mtime_ns < start:
            raise SystemExit(f"{file.name} predates this run’s first Outpost view.")
        with file.open("rb") as stream:
            head = stream.read(24)
            if len(head) != 24 or head[:8] != b"\x89PNG\r\n\x1a\n" or head[12:16] != b"IHDR":
                raise SystemExit(f"Invalid PNG — {file.name}")
            stream.seek(-12, 2)
            if stream.read()[4:8] != b"IEND":
                raise SystemExit(f"Unfinished PNG — {file.name}")
        size = struct.unpack(">II", head[16:])
        if expected and size != expected:
            raise SystemExit(f"Inconsistent capture size — {file.name}")
        expected = size
    return expected


def tiles(captions):
    cards = []
    for number, (group, title) in captions.items():
        image = f"Core{number:02d}.png"
        group, title = escape(group), escape(title)
        cards.append(f"""
        <a class="tile" href="{image}">
          <img loading="lazy" decoding="async" src="{image}" alt="{group} — {title}">
          <span class="caption"><small>{group}</small><strong>{title}</strong></span>
        </a>""")
    return "".join(cards)


HTML = """<!doctype html>
<html lang="en-GB">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Overtime · Outpost and Rift</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark;--ink:#f4f1e7;--muted:#afbbbe;--orange:#ffb45e;--edge:#34424a;--mint:#8be3da}
body{margin:0;color:var(--ink);font:16px/1.45 "Segoe UI",system-ui,sans-serif;background:#0e151a}
main,nav{max-width:1580px;width:92%;margin:auto}
nav,.row,.caption,.controls{display:flex;gap:14px;align-items:center}
nav{padding:20px 0;border-bottom:1px solid var(--edge);flex-wrap:wrap;gap:clamp(14px,3vw,44px)}
nav a{font-weight:600;color:var(--muted);font-size:15px}
a{text-decoration:none;color:inherit}
nav strong,small,output{font:600 13px/1.4 Consolas,monospace;letter-spacing:.09em;text-transform:uppercase}
nav strong{margin-right:auto;letter-spacing:.22em;font-size:16px}
nav strong:before{content:"";display:inline-block;width:30px;height:.91em;margin-right:13px;vertical-align:-1px;background:repeating-linear-gradient(117deg,var(--orange) 0 6px,transparent 6px 9px)}
h1,h2,p{margin:0}
header{padding:clamp(28px,4vw,65px) 0 16px}
h1{font-size:clamp(36px,5.4vw,78px);font-weight:650;letter-spacing:-.045em;line-height:1.1;margin:9px 0}
small{color:var(--orange)}
p{color:var(--muted);max-width:70ch}
section{padding:25px 0 38px}
.row{justify-content:space-between;margin:0 0 16px;flex-wrap:wrap}
h2{font-size:clamp(23px,2vw,32px);font-weight:600;letter-spacing:-.02em}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:28px 18px}
.tile{display:block;background:#162129;border:1px solid var(--edge);border-radius:6px;overflow:hidden;cursor:zoom-in}
.tile img,.film img{width:100%;aspect-ratio:16/9;background:#080d11;object-fit:contain;display:block}
.caption{padding:12px 15px;gap:6px 15px;flex-wrap:wrap}
.caption strong{font-size:17px;font-weight:600}
.caption:after{content:"↗";margin-left:auto;color:var(--muted)}
.tile:hover{border-color:var(--orange)}
.tile:hover .caption:after,nav a:hover,.link:hover{color:var(--orange)}
:focus-visible{outline:3px solid var(--mint);outline-offset:4px}
.film{background:#162129;border:1px solid var(--edge);max-width:1440px;margin:0 auto;border-radius:6px;overflow:hidden}
video{width:100%;max-height:72vh;display:block;background:#06080a}
#cuts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));padding:12px;gap:8px}
#cuts button{text-align:left;font-size:14px}
#cuts button[aria-current=true]{border-color:var(--orange);background:#31271b;color:var(--orange)}
.controls{flex-wrap:wrap;padding:14px}
.controls a{color:var(--mint)}
button,select,.link{font:600 15px/1.4 "Segoe UI",sans-serif;color:var(--ink);border:1px solid #52616a;background:#1c2c35;border-radius:4px;cursor:pointer;padding:9px 14px}
button:hover{border-color:var(--orange)}
footer{padding:22px 0 34px;color:var(--muted);border-top:1px solid var(--edge);font-size:14px}
dialog{padding:0;border:1px solid var(--edge);border-radius:6px;background:#121d24;color:var(--ink);width:min(96vw,1800px);max-height:96dvh}
dialog::backdrop{background:#030709ea}
dialog img{width:100%;display:block;max-height:calc(96dvh - 80px);object-fit:contain;background:#080d11}
dialog strong{margin-right:auto}
@media(max-width:1000px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:660px){
 nav strong{width:100%}.grid{grid-template-columns:1fr;gap:15px}
 .controls{gap:8px}input{order:-1;flex-basis:100%}dialog strong{flex-basis:100%}
 button,select,.link{padding:8px;font-size:14px}
}
</style>
<nav><strong>Overtime</strong><a href="#stages">Stages</a><a href="#motion">Upgrade sequence</a><a href="#details">Details</a></nav>
<main>
<header>
 <small>Steam test world &nbsp; / &nbsp; @SIZE@</small>
 <h1>Outpost and Rift</h1>
 <p>Follow the landing platform through eight Rift upgrades. Select a view to enlarge it, then use the arrow keys to compare stages.</p>
</header>
<section id="stages">
 <div class="row"><h2>Construction stages</h2><small>09 views</small></div>
 <div class="grid">@STAGES@</div>
</section>
<section id="motion">
 <div class="row"><h2>Rift transformations</h2>
  <a class="link" href="Rift.mp4">Open video ↗</a></div>
 <p>Pick a phase to watch its deployment at @FPS@ frames per second. Start with Rift IV to see the side towers rise from their bays.</p>
 <div class="film">
  <div id="cuts">@CHAPTERS@</div>
  <video controls playsinline preload="metadata" poster="Core21.png" src="Rift.mp4" aria-label="All eight Rift deployments"></video>
  <div class="controls">
   <label>Speed <select id="speed"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select></label>
   <button id="back">← One frame</button><button id="forward">One frame →</button>
   <label><input id="repeat" type="checkbox"> Repeat phase</label>
   <output id="clock" aria-live="off"></output>
  </div>
 </div>
</section>
<section id="details">
 <div class="row"><h2>Inside the Outpost</h2><small>09 details</small></div>
 <div class="grid">@DETAILS@</div>
</section>
<footer>Original in-game PNGs from an isolated test world. The camera script selects each stage directly.</footer>
</main>
<dialog aria-labelledby="title">
 <img id="photo" alt="">
 <div class="controls">
  <strong id="title"></strong>
  <a class="link" id="full" target="_blank" rel="noopener">Open PNG ↗</a>
  <button id="prev" aria-label="Previous view">←</button>
  <button id="next" aria-label="Next view">→</button>
  <button id="close">Close</button>
 </div>
</dialog>
<script>
const q=s=>document.querySelector(s);
const film=q('video'), chapters=[...document.querySelectorAll('#cuts button')];
const starts=chapters.map(c=>Number(c.dataset.t)),fps=@FPS@;
let active=0;
function pause(){film.pause()}
function tick(){
 const t=film.currentTime;
 if(!film.paused && q('#repeat').checked && t>=(starts[active+1]??film.duration)){
  film.currentTime=starts[active];return;
 }
 active=Math.max(0,starts.filter(n=>n<=t).length-1);
 chapters.forEach((c,i)=>c.setAttribute('aria-current',String(i===active)));
 q('#clock').textContent=chapters[active].firstChild.textContent+'  /  '+(t-starts[active]).toFixed(2)+' s';
}
chapters.forEach((c,i)=>c.onclick=()=>{active=i;film.currentTime=starts[i];film.play()});
q('#speed').onchange=e=>film.playbackRate=Number(e.target.value);
function step(n){
 if(!Number.isFinite(film.duration))return;
 pause();
 film.currentTime=Math.min(film.duration-.5/fps,Math.max(0,(Math.floor(film.currentTime*fps)+n+.25)/fps));
}
q('#back').onclick=()=>step(-1);
q('#forward').onclick=()=>step(1);
film.onseeked=film.onloadedmetadata=tick;
film.onended=()=>{if(q('#repeat').checked)chapters[active].click()};
let raf;
film.onplay=()=>{cancelAnimationFrame(raf);function watch(){tick();if(!film.paused)raf=requestAnimationFrame(watch)}watch()};
tick();
const box=q('dialog'),tiles=Array.from(document.querySelectorAll('.tile'));
let view=0;
function enlarge(i){
 view=(i+tiles.length)%tiles.length;
 const tile=tiles[view];
 q('#photo').src=q('#full').href=tile.href;
 q('#photo').alt=q('#title').textContent=tile.querySelector('img').alt;
}
tiles.forEach((a,i)=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!box.showModal)return;
 e.preventDefault();pause();enlarge(i);box.showModal();
});
q('#prev').onclick=()=>enlarge(view-1);
q('#next').onclick=()=>enlarge(view+1);
q('#close').onclick=()=>box.close();
box.onkeydown=e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();enlarge(view+(e.key==='ArrowRight'?1:-1));
 }
};
</script>
</html>"""


def main():
    stages, details, cuts, step = shots()
    files = [CAPTURE / f"Core{i:02d}.png" for i in sorted(stages.keys() | details.keys())]
    frames = [CAPTURE / f"Reel{i:03d}.png" for i in range(cuts[-1])]
    width, height = check_captures(files + frames)
    chapters = "".join(f'<button data-t="{start*step}">{escape(group)}<br>{escape(title)}</button>'
                       for start, (group, title) in zip(cuts, list(stages.values())[1:]))
    fps = round(1/step)
    page = (HTML.replace("@STAGES@", tiles(stages)).replace("@DETAILS@", tiles(details))
            .replace("@FPS@", str(fps)).replace("@SIZE@", f"{width} × {height}")
            .replace("@CHAPTERS@", chapters))
    DEST.mkdir(parents=True, exist_ok=True)
    encoder = os.environ.get('FFMPEG') or shutil.which('ffmpeg') or 'C:/Program Files/Tracktion/Waveform 13/ffmpeg.exe'
    movie = DEST / "Rift.new.mp4"
    subprocess.run([encoder,'-v','error','-y','-framerate',str(fps),'-i',str(CAPTURE/'Reel%03d.png'),
                    '-frames:v',str(cuts[-1]),'-c:v','libx264','-threads','5','-pix_fmt','yuv420p',
                    '-crf','16','-preset','veryfast','-movflags','+faststart',str(movie)],check=True)
    movie.replace(DEST/'Rift.mp4')
    for original in files:
        shutil.copyfile(original, DEST / original.name)
    (DEST / "index.html").write_text(page, encoding="utf-8")
    print(f"{len(stages)} stages, {len(details)} details and {len(frames)} frames at {width} × {height}")
    print(DEST / "index.html")


if __name__ == "__main__":
    main()
