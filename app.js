'use strict';
const API='https://epstein-api.217-216-52-191.sslip.io';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], V=$('#view');
let TOK=localStorage.getItem('eat')||'';
const cache=new Map();
function A(p){const u=API+p;if(!cache.has(u))cache.set(u,fetch(u,{headers:{Authorization:'Bearer '+TOK}}).then(r=>{if(r.status===401){gate();throw new Error('auth')}if(!r.ok)throw new Error(r.status);return r.json()}).catch(e=>{cache.delete(u);throw e}));return cache.get(u)}
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=n=>Number(n||0).toLocaleString('en-US');
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const D=d=>{if(!d)return'Undated';const[y,m,dd]=d.slice(0,10).split('-');return m?`${MON[+m-1]} ${+dd}, ${y}`:y};
const B=b=>!b?'':b>1e9?(b/1e9).toFixed(1)+' GB':b>1e6?(b/1e6).toFixed(1)+' MB':Math.round(b/1e3)+' KB';
const SECN={'house-oversight-first-production':'House Oversight · DOJ first production','house-oversight-estate-batch-7':'House Oversight · Estate Batch 7','bop-video-footage':'DOJ · BOP video footage','foia-florida':'DOJ · FOIA Florida','maxwell-proffer':'DOJ · Maxwell proffer'};
const dsN=r=>r.ds?'Data Set '+r.ds:(SECN[r.section]||('DOJ · '+(r.section||'other release').replace(/-/g,' ')));
const ORG={epstein:'From Epstein’s email & devices',doj:'Produced by DOJ / FBI',unsorted:'Unsorted'};
const ORGD={epstein:'Files that sit directly behind an email to or from Epstein’s accounts in DOJ’s numbering, i.e. that email’s attachments.',doj:'FBI search-warrant photographs (Data Set 1), Bureau of Prisons and MCC footage (Data Set 8 video, earlier DOJ disclosures), and media that follows an FBI or BOP record.',unsorted:'Everything no rule could place with confidence. Nothing is sorted by hand.'};
let S=null, PEOPLE=null;
/* ---------- password gate (checked on the server) ---------- */
function gate(){$('#gate').hidden=false;document.body.classList.add('locked');setTimeout(()=>$('#pw').focus(),50)}
$('#gateForm').onsubmit=async e=>{e.preventDefault();const m=$('#gateMsg');m.textContent='Checking…';
 try{const r=await fetch(API+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('#pw').value})});const j=await r.json();
  if(!r.ok){m.textContent=j.error||'Wrong password';return}
  TOK=j.token;localStorage.setItem('eat',TOK);cache.clear();m.textContent='';$('#gate').classList.add('open');setTimeout(()=>{$('#gate').hidden=true;$('#gate').classList.remove('open')},900);document.body.classList.remove('locked');boot()}
 catch(_){m.textContent='Could not reach the server'}};
