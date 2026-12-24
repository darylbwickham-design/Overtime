'use strict';
require('os').setPriority(0,19);
const fs=require('fs'),path=require('path'),hash=b=>require('crypto').createHash('sha256').update(b).digest('hex'),assert=require('assert/strict');
const raw=path.resolve(__dirname,'../../../tmp/OTProfiles/Raw'),dest=path.resolve(__dirname,'../../../output/Overtime-Dev'),items=require('../Design/part-profiles.json'),d=require('./catalog.cjs');
const files=new Set(),icons=new Set(),models=new Set(),records=new Map([...d.items.map(i=>[i.district||i.id,i]),...d.industrialProducts.map(i=>[i.art,i])]);
const cpp=fs.readFileSync(path.resolve(__dirname,'../Source/Highwater/Private/WorksCatalog.cpp'),'utf8');
const cards=items.map(({key,title,k,tri})=>{
 assert(cpp.includes('TEXT("'+k+'")'),k);
 const icon=fs.readFileSync(path.join(raw,'I_'+k+'.png')),body=fs.readFileSync(path.join(raw,'SM_'+k+'.json'));
 const a=hash(icon),b=hash(body);assert(!icons.has(a)&&!models.has(b)&&!files.has(k.toLowerCase()),key);files.add(k.toLowerCase());icons.add(a);models.add(b);
 const rec=records.get(key),group=rec.district?'District':rec.art?'Industrial':'Workshop';
 return '<article data-group="'+group+'"><img alt="" src="data:image/png;base64,'+icon.toString('base64')+'"><div>'+title+'</div></article>'
}).join('');
for(const i of [...d.items.filter(i=>i.district),...d.industrialProducts])assert(files.has(('P_V3_'+(i.art||i.id)).toLowerCase()));
const page=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Overtime · Parts</title>
<style>body{margin:4vw;background:#14191b;color:#e9e7de;font:16px system-ui}small{color:#ffb456;font:600 14px monospace;letter-spacing:.1em}h1{margin:8px 0 22px}header{display:flex;gap:10px;flex-wrap:wrap;align-items:center;position:sticky;top:0;padding:12px 0;background:#14191bf5}input,select{background:#283234;border:1px solid #596162;border-radius:4px;color:white;padding:9px;font:inherit;max-width:100%}input[type=search]{width:300px}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(max(108px,var(--size)),1fr));gap:12px 5px}article{text-align:center;font-size:13px}img{width:var(--size);background:#ccc;border-radius:3px}div{margin:auto;max-width:130px}output{color:#8addce}</style>
<small>OVERTIME / DEV 3 · ART PREVIEW</small><h1>Parts inventory</h1><header><input type=search aria-label="Search parts" placeholder="Find a part"><select aria-label="Group"><option>All</option><option>Industrial</option><option>District</option><option>Workshop</option></select><label>Icon size <input type=range min=32 max=256 step=8 value=64></label><output></output></header><main>${cards}</main>
<script>function update(){let count=0;const query=document.querySelector('input').value.toLowerCase(),group=document.querySelector('select').value,size=document.querySelector('[type=range]').value;document.body.style.setProperty('--size',size+'px');for(let x of document.querySelectorAll('article')){x.hidden=(group!=='All'&&group!==x.dataset.group)||!x.textContent.toLowerCase().includes(query);if(!x.hidden)count++}document.querySelector('output').value=count+' parts · '+size+' px'}oninput=update;update()</script>`;
fs.writeFileSync(path.join(dest,'Parts.html'),page);fs.copyFileSync(path.join(raw,'../inventory.png'),path.join(dest,'Parts.png'));console.log(files.size,'mapped models and distinct inventory icons');

