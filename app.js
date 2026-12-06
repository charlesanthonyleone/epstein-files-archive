'use strict';
const API='https://epstein-api.217-216-52-191.sslip.io';
const $=(s,r=document)=>r.querySelector(s), V=$('#view');
const cache=new Map();
async function A(p){const u=API+p;if(!cache.has(u))cache.set(u,fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()}).catch(e=>{cache.delete(u);throw e}));return cache.get(u)}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmtN=n=>Number(n||0).toLocaleString('en-US');
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const fmtD=d=>{if(!d)return'—';const[y,m,dd]=d.slice(0,10).split('-');return m?`${MON[+m-1]} ${+dd}, ${y}`:y};
const fmtDT=d=>d?fmtD(d)+(d.length>10?' · '+d.slice(11,16):''):'Undated';
const fmtB=b=>!b?'—':b>1e9?(b/1e9).toFixed(1)+' GB':b>1e6?(b/1e6).toFixed(1)+' MB':Math.round(b/1e3)+' KB';
const hue=s=>{let h=0;for(const c of s||'')h=(h*31+c.charCodeAt(0))%360;return h};
const av=n=>`<span class="av" style="background:hsl(${hue(n)} 32% 38%)">${esc((n||'?').trim()[0]||'?').toUpperCase()}</span>`;
const ext=(u,label)=>`<a class="src" href="${esc(u)}" target="_blank" rel="noopener">${label}</a>`;
const srcs=r=>(r.pdf?ext(API+r.pdf,'Original PDF (mirror)')+' ':'')+ext(r.url,r.kind==='pdf'?'Official copy on justice.gov':'Open on justice.gov');
const dsName=r=>r.ds?'DS'+r.ds:(r.section||'Other').replace(/-/g,' ');
let S, PEOPLE={};
function qs(){const h=location.hash.slice(1)||'/inbox';const[p,q]=h.split('?');return{path:p.split('/').filter(Boolean),q:new URLSearchParams(q||'')}}
function go(path,params){const q=new URLSearchParams(Object.entries(params||{}).filter(([,v])=>v!==''&&v!=null));location.hash=path+(q.toString()?'?'+q:'')}
function nav(k){document.querySelectorAll('.rail a').forEach(a=>a.classList.toggle('on',a.dataset.nav===k));document.body.classList.remove('nav')}
const pager=(off,per,total,more)=>`<div class="pager">${total!=null?`${fmtN(total?off+1:0)}–${fmtN(Math.min(total,off+per))} of ${fmtN(total)}`:`${fmtN(off+1)}–${fmtN(off+per)}`}
  <button class="btn" id="prev" ${off<=0?'disabled':''}>‹</button><button class="btn" id="next" ${(total!=null?off+per>=total:!more)?'disabled':''}>›</button></div>`;