(()=>{const g=$('.gate-run');let s='';for(let i=0;i<260;i++)s+='EFTA'+String(Math.floor(Math.random()*2.73e6)).padStart(8,'0')+' ';g.textContent=s})();
/* ---------- routing ---------- */
function setApp(k){$$('#apps a').forEach(a=>a.classList.toggle('on',a.dataset.app===k));const on=$('#apps a.on'),bar=$('#appsBar');if(on){bar.style.width=on.offsetWidth+'px';bar.style.transform=`translateX(${on.offsetLeft}px)`;bar.style.opacity=1}else bar.style.opacity=0}
function hero(kick,title,sub,extra=''){return`<section class="hero"><p class="kick">${kick}</p><h1 class="ht">${title.split(' ').map((w,i)=>`<span style="--d:${i*70}ms">${esc(w)}</span>`).join(' ')}</h1>${sub?`<p class="hs">${sub}</p>`:''}${extra}</section>`}
function tabs(list,cur){return`<nav class="tabs">${list.map(([h,l,n])=>`<a href="${h}" class="${h===cur?'on':''}">${l}${n!=null?`<em>${N(n)}</em>`:''}</a>`).join('')}</nav>`}
function reveal(){const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{rootMargin:'0px 0px -5% 0px'});$$('.rv',V).forEach((el,i)=>{el.style.setProperty('--i',i%12);io.observe(el)})}
function count(el){const t=+el.dataset.n,st=performance.now();const f=now=>{const p=Math.min(1,(now-st)/1200),e=1-Math.pow(1-p,3);el.textContent=N(Math.round(t*e));if(p<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
async function route(){if(!TOK)return gate();closeViewer(true);GR=null;loadSaves();const h=location.hash.slice(1)||'/jmail/inbox';const[p,qs]=h.split('?');const q=new URLSearchParams(qs||'');const a=p.split('/').filter(Boolean);
 V.innerHTML='<div class="loading"><i></i></div>';window.scrollTo(0,0);
 try{if(!S)S=await A('/api/meta');
  if(a[0]==='jmail')await mail('jmail',a[1]||'inbox',q);
  else if(a[0]==='case')await mail('case','',q);
  else if(a[0]==='t')await thread(+a[1]);
  else if(a[0]==='photos'||a[0]==='videos')await media(a[0],a[1]||'epstein',q);
  else if(a[0]==='drive')await drive(a[1],a[2]&&decodeURIComponent(a[2]),q);
  else if(a[0]==='people')await people(q);
  else if(a[0]==='p')await person(+a[1],q);
  else if(a[0]==='r')await recordPage(a[1]);
  else if(a[0]==='search')await search(q);
  else if(a[0]==='saved')await saved(q);
  else location.hash='#/jmail/inbox';
 }catch(e){if(e.message!=='auth')V.innerHTML=`<section class="hero"><h1 class="ht">Something went wrong</h1><p class="hs">${esc(e.message)}</p></section>`}
 V.focus({preventScroll:true});reveal();$$('[data-n]',V).forEach(count)}
window.addEventListener('hashchange',route);
const CL=()=>((S&&S.derive&&S.derive.classes)||{apps:{},media:{},drive:{}});
/* ---------- mail ---------- */
async function mail(app,box,q){setApp(app);const off=+q.get('o')||0,L=50;
 const r=await A(`/api/threads?app=${app}${box?'&box='+box:''}&offset=${off}&limit=${L}`);const c=CL().apps;
 const head=app==='jmail'?hero('JMail',box==='sent'?'Sent by Epstein':'Epstein’s inbox','Threads where jeevacation@gmail.com, jeeproject@yahoo.com or another Epstein account is the sender or a recipient. Sent means Epstein wrote the first message.',`<div class="bign"><b data-n="${(c.jmail_inbox||0)+(c.jmail_sent||0)}">0</b><span>threads</span></div>`)+tabs([['#/jmail/inbox','Inbox',c.jmail_inbox],['#/jmail/sent','Sent',c.jmail_sent]],'#/jmail/'+box)
  :hero('Case Files Mail','Everyone else’s email','Government, lawyer and third-party email in the releases with no Epstein account on any message.',`<div class="bign"><b data-n="${c.case||0}">0</b><span>threads</span></div>`);
 V.innerHTML=head+`<section class="list">${r.items.map(t=>`<a class="row rv" href="#/t/${t.id}"><span class="r-who">${esc(t.f||t.who[0]||'No sender shown')}${t.n>1?` <em>${t.n}</em>`:''}</span><span class="r-main"><b>${esc(t.subj||'(no subject)')}</b><span>${esc(t.snippet||'')}</span></span><span class="r-date">${D(t.last)}</span>${t.efta?starBtn(t.efta,'pdf'):''}</a>`).join('')||'<p class="empty">Nothing here.</p>'}</section>`+pager(r.total,off,L,q);bindStars(V)}
function pager(total,off,L,q){if(total<=L)return'';const mk=o=>{const u=new URLSearchParams(q);u.set('o',o);return'#'+location.hash.slice(1).split('?')[0]+'?'+u};
 return`<nav class="pager"><a class="${off?'':'dis'}" href="${mk(Math.max(0,off-L))}">‹ Newer</a><span>${N(off+1)}–${N(Math.min(total,off+L))} of ${N(total)}</span><a class="${off+L<total?'':'dis'}" href="${mk(off+L)}">Older ›</a></nav>`}
async function loadPeople(){if(!PEOPLE){const r=await A('/api/people?limit=5000');PEOPLE=new Map(r.items.map(p=>[p.name,p.id]))}return PEOPLE}
const pl=n=>PEOPLE&&PEOPLE.has(n)?`<a href="#/p/${PEOPLE.get(n)}">${esc(n)}</a>`:esc(n);
async function thread(id){const[t]=await Promise.all([A('/api/thread/'+id),loadPeople()]);
 const je=t.messages.some(m=>[...m.frm,...m.too,...m.cc].includes('Jeffrey Epstein'));setApp(je?'jmail':'case');
 V.innerHTML=`<section class="hero thin"><p class="kick">${je?'JMail':'Case Files Mail'} · ${t.n} message${t.n>1?'s':''}</p><h1 class="ht sm">${esc(t.subj||'(no subject)')}</h1></section><section class="msgs">${t.messages.map((m,i)=>{const b=m.body||{hdr:{},body:''};
  return`<article class="msg rv"><header><div><b>${(m.frm.length?m.frm:[b.hdr&&b.hdr.From||'No sender shown']).map(pl).join(', ')}</b><span>to ${m.too.map(pl).join(', ')||'—'}${m.cc.length?' · cc '+m.cc.map(pl).join(', '):''}</span></div><time>${D(m.date)}</time></header>
  <div class="mbody">${esc(b.body||'')}</div><footer>${acts(m,'#/t/'+id)}</footer></article>`}).join('')}</section>`;
 LIST=t.messages;bindActs();bindStars(V)}
/* actions shown on every item */
function acts(r){return`<button class="act" data-open="${r.efta}" data-kind="${r.kind}">View DOJ file</button><button class="act" data-rep="${r.efta}" data-url="${esc(r.url)}">Report</button>${starBtn(r.efta,r.kind,'txt')}<span class="act-id">${esc(r.efta)} · ${esc(dsN(r))}</span>`}
let LIST=[],GR=null;
function bindActs(){$$('[data-open]',V).forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const i=LIST.findIndex(x=>x.efta===b.dataset.open&&x.kind===b.dataset.kind);openViewer(i<0?[{efta:b.dataset.open,kind:b.dataset.kind}]:LIST,Math.max(0,i))});
 $$('[data-rep]',V).forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();report(b.dataset.rep,b.dataset.url)})}
/* ---------- photos & videos ---------- */
async function media(kind,origin,q){setApp(kind);const k=kind==='photos'?'photo':'video',L=120;const c=CL().media;const tot=o=>c[k+'_'+o]||0;
 const r=await A(`/api/media2?k=${k}&origin=${origin}&offset=0&limit=${L}&total=${tot(origin)}`);
 V.innerHTML=hero(kind==='photos'?'JPhotos':'JVideos',ORG[origin],ORGD[origin],`<div class="bign"><b data-n="${r.total}">0</b><span>${kind==='photos'?'photo records':'video &amp; audio files'}</span></div>`)
 +tabs(['epstein','doj','unsorted'].map(o=>[`#/${kind}/${o}`,ORG[o],tot(o)]),`#/${kind}/${origin}`)
 +`<section class="pwall" id="pwall"></section><div class="wallend" id="wallend"><i></i></div>`;
 LIST=r.items.slice();GR={kind,k,origin,total:r.total,off:LIST.length,L,busy:false,wall:$('#pwall')};
 addTiles(r.items);
 const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting))moreTiles()},{rootMargin:'1400px 0px'});io.observe($('#wallend'));
 if(LIST.length)setTimeout(()=>{const t=$('.tile',V);t&&t.focus({preventScroll:true})},50)}
function tileHTML(m,i){const vid=m.kind==='video';
 return`<div class="tile" tabindex="0" role="button" data-i="${i}" aria-label="${esc(m.efta)}"><div class="tile-img" data-th="${m.efta}" data-kind="${m.kind}"><span class="tile-wait"></span>${vid?'<span class="tile-play">▶</span>':''}</div>
 <div class="tile-cap"><span class="mono">${esc(m.efta)}<small class="tile-src">${esc(dsN(m))}</small></span><span class="tile-act">${starBtn(m.efta,m.kind)}<button class="ico" data-rep="${m.efta}" data-url="${esc(m.url||'')}" aria-label="Report" title="Report">⚑</button></span></div></div>`}
function addTiles(items){const base=GR.wall.children.length;GR.wall.insertAdjacentHTML('beforeend',items.map((m,j)=>tileHTML(m,base+j)).join(''));
 [...GR.wall.children].slice(base).forEach(t=>{THO.observe(t);t.onclick=e=>{const b=e.target.closest('[data-rep]');if(b){e.preventDefault();report(b.dataset.rep,b.dataset.url);return}if(e.target.closest('.ico'))return;openViewer(LIST,+t.dataset.i)};
  t.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openViewer(LIST,+t.dataset.i)}}});bindStars(GR.wall)}