function wirePager(path,params,off,per){$('#prev').onclick=()=>go(path,{...params,o:Math.max(0,off-per)});$('#next').onclick=()=>go(path,{...params,o:off+per})}
const loading='<div class="spin">Loading…</div>';
/* Inbox */
async function inbox(q){
  const off=+q.get('o')||0,per=50,pid=q.get('person')||'',from=q.get('from')||'',to=q.get('to')||'';
  nav(pid?'people':'inbox');
  let person=null;if(pid){person=PEOPLE[pid]||await A('/api/person/'+pid).catch(()=>null)}
  V.innerHTML=`<div class="bar"><h1>${person?esc(person.name):'Inbox'}</h1>${person?`<a class="chip x" href="#/inbox">${esc(person.name)}</a>`:''}
   <label class="field">Person <input class="who" id="who" list="plist" placeholder="Anyone" value="${person?esc(person.name):''}"></label><datalist id="plist"></datalist>
   <label class="field">From <input type="date" id="from" value="${esc(from)}"></label><label class="field">To <input type="date" id="to" value="${esc(to)}"></label>
   <span class="sp"></span><span id="pg"></span></div><div class="list" id="rows">${loading}</div>`;
  const cur={person:pid,from,to};const upd=o=>go('/inbox',{...cur,...o,o:''});
  $('#who').oninput=async e=>{const v=e.target.value.trim();if(v.length<2)return;const r=await A('/api/people?limit=20&q='+encodeURIComponent(v));r.items.forEach(p=>PEOPLE[p.id]=p);$('#plist').innerHTML=r.items.map(p=>`<option value="${esc(p.name)}">`).join('')};
  $('#who').onchange=async e=>{const v=e.target.value.trim().toLowerCase();if(!v)return upd({person:''});const r=await A('/api/people?limit=20&q='+encodeURIComponent(v));const p=r.items.find(p=>p.name.toLowerCase()===v)||r.items[0];upd({person:p?p.id:''})};
  $('#from').onchange=e=>upd({from:e.target.value});$('#to').onchange=e=>upd({to:e.target.value});
  const r=await A(`/api/threads?offset=${off}&limit=${per}&person=${pid}&from=${from}&to=${to}`);
  $('#pg').innerHTML=pager(off,per,r.total);wirePager('/inbox',cur,off,per);
  $('#rows').innerHTML=r.items.length?r.items.map(t=>{const w=t.f||(t.who[0]?'to '+t.who[0]:'')||'No sender shown';return`<a class="row" href="#/t/${t.id}">
   <div class="who">${esc(w)}${t.n>1?`<span class="n">${t.n}</span>`:''}</div><div class="sub"><span class="tag">DS${t.ds}</span><b>${esc(t.subj||'(no subject)')}</b> <span>— ${esc(t.snippet)}</span></div>
   <div class="dt">${t.last?fmtD(t.last):'Undated'}</div></a>`}).join(''):`<div class="empty">No threads match these filters yet. The archive is still growing.</div>`;
}
/* Thread */
async function thread(id){
  nav('inbox');V.innerHTML=loading;const t=await A('/api/thread/'+id);if(t.error){V.innerHTML='<div class="empty">Thread not found.</div>';return}
  V.innerHTML=`<div class="read"><a class="back" href="javascript:history.back()">← Back</a><h2>${esc(t.subj||'(no subject)')}</h2>
  <div class="facts"><span><b>${t.n}</b> message${t.n>1?'s':''}</span><span>Participants: ${t.who.map(esc).join(', ')||'—'}</span></div>
  ${t.messages.map((m,k)=>{const b=m.body||{hdr:{},body:''};const f=m.frm[0]||b.hdr.From||'No sender shown';return`<article class="msg ${k<t.messages.length-3?'collapsed':''}">
   <header onclick="this.parentNode.classList.toggle('collapsed')">${av(f)}<div><div class="from">${esc(f)}</div>
   <div class="meta">${b.hdr.To?`<b>To</b> ${esc(b.hdr.To)}<br>`:''}${b.hdr.Cc?`<b>Cc</b> ${esc(b.hdr.Cc)}<br>`:''}${b.hdr.Attachments?`<b>Attachments</b> ${esc(b.hdr.Attachments)}`:''}</div></div>
   <div class="right">${esc(m.date?fmtDT(m.date):(b.hdr.Sent||'Undated'))}<br><a href="#/r/${m.efta}">${esc(m.efta)}</a> · DS${m.ds}<br>${srcs(m)}</div></header>
   <div class="body">${esc(b.body)}</div>${m.dup&&m.dup.length?`<div class="dups">Also released as ${m.dup.map(e=>`<a href="#/r/${e}">${e}</a>`).join(', ')}</div>`:''}</article>`}).join('')}</div>`;
}
/* Any record */
async function record(efta,q){
  V.innerHTML=loading;const R=await A('/api/record/'+efta.toUpperCase());nav('docs');
  if(!R.records.length){V.innerHTML=`<div class="read"><h2>${esc(efta)}</h2><p>No official record with this number is in the index.</p></div>`;return}
  const r=R.records[0];
  if(r.cls==='email'&&r.thread!=null&&!q.get('raw')){location.replace('#/t/'+r.thread);return}
  const b=r.body;const pages=b?(b.pages||[(b.hdr?Object.entries(b.hdr).map(([k,v])=>k+': '+v).join('\n')+'\n\n':'')+(b.body||'')]):[];
  const state=r.status==='ok'?'':r.status==='gone'?'<div class="warn">The Justice Department no longer serves this record (withdrawn or removed). It is listed for completeness only.</div>':
   r.kind!=='pdf'?`<div class="warn">This is a ${esc(r.kind)} file. Media is not copied here; open it on justice.gov.</div>`:
   r.cls==='image'||r.cls==='blank'?'<div class="warn">This record is a photograph or image-only page with no text. Images are not copied here; open it on justice.gov.</div>':
   '<div class="note">This record is listed but its text has not been processed yet. The download is still running; the official copy is available now.</div>';
  V.innerHTML=`<div class="read"><a class="back" href="javascript:history.back()">← Back</a><h2>${esc(r.title||r.subj||efta)}</h2>
   <div class="facts"><span><b>${esc(r.efta)}</b></span><span>${esc(dsName(r))}</span>${r.pages?`<span>${fmtN(r.pages)} page${r.pages>1?'s':''}</span>`:''}${r.bytes?`<span>${fmtB(r.bytes)}</span>`:''}${r.jmail?'<span>Also on jmail</span>':''}</div>
   <div class="facts">${srcs(r)}</div>${state}
   ${pages.length?`<div class="pnav"><button class="btn" id="pp">‹ Prev</button><span id="pl"></span><button class="btn" id="pn">Next ›</button><button class="btn" id="pa">Show all pages</button></div><div id="pages"></div>
   <p class="facts">Text is extracted from the official PDF. Blank areas are the government's redactions or images in the original.</p>`:''}</div>`;
  if(!pages.length)return;let cur=0;
  const show=all=>{$('#pages').innerHTML=(all?pages.map((p,i)=>[p,i]):[[pages[cur],cur]]).map(([p,i])=>`<section class="page"><div class="ph"><span>Page ${i+1} of ${pages.length}</span><span>${esc(r.efta)}</span></div><pre>${esc(p||'[no extractable text on this page]')}</pre></section>`).join('');
   $('#pl').textContent=all?`All ${pages.length} pages`:`Page ${cur+1} of ${pages.length}`;$('#pp').disabled=all||cur<=0;$('#pn').disabled=all||cur>=pages.length-1};
  $('#pp').onclick=()=>{cur--;show()};$('#pn').onclick=()=>{cur++;show()};$('#pa').onclick=()=>show(true);show(pages.length<=3);
}
/* Documents / all records */
async function docs(q){
  nav('docs');const off=+q.get('o')||0,per=50,cls=q.get('cls')||'doc',ds=q.get('ds')||'';
  const tabs=[['doc','Documents'],['all','Every record'],['pending','Not yet processed'],['gone','Withdrawn']];
  V.innerHTML=`<div class="bar"><h1>Documents</h1>${tabs.map(([k,l])=>`<a class="chip" href="#/docs?cls=${k}${ds?'&ds='+ds:''}" style="${cls===k?'background:var(--ink);color:#fff':''}">${l}</a>`).join('')}
   <label class="field">Data set <select id="ds"><option value="">All</option>${[...Array(12)].map((_,i)=>`<option ${ds==i+1?'selected':''} value="${i+1}">DS${i+1}</option>`).join('')}<option value="0" ${ds==='0'?'selected':''}>Other DOJ disclosures</option></select></label>
   <span class="sp"></span><span id="pg"></span></div><div class="list" id="rows">${loading}</div>`;
  $('#ds').onchange=e=>go('/docs',{cls,ds:e.target.value});
  const r=await A(`/api/records?cls=${cls}&ds=${ds}&offset=${off}&limit=${per}`);
  $('#pg').innerHTML=pager(off,per,r.total);wirePager('/docs',{cls,ds},off,per);
  $('#rows').innerHTML=r.items.map(x=>`<a class="row" href="#/r/${x.efta}?raw=1"><div class="who" style="font:500 12.5px var(--mono)">${x.efta}</div>
   <div class="sub"><span class="tag">${esc(dsName(x))}</span><b>${esc(x.title||x.subj||(x.status==='pending'?'Not processed yet':x.cls==='image'?'Photo / image-only record':'Untitled record'))}</b> <span>— ${esc(x.snippet||x.status)}</span></div>
   <div class="dt">${x.pages?fmtN(x.pages)+' pp':fmtB(x.bytes)}</div></a>`).join('')||'<div class="empty">Nothing here yet.</div>';
}
/* People */
async function people(q){
  nav('people');const f=q.get('q')||'';V.innerHTML=`<div class="bar"><h1>People</h1><label class="field">Filter <input id="pf" value="${esc(f)}" placeholder="Name"></label><span class="sp"></span><span class="pager" id="pc"></span></div><div class="grid" id="g">${loading}</div>`;
  $('#pf').onchange=e=>go('/people',{q:e.target.value});
  const r=await A('/api/people?limit=600'+(f?'&q='+encodeURIComponent(f):''));r.items.forEach(p=>PEOPLE[p.id]=p);
  $('#pc').textContent=`${fmtN(r.total)} correspondents, ranked by emails`;
  $('#g').innerHTML=r.items.map(p=>`<a class="person" href="#/inbox?person=${p.id}">${av(p.name)}<span><b>${esc(p.name)}</b><small>${fmtN(p.n)} emails</small></span></a>`).join('')||'<div class="empty">No one matches.</div>';
}
/* Media */
let B=null, Bkey=null;
function stopBrowse(){if(Bkey){document.removeEventListener('keydown',Bkey);Bkey=null}const p=$('#bpanel');if(p)p.remove()}
async function bEnsure(i){
  if(i<0||i>=B.total)return null;
  while(i<B.start){
    const off=Math.max(0,B.start-B.per);
    const r=await A(`/api/media?tab=${B.tab}&offset=${off}&limit=${B.start-off}`);
    B.items=r.items.concat(B.items);B.start=off;
  }
  while(i>=B.start+B.items.length&&B.items.length+B.start<B.total){
    const off=B.start+B.items.length;
    const r=await A(`/api/media?tab=${B.tab}&offset=${off}&limit=${B.per}`);
    if(!r.items.length)break;B.items=B.items.concat(r.items);
  }
  if(i>=B.start+B.items.length-8&&B.start+B.items.length<B.total&&!B.pref){
    B.pref=true;const off=B.start+B.items.length;
    A(`/api/media?tab=${B.tab}&offset=${off}&limit=${B.per}`).then(r=>{B.items=B.items.concat(r.items);B.pref=false}).catch(()=>B.pref=false);
  }
  return B.items[i-B.start]||null;
}
async function bGo(i){
  const m=await bEnsure(i);if(!m)return;B.i=i;
  window.open(m.url,'pdwviewer');
  const p=$('#bpanel');if(!p)return;
  p.querySelector('.bn').textContent=m.efta;
  p.querySelector('.bs').textContent=dsName(m);
  p.querySelector('.bp').textContent=`${fmtN(i+1)} of ${fmtN(B.total)}`;
  p.querySelector('#bprev').disabled=i<=0;p.querySelector('#bnext').disabled=i>=B.total-1;
}
function startBrowse(items,start,total,tab,per,i){
  stopBrowse();
  B={items,start,total,tab,per,i,pref:false};
  const bar=document.createElement('div');bar.id='bpanel';bar.innerHTML=`
    <div class="bfacts"><b class="bn"></b><span class="bs"></span><span class="bp"></span></div>
    <div class="bacts"><button class="btn" id="bprev">Previous</button><button class="btn" id="bnext">Next</button>
    <button class="btn" id="bclose" type="button">Close</button></div>
    <p class="bhint">Opens the official file on justice.gov in a second window. Arrow keys or swipe to step. Some files are graphic.</p>`;
  V.appendChild(bar);
  $('#bprev').onclick=()=>bGo(B.i-1);$('#bnext').onclick=()=>bGo(B.i+1);$('#bclose').onclick=stopBrowse;
  Bkey=e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();bGo(B.i+1)}if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();bGo(B.i-1)}if(e.key==='Escape')stopBrowse()};
  document.addEventListener('keydown',Bkey);
  let x0=null;bar.addEventListener('touchstart',e=>{x0=e.changedTouches[0].clientX},{passive:true});
  bar.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(dx<-40)bGo(B.i+1);if(dx>40)bGo(B.i-1)},{passive:true});
  bGo(i);
}
async function media(q){
  stopBrowse();
  nav('media');const tab=q.get('tab')||'av',off=+q.get('o')||0,per=100;
  V.innerHTML=`<div class="bar"><h1>Media</h1><a class="chip" href="#/media?tab=av" style="${tab==='av'?'background:var(--ink);color:#fff':''}">Video &amp; audio</a>
   <a class="chip" href="#/media?tab=img" style="${tab==='img'?'background:var(--ink);color:#fff':''}">Photo records</a>
   <button class="btn" id="bbrowse" type="button">Browse</button>
   <span class="sp"></span><span id="pg"></span></div>
   <div class="warn">Media files are not shown here. Browse opens each official file on justice.gov in a second window, one at a time. Some released photos and videos are graphic or show people who were harmed; the Justice Department says victims' identities are redacted, but please open with care.</div>
   <div id="tb">${loading}</div>`;
  const r=await A(`/api/media?tab=${tab}&offset=${off}&limit=${per}`);$('#pg').innerHTML=pager(off,per,r.total);wirePager('/media',{tab},off,per);
  $('#tb').innerHTML=`<table class="t"><thead><tr><th>Record</th><th>Source</th><th>${tab==='av'?'Type':'Pages'}</th><th style="text-align:right">Size</th><th>Official file</th></tr></thead><tbody>
   ${r.items.map((m,i)=>`<tr data-i="${off+i}" class="brow"><td style="font-family:var(--mono)">${m.efta}</td><td>${esc(dsName(m))}</td><td>${tab==='av'?esc(m.kind+' · .'+m.ext):fmtN(m.pages)+' · image-only'}</td><td class="n">${fmtB(m.bytes)}</td><td>${ext(m.url,'Open on justice.gov')}</td></tr>`).join('')}</tbody></table>`;
  const begin=i=>startBrowse(r.items.slice(),off,r.total,tab,per,i);
  $('#bbrowse').onclick=()=>begin(off);
  $('#tb').querySelectorAll('tr.brow').forEach(tr=>{
    tr.addEventListener('click',e=>{if(e.target.closest('a'))return;begin(+tr.dataset.i)});
  });
}
/* Datasets */
const DSNOTE={0:'Court records, FOIA, BOP video, Maxwell proffer, memoranda',1:'FBI search photographs · Dec 19, 2025',2:'Dec 2025',3:'Dec 2025',4:'Dec 2025',5:'Dec 2025',6:'Dec 2025',7:'Dec 2025',8:'Dec 22, 2025',9:'Jan 30, 2026 · largest set',10:'Jan 30, 2026',11:'Jan 30, 2026',12:'Jan 30, 2026'};
async function datasets(){
  nav('datasets');S=await A('/api/stats');const ds={};
  for(const b of S.by){const d=ds[b.ds]=ds[b.ds]||{total:0,ok:0,email:0,doc:0,image:0,av:0,pending:0,gone:0,pdfs:0};d.total+=b.n;if(b.kind!=='pdf'){d.av+=b.n;continue}
    if(b.status==='ok'){d.ok+=b.n;d[b.cls==='blank'?'image':b.cls]+=b.n;d.pdfs+=b.pdfs||0}else if(b.status==='gone')d.gone+=b.n;else d.pending+=b.n}
  const keys=Object.keys(ds).map(Number).sort((a,b)=>(a||99)-(b||99));const T={total:0,ok:0,email:0,doc:0,image:0,av:0,pending:0,gone:0,pdfs:0};
  const rows=keys.map(k=>{const d=ds[k];for(const x in T)T[x]+=d[x];const pc=d.total-d.av?Math.round(100*(d.ok+d.gone)/(d.total-d.av)):100;
   return`<tr><td><a href="#/docs?cls=all&ds=${k}">${k?'Data Set '+k:'Other DOJ disclosures'}</a></td><td>${DSNOTE[k]}</td><td class="n">${fmtN(d.total)}</td><td class="n">${fmtN(d.email)}</td><td class="n">${fmtN(d.doc)}</td><td class="n">${fmtN(d.image)}</td><td class="n">${fmtN(d.av)}</td><td class="n">${fmtN(d.gone)}</td><td class="n">${pc}%</td></tr>`}).join('');
  const pct=Math.round(1000*(T.ok+T.gone)/(T.total-T.av))/10;
  V.innerHTML=`<div class="bar"><h1>Sources &amp; datasets</h1><span class="sp"></span><span class="pager">${pct}% of text records processed · ${fmtN(T.pdfs)} originals mirrored</span></div>
  <table class="t"><thead><tr><th>Release</th><th>Notes</th><th style="text-align:right">Records</th><th style="text-align:right">Emails</th><th style="text-align:right">Documents</th><th style="text-align:right">Photo / image-only</th><th style="text-align:right">Video &amp; audio</th><th style="text-align:right">Withdrawn</th><th style="text-align:right">Processed</th></tr></thead>
  <tbody>${rows}</tbody><tfoot><tr><td>Total</td><td></td><td class="n">${fmtN(T.total)}</td><td class="n">${fmtN(T.email)}</td><td class="n">${fmtN(T.doc)}</td><td class="n">${fmtN(T.image)}</td><td class="n">${fmtN(T.av)}</td><td class="n">${fmtN(T.gone)}</td><td class="n">${pct}%</td></tr></tfoot></table>
  <div class="prose"><p>Every official record number is listed, including ones still being processed. Email threads and people are rebuilt every 30 minutes (last: ${esc(S.derive.derived_at||'—')}).</p></div>`;
}
/* Not on jmail */
async function gap(){
  nav('gap');V.innerHTML=loading;const G=await A('/api/gap');
  if(!G.summary_html){V.innerHTML='<div class="prose"><h2>Not on jmail</h2><p>The comparison is being prepared.</p></div>';return}
  V.innerHTML=`<div class="prose" style="max-width:980px"><h2>Not on jmail</h2>${G.summary_html}
   <h3>By data set</h3><table class="t"><thead><tr><th>Source</th><th style="text-align:right">Official records</th><th style="text-align:right">Referenced on jmail</th><th style="text-align:right">Not on jmail</th><th style="text-align:right">Share missing</th></tr></thead><tbody>
   ${G.by_source.map(s=>`<tr><td><a href="#/docs?cls=all&ds=${s.ds}">${esc(s.name)}</a></td><td class="n">${fmtN(s.official)}</td><td class="n">${fmtN(s.jmail)}</td><td class="n">${fmtN(s.missing)}</td><td class="n">${s.pct}%</td></tr>`).join('')}</tbody></table>
   ${G.sections_html||''}
   <h3>Examples of emails not on jmail</h3><table class="t"><thead><tr><th>Record</th><th>Date</th><th>From</th><th>Subject</th></tr></thead><tbody>
   ${(G.examples_email||[]).map(e=>`<tr><td style="font-family:var(--mono)"><a href="#/r/${e.efta}">${e.efta}</a></td><td>${esc(fmtD(e.date))}</td><td>${esc(e.from)}</td><td>${esc(e.subj)}</td></tr>`).join('')}</tbody></table>
   <h3>Examples of documents not on jmail</h3><table class="t"><thead><tr><th>Record</th><th>Data set</th><th>Title</th><th style="text-align:right">Pages</th></tr></thead><tbody>
   ${(G.examples_doc||[]).map(e=>`<tr><td style="font-family:var(--mono)"><a href="#/r/${e.efta}?raw=1">${e.efta}</a></td><td>DS${e.ds}</td><td>${esc(e.title)}</td><td class="n">${fmtN(e.pages)}</td></tr>`).join('')}</tbody></table>
   ${G.redaction_html||''}<p class="facts">Compared ${esc(G.generated)}.</p></div>`;
}
function about(){nav('about');V.innerHTML=`<div class="prose"><h2>How this works</h2>
<p>This archive gathers what the U.S. government has officially released about Jeffrey Epstein and makes it readable like an inbox. It does not add, remove or alter any redaction. If a passage is blacked out here, it was blacked out by the Justice Department.</p>
<h3>Sources</h3><p>The Justice Department's Epstein Library at <a href="https://www.justice.gov/epstein" target="_blank" rel="noopener">justice.gov/epstein</a>, published under the Epstein Files Transparency Act: twelve data sets released between December 19, 2025 and January 30, 2026, plus the court records, FOIA releases and earlier disclosures on the same site. Every record carries its Justice Department control number (EFTA) and a link to the official file.</p>
<h3>Emails</h3><p>Emails were released as printed PDFs. Text is extracted from each official PDF, the header lines are read, identical copies are shown once, and messages with the same subject and correspondents are grouped into threads. Header text can contain scanning errors from the original release, so the official PDF is always one click away.</p>
<h3>Originals, photos and video</h3><p>Text documents and emails also have a mirrored copy of the original PDF. Photos, image-only pages and video are not copied; they open on justice.gov.</p>
<h3>Withdrawn records</h3><p>Each record is fetched from justice.gov. If the Justice Department has withdrawn one, it is marked as withdrawn and its contents are not shown.</p>
<div class="note">The Justice Department has said this production may include fake or falsely submitted material, because everything sent to the FBI by the public was included. Appearing in these records is not evidence of wrongdoing.</div></div>`}
/* Search */
async function search(q){
  nav('');const term=q.get('q')||'',kind=q.get('kind')||'',ds=q.get('ds')||'',off=+q.get('o')||0,per=25;$('#q').value=term;
  const chip=(k,l)=>`<a class="chip" href="#/search?q=${encodeURIComponent(term)}${k?'&kind='+k:''}${ds?'&ds='+ds:''}" style="${kind===k?'background:var(--ink);color:#fff':''}">${l}</a>`;
  V.innerHTML=`<div class="bar"><h1>Search</h1>${chip('','All')}${chip('email','Emails')}${chip('doc','Documents')}
   <label class="field">Data set <select id="ds"><option value="">All</option>${[...Array(12)].map((_,i)=>`<option ${ds==i+1?'selected':''} value="${i+1}">DS${i+1}</option>`).join('')}<option value="0" ${ds==='0'?'selected':''}>Other</option></select></label>
   <span class="sp"></span><span id="pg"></span></div><div id="hits">${loading}</div>`;
  $('#ds').onchange=e=>go('/search',{q:term,kind,ds:e.target.value});
  const r=await A(`/api/search?q=${encodeURIComponent(term)}&kind=${kind}&ds=${ds}&offset=${off}&limit=${per}`);
  if(off===0&&r.total!=null)sessionStorage['tot:'+term+kind+ds]=r.total;const tot=r.total??(+sessionStorage['tot:'+term+kind+ds]||null);
  $('#pg').innerHTML=pager(off,per,tot>=100000?null:tot,r.more)+(tot>=100000?' <span class="pager">100,000+ results</span>':'');wirePager('/search',{q:term,kind,ds},off,per);
  $('#hits').innerHTML=r.items.length?r.items.map(d=>`<a class="hit" href="${d.thread!=null?'#/t/'+d.thread:'#/r/'+d.efta+'?raw=1'}"><span class="m">${esc(d.efta)} · ${esc(dsName(d))} · ${esc(d.cls||d.kind)}${d.date?' · '+fmtD(d.date):''}</span><br>
   <b>${esc(d.title||d.subj||d.efta)}</b>${d.frm&&d.frm.length?`<span class="m"> — ${esc(d.frm.join(', '))}</span>`:''}<p>${d.excerpt}</p></a>`).join(''):`<div class="empty">No matches${S&&S.derive?' in the records processed so far':''}.</div>`;
}
async function route(){const{path,q}=qs();if(path[0]!=="media")stopBrowse();window.scrollTo(0,0);
  try{switch(path[0]){case 't':return thread(path[1]);case 'r':case 'm':case 'd':return record(path[1],q);case 'docs':return docs(q);case 'people':return people(q);
   case 'media':return media(q);case 'datasets':return datasets();case 'gap':return gap();case 'about':return about();case 'search':return search(q);default:return inbox(q)}}
  catch(e){console.error(e);V.innerHTML=`<div class="empty">Couldn't reach the archive server. Please try again in a moment.</div>`}}
(async()=>{
  $('#searchForm').onsubmit=e=>{e.preventDefault();const v=$('#q').value.trim();if(/^EFTA\d{8}$/i.test(v))return go('/r/'+v.toUpperCase());if(v)go('/search',{q:v})};
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$('#q').focus()}});
  if(matchMedia('(max-width:860px)').matches)$('#q').placeholder='Search the files';
  $('#menuBtn').onclick=()=>document.body.classList.toggle('nav');
  addEventListener('hashchange',route);route();
  try{S=await A('/api/stats');let tot=0,ok=0,thr=S.derive.threads||0,doc=0,av=0,img=0;
   for(const b of S.by){tot+=b.n;if(b.status==='ok')ok+=b.n;if(b.cls==='doc')doc+=b.n;if(b.kind!=='pdf')av+=b.n;if(b.cls==='image')img+=b.n}
   $('#nInbox').textContent=fmtN(thr);$('#nDocs').textContent=fmtN(doc);$('#nMedia').textContent=fmtN(av+img);$('#nPeople').textContent=fmtN(S.derive.people||0);
   $('#topCount').textContent=`${fmtN(tot)} official records · ${fmtN(ok)} processed`;}catch(e){}
})();