async function moreTiles(){if(!GR||GR.busy||GR.off>=GR.total)return;GR.busy=true;const g=GR;
 try{const r=await A(`/api/media2?k=${g.k}&origin=${g.origin}&offset=${g.off}&limit=${g.L}&total=${g.total}`);if(GR!==g)return;LIST.push(...r.items);g.off+=r.items.length;addTiles(r.items)}catch(e){}
 g.busy=false;if(g.off>=g.total){const w=$('#wallend');if(w){w.classList.add('done');w.textContent=`${N(g.total)} records`}}}
/* preview queue: at most 5 live fetches at a time, only for tiles near the viewport; backs off on justice.gov 403/429 */
const THQ={max:5,run:0,q:[],pause:0,near:new Set()};
const THO=new IntersectionObserver(es=>{es.forEach(x=>{const box=x.target.querySelector('.tile-img');if(!box)return;
  if(x.isIntersecting){THQ.near.add(x.target);if(!box.dataset.st){box.dataset.st='q';THQ.q.push(x.target)}}else THQ.near.delete(x.target)});pumpTh()},{rootMargin:'600px 0px'});
function pumpTh(){if(Date.now()<THQ.pause){setTimeout(pumpTh,THQ.pause-Date.now()+50);return}
 while(THQ.run<THQ.max&&THQ.q.length){const t=THQ.q.shift();const b=t.querySelector('.tile-img');if(!t.isConnected)continue;if(!THQ.near.has(t)){if(b.dataset.st==='q')delete b.dataset.st;continue}
  THQ.run++;loadThumb(t).finally(()=>{THQ.run--;pumpTh()})}}
async function loadThumb(t){const box=t.querySelector('.tile-img');const e=box.dataset.th,k=box.dataset.kind;box.dataset.st='run';
 const r=await fetch(`${API}/thumb/${e}?kind=${k}&t=${encodeURIComponent(TOK)}`,{cache:'no-store'}).catch(()=>null);
 if(!box.isConnected)return;
 if(!r){box.dataset.st='err';tileMsg(box,'Preview unavailable','Retry');return}
 if(r.status===200&&(r.headers.get('content-type')||'').includes('image')){const blob=await r.blob();const u=URL.createObjectURL(blob);box.dataset.st='ok';
  box.innerHTML=`<img alt="" src="${u}">`+(k==='video'?'<span class="tile-play">▶</span>':'');box.querySelector('img').onload=()=>box.classList.add('got');return}
 if(r.status===410){box.dataset.st='gone';tileMsg(box,'Removed by DOJ','');box.classList.add('gone');return}
 if(r.status===401){gate();return}
 if(r.status===415){box.dataset.st='none';tileMsg(box,k==='audio'?'Audio file':'No preview','');return}
 const ra=+(r.headers.get('retry-after')||30);THQ.pause=Date.now()+Math.min(120,ra)*1000;box.dataset.st='retry';tileMsg(box,'justice.gov is busy','Retry')}
function tileMsg(box,h,act){const play=box.querySelector('.tile-play');box.innerHTML=`<span class="tile-msg"><b>${h}</b>${act?`<button class="tile-retry">${act}</button>`:''}</span>`;if(play)box.appendChild(play);
 const rb=box.querySelector('.tile-retry');if(rb)rb.onclick=e=>{e.stopPropagation();delete box.dataset.st;box.innerHTML='<span class="tile-wait"></span>';THQ.q.push(box.closest('.tile'));pumpTh()}}
/* keyboard + Xbox D-pad navigation across the grid */
function cols(w){const ts=[...w.children];if(!ts.length)return 1;const top=ts[0].offsetTop;let c=0;for(const t of ts){if(t.offsetTop!==top)break;c++}return c||1}
function gridMove(dir){const w=$('#pwall');if(!w)return;const ts=[...w.children];if(!ts.length)return;const f=document.activeElement;let i=ts.indexOf(f.closest?f.closest('.tile'):null);
 const c=cols(w);if(i<0)i=0;else{const n={left:i-1,right:i+1,up:i-c,down:i+c}[dir];if(n<0)return;if(n>=ts.length){moreTiles();return}i=n}
 ts[i].focus();ts[i].scrollIntoView({block:'nearest',behavior:'smooth'})}
/* ---------- saves (server-side, shared by everyone signed in with the password) ---------- */
const SAVES=new Map();const sk=(e,k)=>e+'|'+(k||'pdf');
async function loadSaves(){if(!TOK)return;try{const r=await fetch(API+'/api/saves',{headers:{Authorization:'Bearer '+TOK},cache:'no-store'});if(!r.ok)return;const j=await r.json();SAVES.clear();j.items.forEach(x=>SAVES.set(sk(x.efta,x.kind),x));paintStars()}catch(e){}}
function starBtn(e,k,txt){const on=SAVES.has(sk(e,k));return`<button class="ico star${txt?' txt':''}${on?' on':''}" data-star="${e}" data-kind="${k||'pdf'}" aria-pressed="${on}" aria-label="${on?'Saved':'Save'}" title="${on?'Saved':'Save'}">${on?'★':'☆'}${txt?(on?' Saved':' Save'):''}</button>`}
function paintStars(root=document){$$('[data-star]',root).forEach(b=>{const on=SAVES.has(sk(b.dataset.star,b.dataset.kind));b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.innerHTML=(on?'★':'☆')+(b.classList.contains('txt')?(on?' Saved':' Save'):'')})}
function showSave(){const m=VL[VI],el=$('#vSave');if(!m||!el)return;el.innerHTML=starBtn(m.efta,m.kind,'txt');delete $('button',el).dataset.b;bindStars(el)}
function bindStars(root=document){$$('[data-star]',root).forEach(b=>{if(b.dataset.b)return;b.dataset.b=1;b.onclick=async e=>{e.preventDefault();e.stopPropagation();const key=sk(b.dataset.star,b.dataset.kind),rm=SAVES.has(key);
  if(rm)SAVES.delete(key);else SAVES.set(key,{efta:b.dataset.star,kind:b.dataset.kind});paintStars();b.classList.add('pop');setTimeout(()=>b.classList.remove('pop'),400);
  try{await fetch(API+'/api/saves',{method:'POST',headers:{Authorization:'Bearer '+TOK,'Content-Type':'application/json'},body:JSON.stringify({efta:b.dataset.star,kind:b.dataset.kind,remove:rm})})}catch(x){}}})}
const APPN={jmail:'JMail',case:'Case Files Mail',photos:'JPhotos',videos:'JVideos',drive:'JDrive'};
async function saved(q){setApp('saved');const f=q.get('app')||'';
 const r=await fetch(API+'/api/saves',{headers:{Authorization:'Bearer '+TOK},cache:'no-store'}).then(x=>x.json());SAVES.clear();r.items.forEach(x=>SAVES.set(sk(x.efta,x.kind),x));
 const cnt={};r.items.forEach(x=>cnt[x.app]=(cnt[x.app]||0)+1);const items=r.items.filter(x=>!f||x.app===f);
 V.innerHTML=hero('Saved','Your saved items',`${N(r.items.length)} saved across all apps. Saves live on the server, so they follow you to your Xbox, phone and PC. Only record IDs and your notes are stored, never the files.`)
 +tabs([['#/saved','All',r.items.length],...Object.keys(APPN).map(a=>['#/saved?app='+a,APPN[a],cnt[a]||0])],'#/saved'+(f?'?app='+f:''))
 +`<section class="list">${items.map((m,i)=>`<div class="row rv svi" data-i="${i}" tabindex="0"><span class="r-who mono">${esc(m.efta)}<i class="tag">${esc(APPN[m.app]||'')}</i></span><span class="r-main"><b>${esc(m.subj||m.title||m.efta)}</b><span>${esc(m.url||'')}</span>
   <input class="note" data-note="${i}" maxlength="280" placeholder="Add a short note" value="${esc(m.note||'')}"></span><span class="r-date">${D(m.date)}<button class="act sm" data-rep="${m.efta}" data-url="${esc(m.url||'')}">Report</button>${starBtn(m.efta,m.kind)}</span></div>`).join('')||'<p class="empty">Nothing saved yet. Tap the ☆ on any email, photo, video or document.</p>'}</section>`;
 LIST=items;bindActs();bindStars(V);
 $$('.svi',V).forEach(row=>{const open=e=>{if(e.target.closest('.ico,.note,[data-rep]'))return;const m=items[+row.dataset.i];if((m.app==='jmail'||m.app==='case')&&m.tid!=null)location.hash='#/t/'+m.tid;else openViewer(items,+row.dataset.i)};row.onclick=open;row.onkeydown=e=>{if(e.key==='Enter')open(e)}});
 $$('.note',V).forEach(inp=>inp.onchange=async()=>{const m=items[+inp.dataset.note];await fetch(API+'/api/saves',{method:'POST',headers:{Authorization:'Bearer '+TOK,'Content-Type':'application/json'},body:JSON.stringify({efta:m.efta,kind:m.kind,note:inp.value})}).catch(()=>{});inp.classList.add('ok');setTimeout(()=>inp.classList.remove('ok'),900)})}
/* ---------- drive ---------- */
async function drive(ds,t,q){setApp('drive');
 if(ds===undefined){const r=await A('/api/drive');const by={};for(const f of r.folders)(by[f.ds]=by[f.ds]||[]).push(f);
  V.innerHTML=hero('JDrive','Every document, filed','Non-email documents in folders by DOJ data set, then by type. Types come from keyword rules on each document’s first page.')+
  `<section class="folders">${Object.keys(by).sort((a,b)=>a-b).map(d=>{const fs=by[d],n=fs.reduce((s,f)=>s+f.n,0);return`<div class="fold rv"><a class="fold-h" href="#/drive/${d}"><b>${d==0?'Other DOJ releases':'Data Set '+d}</b><em>${N(n)}</em></a><div class="fold-s">${fs.map(f=>`<a href="#/drive/${d}/${encodeURIComponent(f.t)}">${esc(f.t)} <em>${N(f.n)}</em></a>`).join('')}</div></div>`}).join('')}</section>`;return}
 const off=+q.get('o')||0,L=100;const r=await A(`/api/drive?ds=${ds}${t?'&t='+encodeURIComponent(t):''}&offset=${off}&limit=${L}`);
 V.innerHTML=`<section class="hero thin"><p class="kick"><a href="#/drive">JDrive</a> / ${ds==0?'Other DOJ releases':'Data Set '+ds}${t?' / '+esc(t):''}</p><h1 class="ht sm">${esc(t||(ds==0?'Other DOJ releases':'Data Set '+ds))}</h1><p class="hs">${N(r.total)} documents</p></section>`+
 `<section class="list">${r.items.map((m,i)=>`<a class="row rv drow" href="#" data-i="${i}"><span class="r-who mono">${m.efta}</span><span class="r-main"><b>${esc(m.title||'Untitled document')}</b><span>${esc(m.dt)} · ${N(m.pages)} page${m.pages>1?'s':''}</span></span><span class="r-date">${D(m.date)}<button class="act sm" data-rep="${m.efta}" data-url="${esc(m.url)}">Report</button>${starBtn(m.efta,m.kind)}</span></a>`).join('')}</section>`+pager(r.total,off,L,q);
 LIST=r.items;bindActs();bindStars(V);$$('.drow',V).forEach(a=>a.onclick=e=>{e.preventDefault();openViewer(LIST,+a.dataset.i)})}
/* ---------- people ---------- */
async function people(q){setApp('people');const s=q.get('q')||'';const r=await A('/api/people?limit=400'+(s?'&q='+encodeURIComponent(s):''));
 V.innerHTML=hero('JPeople','Who wrote to whom','Every name that appears as a sender or recipient on at least two distinct emails. Open a name to see their threads across JMail and Case Files Mail.',`<form class="pq" id="pq"><input name="q" value="${esc(s)}" placeholder="Find a name"></form>`)+
 `<section class="ppl">${r.items.map(p=>`<a class="prow rv" href="#/p/${p.id}"><b>${esc(p.name)}</b><em>${N(p.n)}</em></a>`).join('')}</section>`;
 $('#pq').onsubmit=e=>{e.preventDefault();location.hash='#/people?q='+encodeURIComponent(e.target.q.value)}}
async function person(id,q){setApp('people');const off=+q.get('o')||0,L=50;const[p,r]=await Promise.all([A('/api/person/'+id),A(`/api/threads?person=${id}&offset=${off}&limit=${L}`)]);
 V.innerHTML=hero('JPeople',p.name||'Unknown',`${N(p.n)} emails in the releases. Each thread is tagged with the app it lives in.`)+
 `<section class="list">${r.items.map(t=>{const[a,bx]=(t.ab||'case:').split(':');return`<a class="row rv" href="#/t/${t.id}"><span class="r-who"><i class="tag">${a==='jmail'?'JMail '+(bx==='sent'?'Sent':'Inbox'):'Case Files'}</i></span><span class="r-main"><b>${esc(t.subj||'(no subject)')}</b><span>${esc(t.f)} · ${esc(t.snippet||'')}</span></span><span class="r-date">${D(t.last)}</span></a>`}).join('')}</section>`+pager(r.total,off,L,q)}
/* ---------- record & search ---------- */
async function recordPage(e){const r=await A('/api/record/'+e);setApp('');const m=r.records[0];if(!m){V.innerHTML=hero('Record',e,'Not in the index.');return}
 if(m.thread!=null&&m.cls==='email'){location.replace('#/t/'+m.thread);return}
 V.innerHTML=`<section class="hero thin"><p class="kick">${esc(dsN(m))}</p><h1 class="ht sm">${esc(m.title||m.efta)}</h1></section><section class="msgs"><article class="msg"><footer>${acts(m)}</footer></article></section>`;LIST=r.records;bindActs();openViewer(LIST,0)}
async function search(q){setApp('');const s=q.get('q')||'';$('#q').value=s;const r=await A('/api/search?q='+encodeURIComponent(s)+'&limit=50');
 V.innerHTML=hero('Search',`“${s}”`,`${r.total==null?'':N(r.total)+(r.total>=100000?'+':'')+' matches. '}Emails open as threads; documents open in the viewer.`)+
 `<section class="list">${r.items.map((m,i)=>`<a class="row rv srow" href="${m.thread!=null?'#/t/'+m.thread:'#'}" data-i="${i}"><span class="r-who mono">${m.efta}</span><span class="r-main"><b>${esc(m.subj||m.title||'Untitled')}</b><span>${m.excerpt||''}</span></span><span class="r-date">${D(m.date)}</span></a>`).join('')||'<p class="empty">No matches.</p>'}</section>`;
 LIST=r.items;$$('.srow',V).forEach(a=>a.onclick=e=>{const m=LIST[+a.dataset.i];if(m.thread==null){e.preventDefault();openViewer(LIST,+a.dataset.i)}})}
$('#searchForm').onsubmit=e=>{e.preventDefault();const v=$('#q').value.trim();if(v)location.hash='#/search?q='+encodeURIComponent(v)};
/* ---------- live viewer: every open fetches DOJ's current copy; nothing is stored ---------- */
const VW=$('#viewer'),VB=$('#vBody');let VL=[],VI=0,VTOK=0;
if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
function vurl(m){return`${API}/view/${m.efta}?kind=${m.kind||'pdf'}&t=${encodeURIComponent(TOK)}`}
function openViewer(list,i){VL=list;VI=i;VW.hidden=false;document.body.classList.add('vopen');requestAnimationFrame(()=>VW.classList.add('on'));show()}
function closeViewer(silent){if(VW.hidden)return;VTOK++;VB.innerHTML='';VW.classList.remove('on');VW.hidden=true;document.body.classList.remove('vopen')}
async function show(){const m=VL[VI],my=++VTOK;if(!m)return;
 $('#vTitle').textContent=m.efta;$('#vMeta').textContent=[m.subj||m.title,m.ds!=null?dsN(m):'',m.why].filter(Boolean).join(' · ');
 $('#vPos').textContent=`${VI+1} / ${VL.length}`;showSave();$('#vPrev').disabled=VI<=0;$('#vNext').disabled=VI>=VL.length-1;
 VB.innerHTML='<div class="loading"><i></i></div>';VB.scrollTop=0;
 const pr=await fetch(vurl(m),{headers:{Range:'bytes=0-0'}}).catch(()=>null);if(my!==VTOK)return;
 if(!pr){VB.innerHTML=msg('Could not reach the server','');return}
 if(pr.status===410){VB.innerHTML=msg('Removed by DOJ',`justice.gov no longer serves ${m.efta}. No other copy is shown.`);return}
 if(pr.status===401){closeViewer();gate();return}
 if(!pr.ok){const j=await pr.json().catch(()=>({}));VB.innerHTML=msg('justice.gov did not return this file',esc(j.error||pr.status));return}
 const kind=m.kind||'pdf';
 if(kind==='video'||kind==='audio'){VB.innerHTML=`<div class="vmedia"><${kind} controls autoplay playsinline preload="metadata" controlslist="nodownload" src="${vurl(m)}"></${kind}></div>`;
  const el=VB.querySelector(kind);el.onerror=()=>{if(my===VTOK)VB.insertAdjacentHTML('beforeend',msg('This browser cannot play this format',`The file is .${esc(m.ext||'')}. DOJ released it in that format.`))};return}
 try{const doc=await pdfjsLib.getDocument({url:vurl(m),disableAutoFetch:true,rangeChunkSize:262144}).promise;if(my!==VTOK)return;
  VB.innerHTML=`<div class="pages" id="pgs"></div>`;const box=$('#pgs');const W=Math.min(VB.clientWidth-32,1100);
  const io=new IntersectionObserver(es=>es.forEach(async x=>{if(!x.isIntersecting||x.target.dataset.done)return;x.target.dataset.done=1;io.unobserve(x.target);
   const pg=await doc.getPage(+x.target.dataset.p);if(my!==VTOK)return;const v1=pg.getViewport({scale:1}),sc=W/v1.width,dpr=Math.min(2,window.devicePixelRatio||1),vp=pg.getViewport({scale:sc*dpr});
   const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;cv.style.width=(vp.width/dpr)+'px';x.target.style.minHeight='';x.target.appendChild(cv);await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;x.target.classList.add('in')}),{root:VB,rootMargin:'800px 0px'});
  for(let p=1;p<=doc.numPages;p++){const d=document.createElement('div');d.className='pg';d.dataset.p=p;d.style.minHeight=Math.round(W*1.29)+'px';d.innerHTML=`<span class="pgn">${p} / ${doc.numPages}</span>`;box.appendChild(d);io.observe(d)}
 }catch(e){if(my===VTOK)VB.innerHTML=msg('Could not render this file',esc(e.message||e))}}
const msg=(h,s)=>`<div class="vmsg"><h2>${h}</h2><p>${s}</p></div>`;
function step(d){const n=VI+d;if(n<0||n>=VL.length)return;VI=n;show()}
$('#vPrev').onclick=()=>step(-1);$('#vNext').onclick=()=>step(1);$('#vClose').onclick=()=>closeViewer();
$('#vReport').onclick=()=>{const m=VL[VI];if(m)report(m.efta,m.url)};
document.addEventListener('keydown',e=>{if(!$('#report').hidden){if(e.key==='Escape')$('#report').hidden=true;return}
 if(!VW.hidden){if(e.key==='ArrowRight'){e.preventDefault();step(1)}else if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}else if(e.key==='Escape')closeViewer();return}
 if(VW.hidden&&$('#pwall')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&!(document.activeElement.matches&&document.activeElement.matches('input'))){e.preventDefault();gridMove(e.key.slice(5).toLowerCase());return}
 if(e.key==='/'&&document.activeElement.tagName!=='INPUT'){e.preventDefault();$('#q').focus()}});
let tx=null,ty=0;VW.addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
VW.addEventListener('touchend',e=>{if(tx==null)return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;tx=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx<0?1:-1)});
/* gamepad (Xbox) bumpers and d-pad left/right also page */
let gpPrev={};function gp(){const g=navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null;const b=i=>g&&g.buttons[i]&&g.buttons[i].pressed;if(g&&!VW.hidden){const map={4:-1,5:1,14:-1,15:1};for(const k in map){if(b(+k)&&!gpPrev[k])step(map[k]);gpPrev[k]=b(+k)}if(b(1)&&!gpPrev.b)closeViewer();gpPrev.b=b(1)}
 else if(g&&$('#pwall')&&$('#report').hidden){const m={14:'left',15:'right',12:'up',13:'down'};for(const k in m){if(b(+k)&&!gpPrev['d'+k])gridMove(m[k]);gpPrev['d'+k]=b(+k)}
  if(b(0)&&!gpPrev.a){const t=document.activeElement.closest&&document.activeElement.closest('.tile');if(t)openViewer(LIST,+t.dataset.i)}gpPrev.a=b(0)
  if(b(3)&&!gpPrev.y){const st=document.activeElement.querySelector&&document.activeElement.querySelector('[data-star]');if(st)st.click()}gpPrev.y=b(3)}requestAnimationFrame(gp)}requestAnimationFrame(gp);
/* ---------- report ---------- */
function report(efta,url){const R=$('#report');$('#rpNote').hidden=!/dropbox\.com/.test(url||'');$('#rpId').textContent=efta;$('#rpUrl').textContent=url;
 const body=`Record: ${efta}\nOfficial URL: ${url}\n\nI am requesting an additional redaction or removal of this record to protect a victim's privacy.\nWhat needs to be redacted (page and description):\n\n`;
 $('#rpDoj').href=`mailto:EFTA@usdoj.gov?subject=${encodeURIComponent('Redaction request: '+efta)}&body=${encodeURIComponent(body)}`;
 $('#rpCopy').onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(efta+' '+url);$('#rpCopy').textContent='Copied'};$('#rpCopy').textContent='Copy record and URL';
 R.hidden=false;$('#rpClose').focus()}
$('#rpClose').onclick=()=>$('#report').hidden=true;$('#report').onclick=e=>{if(e.target.id==='report')$('#report').hidden=true};
/* ---------- boot ---------- */
function boot(){route()}
if(!TOK)gate();else boot();
window.addEventListener('resize',()=>setApp(($('#apps a.on')||{}).dataset?.app||''));
