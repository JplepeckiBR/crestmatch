// CrestMatch prototype UI. Vanilla JS, state in localStorage (best effort).
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = p => p>=.995 ? '100%' : p<.005 && p>0 ? '<1%' : Math.round(p*100)+'%';
const TERM_LABEL = {pick:'Pick of clutch', loan:'Loan / lease'};
const KEY='crestmatch.v2';
let uidN=0; const uid=()=>++uidN;

function fresh(){ return { meId:'me-sable', mine:JSON.parse(JSON.stringify(MY_GECKOS)), filters:DEFAULT_FILTERS(),
  swiped:{}, hist:{}, requests:{}, ranks:{}, chosen:{}, view:'swipe', sort:'odds' }; }
let S = (()=>{ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.mine) return Object.assign(fresh(),s); }catch(e){} return fresh(); })();
const save = ()=>{ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} };

const me = ()=> S.mine.find(g=>g.id===S.meId) || S.mine[0];
const bucket = k => (S[k][me().id] ||= (k==='hist'||k==='ranks' ? [] : {}));
const L = id => LISTINGS.find(l=>l.id===id);
const ev = l => evaluate(me(), l, S.filters);
function pool(){ return candidatesFor(me(), LISTINGS, S.filters); }
function deck(){ const sw=bucket('swiped'); const p=pool(); return {...p, deck:p.shown.filter(x=>!sw[x.l.id])}; }

// ---------- requests (owner response is simulated) ----------
function sendRequest(l){
  const reqs=bucket('requests'); if(reqs[l.id]) return;
  const pref=Object.entries(S.filters.terms).filter(([,v])=>v).map(([k])=>k);
  const term = pref.find(k=>l.terms[k]) || Object.keys(l.terms)[0];
  const now=Date.now();
  const mine=healthStatus(me().health).level;
  const accept = mine==='cleared' ? (l.seed%10)<7 : (l.seed%10)<3;
  reqs[l.id]={at:now, decideAt:now+2500+(l.seed%5)*1400, accept, status:'pending', term, myHealth:mine,
    reason: accept?'':(mine==='cleared'?'Already booked this season':'Asked for a current negative fecal from you first')};
  if(mine!=='cleared') toast(`${me().name}'s health record isn't cleared yet, so owners are more likely to decline`, false);
}
function tick(){
  let changed=false; const now=Date.now();
  for(const meId in S.requests) for(const [lid,r] of Object.entries(S.requests[meId])){
    if(r.status==='pending' && now>=r.decideAt){ r.status=r.accept?'accepted':'declined'; changed=true;
      if(r.accept){ (S.ranks[meId] ||= []).includes(lid) || S.ranks[meId].push(lid); }
      if(meId===S.meId) toast(r.accept ? `${L(lid).breeder} accepted your request for ${L(lid).name}` : `${L(lid).breeder} declined ${L(lid).name}: ${r.reason||'no reason given'}`, r.accept);
    }
  }
  if(changed){ save(); render(); }
}
setInterval(tick, 700);

// ---------- small renderers ----------
function genePills(l, cls='gene'){
  const g=geneLabel(l.genes); const t=l.traits;
  return (g.length?g:['No tracked genes']).map(x=>`<span class="${cls}">${esc(x)}</span>`).join('') + t.map(x=>`<span class="${cls} t">${esc(x)}</span>`).join('');
}
function bars(e, n=3){
  const top=e.res.classes.slice(0,n);
  const rest=e.res.classes.length-n;
  return top.map(c=>`<div class="bar"><div><i style="width:${(c.p*100).toFixed(1)}%"></i><span>${esc(mmLabel(c.label))}</span></div><b>${pct(c.p)}</b></div>`).join('')
    + (rest>0?`<div class="hint" style="color:rgba(255,255,255,.55);margin-top:4px">+${rest} more outcomes · tap ⓘ</div>`:'');
}
const goalSet = ()=>Object.values(S.filters.target).some(v=>v!=null);
function goalName(){ const t=S.filters.target, parts=[]; for(const loc of LOCI) if(t[loc.id]!=null) parts.push(t[loc.id]==='++'?`no ${loc.name}`:loc.pheno[t[loc.id]]); return mmLabel(parts.join(' '))||'—'; }
function terms(l){ return Object.keys(l.terms).map(k=>`<span class="term">${TERM_LABEL[k]}</span>`).join(''); }
const where = l => `${l.city} · ${l.miles} mi${l.miles>S.filters.maxMiles?' · ships':''}`;

function cardHTML(x, depth){
  const {l,ev:e}=x;
  const sc=1-depth*.045, ty=depth*14;
  return `<div class="card" data-id="${l.id}" style="z-index:${10-depth};transform:translateY(${ty}px) scale(${sc});${depth>1?'opacity:0':''}">
    <div class="pic">${galleryHTML(l,'c'+l.id)}</div>
    <div class="pills">${healthBadge(l.health)}${l.proven?'<span class="prov">✓ Proven</span>':''}</div>
    <button class="more" data-act="info" data-id="${l.id}" aria-label="Details">i</button>
    <div class="stamp like">REQUEST</div><div class="stamp nope">PASS</div>
    <div class="grad"></div>
    <div class="info">
      <div class="why">${esc(whyLine(l,e).join(' · '))}</div>
      <h2>${esc(l.name)} <small>${l.weight} g · ${Math.floor(l.ageMonths/12)}y ${l.ageMonths%12}m</small></h2>
      <div class="sub">${esc(l.breeder)} · ${esc(where(l))}</div>
      <div class="genes">${genePills(l)}</div>
      <div class="odds"><div class="ttl"><span>Babies with ${esc(me().name)}</span>${e.odds!=null?`<span class="tgt">Goal ${pct(e.odds)}</span>`:''}</div>${bars(e)}</div>
      ${e.warns.length?`<div class="hint" style="color:#f3cf86">⚠ ${esc(e.warns[0])}</div>`:''}
      <div class="terms">${terms(l)}</div>
      ${l.photos[0]?.credit?`<div class="credit">Photos ${esc(l.photos[0].credit.replace(/, some rights reserved.*$/,''))} · ${esc(l.photos[0].license)} · iNaturalist</div>`:''}
    </div></div>`;
}

const thumbFull = a => a.photos&&a.photos.length?`<img src="${esc(a.photos[0].src)}" alt="">`:geckoSVG(a,uid());

// goal panel: compare what's left in the deck with every partner that passes the filters
function goalNote(deckLeft, shown){
  const best = arr => arr.reduce((b,x)=>(x.ev.odds||0)>(b?b.ev.odds||0:-1)?x:b, null);
  const all=best(shown), left=best(deckLeft);
  if(!all || !(all.ev.odds>0)) return `None of the ${shown.length} partners that pass your filters can produce this in one generation. You'd need to keep a baby and pair it later (2 generations), or loosen the filters.`;
  if(!left || (left.ev.odds||0) < all.ev.odds) return `Best left to swipe: ${left?pct(left.ev.odds||0):'none'}. ${esc(all.l.name)} gives ${pct(all.ev.odds)}, but you've already swiped on him${all.l.sex==='F'?'r':''}.`.replace('on him' + 'r','on her');
  return `Best in deck: ${esc(left.l.name)}, ${pct(left.ev.odds)} of eggs.`;
}

// one-line reason to swipe right: best outcome, health, proven, distance
function whyLine(l,e){
  const out=[];
  if(e.odds!=null) out.push(`${pct(e.odds)} ${goalName()} babies`);
  else { const c=e.res.classes.find(c=>!/^Normal/.test(c.label)); if(c) out.push(`${pct(c.p)} ${mmLabel(c.label)}`); }
  const h=healthStatus(l.health); out.push(h.level==='cleared'?'Health cleared':h.level==='risk'?'Health risk':'Health: needs check');
  if(l.proven) out.push('Proven');
  out.push(l.miles>S.filters.maxMiles?'Ships':`${l.miles} mi`);
  return out;
}

// ---------- views ----------
function sideHTML(){
  const f=S.filters, sex=me().sex==='F'?'M':'F';
  const seg=(id)=>`<div class="fg"><label>${GENE_FILTERS[id].label}</label><div class="seg">${GENE_FILTERS[id].opts.map(([v,t])=>`<button class="${f.genes[id]===v?'on':''}" data-act="gene" data-k="${id}" data-v="${v}">${t}</button>`).join('')}</div></div>`;
  const goalSel=(loc)=>{ const opts=[['','Any'],...BUY[loc.id].filter(g=>!(loc.lethal||[]).includes(g)).map(g=>[g, g==='++'?'None':mmLabel(loc.pheno[g])]).filter(([g])=>!(loc.hidden||[]).includes(g))];
    return `<label>${loc.name}<select data-act="goal" data-k="${loc.id}">${opts.map(([v,t])=>`<option value="${v}" ${(f.target[loc.id]??'')===v?'selected':''}>${t}</option>`).join('')}</select></label>`; };
  return `
    <h3>Breeding goal</h3>
    <div class="goal"><div class="g2">${LOCI.map(goalSel).join('')}</div>
      <div class="hint">Ranks the deck by the share of eggs that hit this look. Polygenic traits can't be predicted.</div></div>
    <h3>Health</h3>
    <div class="fg"><div class="seg">${[['cleared','Cleared only'],['norisk','Hide risks'],['any','Show all']].map(([v,t])=>`<button class="${f.health===v?'on':''}" data-act="health" data-v="${v}">${t}</button>`).join('')}</div>
      <div class="hint">“Cleared” means two negative fecals run by a vet, a current vet exam and a closed collection.</div></div>
    <h3>Genetics (hard filters)</h3>
    ${['lw','cs','ax','ph','ss'].map(seg).join('')}
    <div class="hint">“Het” includes 50% and 66% Pos Het animals.</div>
    <h3>Traits <span style="text-transform:none;letter-spacing:0;font-weight:600">· tap: must · twice: exclude</span></h3>
    <div class="chips">${TRAITS.map(t=>{const v=f.traits[t]||0;return `<button class="chip ${v===1?'in':v===-1?'out':''}" data-act="trait" data-k="${esc(t)}">${esc(t)}</button>`;}).join('')}</div>
    <div class="hint">Polygenic: shown as listed by the breeder.</div>
    <h3>Deal</h3>
    ${Object.entries(TERM_LABEL).map(([k,t])=>`<label class="tg"><input type="checkbox" data-act="term" data-k="${k}" ${f.terms[k]?'checked':''}> ${t}</label>`).join('')}
    <h3>Animal</h3>
    <div class="row">Min weight (${sex==='M'?'males':'females'})<span><input type="range" min="25" max="55" value="${f.minWeight[sex]}" data-act="weight" data-k="${sex}"> <b id="wv">${f.minWeight[sex]} g</b></span></div>
    <div class="row">Max distance<span><input type="range" min="10" max="400" step="10" value="${f.maxMiles}" data-act="miles"> <b id="mv">${f.maxMiles} mi</b></span></div>
    <label class="tg"><input type="checkbox" data-act="ship" ${f.shipping?'checked':''}> Include breeders who ship</label>
    <label class="tg"><input type="checkbox" data-act="proven" ${f.provenOnly?'checked':''}> Proven breeders only</label>
    <button class="reset" data-act="resetf">Reset filters</button>`;
}

function swipeHTML(){
  const {deck:d, blocked, shown}=deck();
  const reqs=bucket('requests'); const sentN=Object.keys(reqs).length;
  const block = blocked.length ? `<div class="blockbar"><span class="bt"><b>${blocked.length} hidden for safety:</b> ${blocked.map(b=>esc(b.l.name)).join(', ')}. ${esc(me().name)} is Lilly White, and Lilly × Lilly loses ${pct(blocked[0].ev.lethal)} of eggs to the lethal super form.</span></div>`:'';
  const cards = d.length ? d.slice(0,3).map((x,i)=>cardHTML(x,i)).reverse().join('')
    : `<div class="empty"><div><h4>${shown.length?'You\'ve seen every match':'No animals pass your filters'}</h4><p>${shown.length?'Loosen filters or rewind to swipe again.':'Every hard filter has to pass. Try “Any” on one gene, or widen distance.'}</p>
       ${shown.length?'<button class="btn" data-act="rewind">Rewind deck</button>':'<button class="btn" data-act="resetf">Reset filters</button>'}</div></div>`;
  const recent=Object.entries(reqs).sort((a,b)=>b[1].at-a[1].at).slice(0,5);
  return `<div class="swipe"><div class="deckcol">
      <div class="status"><span>${d.length} to review · ${shown.length} match filters</span><button class="mfilter chip" data-act="openf">Filters</button></div>
      ${block}
      <div class="deck" id="deck">${d.length?cards:''}</div>${d.length?'':cards}
      ${d.length?`<div class="actions">
        <button class="act sm undo" data-act="undo" title="Undo">↺</button>
        <button class="act no" data-act="pass" title="Pass (←)">✕</button>
        <button class="act yes" data-act="like" title="Send request (→)">♥</button>
        <button class="act sm info" data-act="info" data-id="${d[0].l.id}" title="Details (↑)">i</button></div>
      <div class="keys">← pass · → request · ↑ profile · space next photo · Z undo · tap photo edges to flip</div>`:''}
    </div>
    <aside class="rail">
      <div class="panel"><h4>Pairing for</h4><div class="me"><div class="thumb">${thumbHTML(me())}</div><div><b>${esc(me().name)}</b><small>${me().sex==='F'?'Female':'Male'} · ${me().weight} g · ${esc(geneLabel(me().genes).join(', ')||'No tracked genes')}</small></div></div>
        <button class="lnk mh" data-act="mprof" data-id="${me().id}" data-t="health">${healthBadge(me().health)} <span>${esc((()=>{const h=healthStatus(me().health);return h.risks[0]||h.gaps[0]||'Ready to pair';})())}</span></button></div>
      ${goalSet()?`<div class="panel"><h4>Goal</h4><b>${esc(goalName())}</b><div class="muted">${goalNote(d,shown)}</div></div>`:''}
      <div class="panel"><h4>Requests (${sentN})</h4>${recent.length?recent.map(([lid,r])=>miniReq(lid,r)).join(''):'<div class="muted">Swipe right to send a pairing request. The owner accepts or declines.</div>'}</div>
    </aside></div>`;
}
function stLabel(r){ return r.status==='pending'?'<span class="spin"></span>Reviewing':r.status==='accepted'?'Accepted':'Declined'; }
function miniReq(lid,r){ const l=L(lid); return `<div class="mini"><div class="thumb">${thumbHTML(l)}</div><div><b>${esc(l.name)}</b><div class="muted">${TERM_LABEL[r.term]}</div></div><span class="st ${r.status}">${stLabel(r)}</span></div>`; }

function browseHTML(){
  const {shown, blocked}=pool(); const reqs=bucket('requests');
  const arr=[...shown];
  const s=S.sort;
  if(s==='near') arr.sort((a,b)=>a.l.miles-b.l.miles);
  if(s==='heavy') arr.sort((a,b)=>b.l.weight-a.l.weight);
  if(s==='name') arr.sort((a,b)=>a.l.name.localeCompare(b.l.name));
  return `<div class="browse"><div class="bhead"><h2>${me().sex==='F'?'Males':'Females'} for ${esc(me().name)}</h2><span class="cnt">${arr.length} results${blocked.length?` · ${blocked.length} hidden (lethal)`:''}</span>
    <button class="mfilter chip" data-act="openf">Filters</button>
    <select data-act="sort"><option value="odds" ${s==='odds'?'selected':''}>Best goal odds</option><option value="near" ${s==='near'?'selected':''}>Nearest</option><option value="heavy" ${s==='heavy'?'selected':''}>Heaviest</option><option value="name" ${s==='name'?'selected':''}>Name</option></select></div>
    ${arr.length?`<div class="grid">${arr.map(({l,ev:e})=>{ const r=reqs[l.id];
      return `<button class="tile" data-act="info" data-id="${l.id}"><div class="pic">${thumbFull(l)}<span class="thb">${healthBadge(l.health)}</span>${e.odds!=null?`<span class="pill g">Goal ${pct(e.odds)}</span>`:''}${r?`<span class="stt">${r.status==='pending'?'Requested':r.status==='accepted'?'Accepted':'Declined'}</span>`:''}</div>
      <div class="tb"><div class="nm">${esc(l.name)} <em>${l.sex==='M'?'♂':'♀'} ${l.weight} g</em></div>
      <div class="gl">${esc(mmTitle(l))}</div><div class="tr">${esc(whyLine(l,e).slice(0,2).join(' · '))}</div>
      <div class="by"><span>${esc(l.breeder)}</span><span>${l.miles} mi</span></div></div></button>`;}).join('')}</div>`
    :`<div class="empty" style="max-width:none;aspect-ratio:auto;padding:60px"><div><h4>No animals pass your filters</h4><button class="btn" data-act="resetf">Reset filters</button></div></div>`}</div>`;
}

function requestsHTML(){
  const reqs=Object.entries(bucket('requests')).sort((a,b)=>b[1].at-a[1].at);
  const grp=st=>reqs.filter(([,r])=>r.status===st);
  const row=([lid,r])=>{ const l=L(lid); return `<div class="item"><div class="thumb">${thumbHTML(l)}</div><div class="mid"><b>${esc(l.name)}</b> <span class="muted">${l.weight} g · ${esc(l.breeder)}</span><div>${esc(geneLabel(l.genes).join(' · ')||'No tracked genes')} · Proposed: ${TERM_LABEL[r.term]} (${esc(l.terms[r.term])})</div></div>
    <div class="right"><span class="st ${r.status}">${stLabel(r)}${r.status==='declined'&&r.reason?`<br><small class="muted">${esc(r.reason)}</small>`:''}</span><button class="btn ghost" data-act="info" data-id="${lid}">View</button></div></div>`; };
  const sec=(t,a)=>a.length?`<div class="sect">${t} (${a.length})</div>${a.map(row).join('')}`:'';
  return `<div class="list"><h2>Requests</h2><p class="lead">Every right swipe asks the owner for a pairing on your proposed terms. Owners answer within seconds here. That part is simulated.</p>
    ${reqs.length? sec('Waiting on owner',grp('pending'))+sec('Accepted',grp('accepted'))+sec('Declined',grp('declined')) : '<div class="muted">No requests yet for '+esc(me().name)+'. Go swipe.</div>'}</div>`;
}

function shortlistHTML(){
  const ranks=bucket('ranks'); const reqs=bucket('requests'); const ch=S.chosen[me().id];
  if(ch){ const l=L(ch.lid), e=ev(l);
    return `<div class="list"><div class="panel done"><div class="big">🦎♥🦎</div><h2>${esc(me().name)} × ${esc(l.name)}</h2>
      <p class="lead">${esc(l.breeder)} · ${esc(l.city)} · ${TERM_LABEL[ch.term]}: ${esc(l.terms[ch.term])}</p>
      <table class="off" style="max-width:420px;margin:0 auto 18px;text-align:left">${e.res.classes.slice(0,5).map(c=>`<tr><td>${esc(mmLabel(c.label))}</td><td>${pct(c.p)}</td></tr>`).join('')}</table>
      <button class="btn rust" data-act="contact">Message ${esc(l.breeder)}</button> <button class="btn ghost" data-act="unchoose">Change partner</button></div></div>`; }
  return `<div class="list"><h2>Shortlist</h2><p class="lead">Owners who said yes. Rank them, then choose one partner for ${esc(me().name)}.</p>
    ${ranks.length? ranks.map((lid,i)=>{ const l=L(lid), e=ev(l); return `<div class="item"><span class="rank">${i+1}</span><div class="arrows"><button data-act="up" data-i="${i}" ${i?'':'disabled'}>▲</button><button data-act="down" data-i="${i}" ${i<ranks.length-1?'':'disabled'}>▼</button></div>
      <div class="thumb">${thumbHTML(l)}</div><div class="mid"><b>${esc(l.name)}</b> <span class="muted">${l.weight} g${l.proven?' · proven':''} · ${l.miles} mi</span><div>${esc(geneLabel(l.genes).join(' · ')||'No tracked genes')}${e.odds!=null?` · <span class="tgt">Goal ${pct(e.odds)}</span>`:''}</div><div>${TERM_LABEL[reqs[lid].term]}: ${esc(l.terms[reqs[lid].term])}</div></div>
      <div class="right"><button class="btn ghost" data-act="info" data-id="${lid}">View</button><button class="btn ${i===0?'rust':''}" data-act="choose" data-id="${lid}">Choose</button></div></div>`; }).join('')
      : `<div class="muted">Nothing yet. Accepted requests land here.</div>`}</div>`;
}

function mineHTML(){
  const sel=(g,loc)=>{ const cur=Object.keys(g.genes[loc.id]||{'++':1})[0]; return `<label>${loc.name}<select data-act="mg" data-id="${g.id}" data-k="${loc.id}">${loc.genos.filter(x=>!(loc.lethal||[]).includes(x)).map(x=>`<option value="${x}" ${x===cur?'selected':''}>${x==='++'?'None':loc.pheno[x]}</option>`).join('')}</select></label>`; };
  return `<div class="list" style="max-width:1000px"><h2>My geckos</h2><p class="lead">The animals you're pairing. Genes here drive every offspring prediction.</p>
    <div class="mine">${S.mine.map(g=>`<div class="mcard"><div class="hd"><button class="thumb" data-act="mprof" data-id="${g.id}" data-t="overview">${thumbHTML(g)}</button><div style="flex:1"><input value="${esc(g.name)}" data-act="mname" data-id="${g.id}"><div class="muted">${g.sex==='F'?'Female':'Male'} · ${esc(g.note||'')}</div></div></div>
      <div class="gr">${LOCI.map(loc=>sel(g,loc)).join('')}<label>Weight (g)<input type="number" value="${g.weight}" data-act="mw" data-id="${g.id}"></label></div>
      <div class="mrow"><button class="chip" data-act="mprof" data-id="${g.id}" data-t="overview">Photos (${(g.photos||[]).length})</button><button class="chip" data-act="mprof" data-id="${g.id}" data-t="lineage">Lineage (${Object.keys(g.lineage||{}).length})</button><button class="chip hbtn" data-act="mprof" data-id="${g.id}" data-t="health">${healthBadge(g.health)}</button></div>
      <button class="btn ${g.id===S.meId?'rust':'ghost'}" data-act="pairfor" data-id="${g.id}">${g.id===S.meId?'Pairing for this one':'Find a partner'}</button></div>`).join('')}</div>
    <div class="row" style="justify-content:flex-start;gap:8px;margin-top:16px"><button class="btn" data-act="addgecko">+ Add a gecko</button><button class="btn ghost" data-act="wipe">Reset to demo geckos</button></div></div>`;
}

function render(){
  const reqs=bucket('requests'); const accepted=Object.values(reqs).filter(r=>r.status==='accepted').length;
  const tabs=[['swipe','Discover'],['browse','Browse'],['requests','Requests',Object.values(reqs).filter(r=>r.status==='pending').length],['shortlist','Shortlist',accepted],['mine','My geckos']];
  $('#top').innerHTML = `<div class="logo"><i>🦎</i>CrestMatch<span class="demo" title="Listings, breeders, health records and pedigrees are fictional. Photos: real geckos, CC-licensed from iNaturalist.">Demo · fictional listings</span></div>
    <nav class="tabs">${tabs.map(([k,t,b])=>`<button class="tab ${S.view===k?'on':''}" data-act="view" data-k="${k}">${t}${b?`<span class="badge">${b}</span>`:''}</button>`).join('')}</nav>
    <label class="for"><span>Pairing for</span><select data-act="me">${S.mine.map(g=>`<option value="${g.id}" ${g.id===S.meId?'selected':''}>${esc(g.name)}</option>`).join('')}</select></label>`;
  const showSide = S.view==='swipe'||S.view==='browse';
  $('#main').style.gridTemplateColumns = showSide?'':'1fr';
  $('#side').style.display = showSide?'':'none';
  if(showSide){ const sc=$('#side').scrollTop; $('#side').innerHTML=sideHTML(); $('#side').scrollTop=sc; }
  $('#view').innerHTML = ({swipe:swipeHTML, browse:browseHTML, requests:requestsHTML, shortlist:shortlistHTML, mine:mineHTML})[S.view]();
  if(S.view==='swipe') bindDrag();
}

// ---------- swipe mechanics ----------
function topCard(){ const c=[...document.querySelectorAll('#deck .card')]; return c[c.length-1]; }
function decide(dir){
  const c=topCard(); if(!c) return; const l=L(c.dataset.id);
  bucket('swiped')[l.id]=dir; bucket('hist').push(l.id);
  if(dir==='like') sendRequest(l);
  save();
  c.style.transform=`translate(${dir==='like'?600:-600}px,-40px) rotate(${dir==='like'?24:-24}deg)`; c.style.opacity='0';
  c.querySelector(dir==='like'?'.like':'.nope').style.opacity=1;
  setTimeout(render, 260);
}
function undo(){ const h=bucket('hist'); const id=h.pop(); if(!id) return; const sw=bucket('swiped');
  if(sw[id]==='like'){ const r=bucket('requests')[id]; if(r&&r.status==='pending') delete bucket('requests')[id]; }
  delete sw[id]; save(); render(); }
function bindDrag(){
  const c=topCard(); if(!c) return;
  let x0=0,y0=0,dx=0,dy=0,ex=0,down=false;
  c.addEventListener('pointerdown',e=>{ if(e.target.closest('button')) return; down=true; x0=ex=e.clientX; y0=e.clientY; c.classList.add('drag'); c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove',e=>{ if(!down) return; ex=e.clientX; dx=e.clientX-x0; dy=e.clientY-y0;
    c.style.transform=`translate(${dx}px,${dy*.3}px) rotate(${dx/18}deg)`;
    c.querySelector('.like').style.opacity=Math.max(0,Math.min(1,dx/90)); c.querySelector('.nope').style.opacity=Math.max(0,Math.min(1,-dx/90)); });
  const up=()=>{ if(!down) return; down=false; c.classList.remove('drag');
    if(Math.abs(dx)>110) decide(dx>0?'like':'pass');
    else if(Math.abs(dx)<4&&Math.abs(dy)<4){ const r=c.getBoundingClientRect(), fx=(ex-r.left)/r.width, g=c.querySelector('.gal');
      if(fx<.33) stepGal(g,-1); else if(fx>.67) stepGal(g,1); else openProfile('listing', c.dataset.id); c.style.transform=''; }
    else { c.style.transform=''; c.querySelectorAll('.stamp').forEach(s=>s.style.opacity=0); }
    dx=dy=0; };
  c.addEventListener('pointerup',up); c.addEventListener('pointercancel',up);
}

// ---------- modal ----------
function modal(html){ const m=document.createElement('div'); m.className='scrim'; m.innerHTML=html; m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('[data-act=close]')) m.remove(); }); document.body.appendChild(m); return m; }
function chooseModal(id){
  const l=L(id), r=bucket('requests')[id];
  const m=modal(`<div class="modal" style="grid-template-columns:1fr;max-width:460px"><div class="body"><h2 style="font-size:22px">Choose ${esc(l.name)}?</h2>
    <div class="muted">This tells ${esc(l.breeder)} you're going ahead on the terms below.</div>
    <div class="sect" style="margin:4px 0 0">Before the animals meet</div>
    <div class="cklist">${[`Both animals have a negative fecal from the last 30 days (${esc(l.name)}: ${esc(healthStatus(l.health).label.toLowerCase())}, ${esc(me().name)}: ${esc(healthStatus(me().health).label.toLowerCase())})`,
      'Vet records exchanged with the other owner','The visiting animal gets its own tub, dishes and tools, with no shared décor or substrate','Visitor is re-quarantined and re-tested after it comes home'].map(t=>`<label><input type="checkbox" class="ck"> <span>${t}</span></label>`).join('')}</div>
    <div class="sect" style="margin:4px 0 0">Terms</div>
    <div class="choice">${Object.entries(l.terms).map(([k,v])=>`<label><input type="radio" name="t" value="${k}" ${k===r.term?'checked':''}> <span><b>${TERM_LABEL[k]}</b><br><span class="muted">${esc(v)}</span></span></label>`).join('')}</div>
    <div class="foot"><button class="btn ghost" data-act="close">Cancel</button><button class="btn rust" data-act="confirm">Confirm partner</button></div></div></div>`);
  const cf=m.querySelector('[data-act=confirm]'); cf.disabled=true;
  m.querySelectorAll('.ck').forEach(c=>c.onchange=()=>{ cf.disabled=[...m.querySelectorAll('.ck')].some(x=>!x.checked); });
  cf.onclick=()=>{ S.chosen[me().id]={lid:id, term:m.querySelector('input[name=t]:checked').value}; save(); m.remove(); render(); };
}
let toastT; function toast(msg, good){ let t=$('#toast'); t.textContent=msg; t.style.background=good?'var(--like)':'var(--ink)'; t.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('on'),2600); }

// ---------- events ----------
document.addEventListener('click', e=>{
  const b=e.target.closest('[data-act]'); if(!b || b.closest('.scrim')) return;
  const a=b.dataset.act, k=b.dataset.k, f=S.filters;
  if(a==='view'){ S.view=k; }
  else if(a==='gene'){ f.genes[k]=b.dataset.v; }
  else if(a==='health'){ f.health=b.dataset.v; }
  else if(a==='mprof'){ openProfile('mine', b.dataset.id, {tab:b.dataset.t}); return; }
  else if(a==='trait'){ const v=f.traits[k]||0; const n=v===0?1:v===1?-1:0; if(n) f.traits[k]=n; else delete f.traits[k]; }
  else if(a==='resetf'){ S.filters=DEFAULT_FILTERS(); }
  else if(a==='like'){ decide('like'); return; } else if(a==='pass'){ decide('pass'); return; }
  else if(a==='undo'){ undo(); return; }
  else if(a==='info'){ openProfile('listing', b.dataset.id); return; }
  else if(a==='rewind'){ S.swiped[me().id]={}; S.hist[me().id]=[]; }
  else if(a==='openf'){ $('#side').classList.add('open'); return; }
  else if(a==='up'||a==='down'){ const r=bucket('ranks'), i=+b.dataset.i, j=a==='up'?i-1:i+1; [r[i],r[j]]=[r[j],r[i]]; }
  else if(a==='choose'){ chooseModal(b.dataset.id); return; }
  else if(a==='unchoose'){ delete S.chosen[me().id]; }
  else if(a==='contact'){ toast('Demo: this would open a chat with the breeder', true); return; }
  else if(a==='pairfor'){ S.meId=b.dataset.id; S.view='swipe'; }
  else if(a==='wipe'){ S=fresh(); S.onboarded=true; }
  else if(a==='addgecko'){ onboard(false); return; }
  else return;
  save(); // ---------- first run: "add your gecko" ----------
const GENE_PICK = {
  lw:[['++','No'],['L+','Lilly White']],
  cs:[['++','None'],['C+','Cappuccino'],['S+','Sable']],
  ax:[['++','No'],['h50','50% Het'],['h66','66% Het'],['a+','Het'],['aa','Visual']],
  ph:[['++','No'],['h50','50% Het'],['h66','66% Het'],['p+','Het'],['pp','Visual']],
  ss:[['++','No'],['s+','Soft Scale']],
};
function pickToDist(id,v){ const het={ax:'a+',ph:'p+'}[id];
  if(v==='h50') return {[het]:.5,'++':.5}; if(v==='h66') return {[het]:2/3,'++':1/3}; return {[v]:1}; }
function onboard(first){
  S.onboarded=true; save();
  const m=modal(`<div class="modal onb" style="grid-template-columns:1fr;max-width:520px"><div class="body">
    <div class="muted">${first?'Welcome to CrestMatch':'Add a gecko'}</div>
    <h2 style="font-size:24px">Who are we finding a partner for?</h2>
    <p class="muted" style="margin:0">30 seconds. Genes are what the odds are based on. If you're not sure about a het, pick “No”, since hets can't be seen.</p>
    <div class="nf one">
      <label>Name<input id="ob-name" placeholder="e.g. Pollen" maxlength="40"></label>
      <label>Sex<select id="ob-sex"><option value="F">Female</option><option value="M">Male</option></select></label>
      <label>Weight (g)<input id="ob-w" type="number" inputmode="decimal" placeholder="e.g. 42"></label>
      ${LOCI.map(loc=>`<label>${loc.name}<select data-ob="${loc.id}">${GENE_PICK[loc.id].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      <label class="wide">Main diet <span class="muted">(optional)</span><input id="ob-diet" placeholder="e.g. Pangea Watermelon + dubias"></label>
    </div>
    <label class="addph" style="height:44px;align-self:flex-start">+ Add photos (optional)<input type="file" id="ob-ph" accept="image/*" multiple hidden></label>
    <div id="ob-phn"></div>
    <div class="foot" style="flex-wrap:wrap"><button class="btn rust" id="ob-go">Start matching</button>${first?'<button class="btn ghost" data-act="close">Skip, explore with demo geckos</button>':'<button class="btn ghost" data-act="close">Cancel</button>'}</div>
  </div></div>`);
  let photos=[];
  const drawPh=()=>{ m.querySelector('#ob-phn').innerHTML = photos.length ? `<div class="obth">${photos.map((p,i)=>`<span><img src="${esc(p.src)}" alt=""><button type="button" data-rm="${i}" aria-label="Remove photo">×</button></span>`).join('')}</div>` : ''; };
  m.querySelector('#ob-ph').onchange=e=>readImages(e.target.files).then(ph=>{ photos.push(...ph); drawPh(); e.target.value=''; });
  m.querySelector('#ob-phn').onclick=e=>{ const b=e.target.closest('[data-rm]'); if(b){ photos.splice(+b.dataset.rm,1); drawPh(); } };
  m.querySelector('#ob-go').onclick=()=>{
    const name=m.querySelector('#ob-name').value.trim()||'My gecko';
    const genes={}; m.querySelectorAll('[data-ob]').forEach(sel=>{ if(sel.value!=='++') genes[sel.dataset.ob]=pickToDist(sel.dataset.ob,sel.value); });
    const diet=m.querySelector('#ob-diet').value.trim();
    const g={ id:'me-'+Date.now(), name, sex:m.querySelector('#ob-sex').value, weight:+m.querySelector('#ob-w').value||0, ageMonths:0, base:'buckskin',
      traits:[], genes, photos, note:'Added by you', lineage:{}, offspring:[], diet:{main:diet, insects:[], freq:''},
      health:{fecals:[], vetExam:null, verified:false, lastAddition:null, weightTrend:'stable', collectionPositive:false, lastMeal:null} };
    S.mine = first ? [g] : [...S.mine, g]; S.meId=g.id; S.view='swipe'; m.remove();
    if(!trySave()) return; render(); toast(`Matching for ${name}. Add health records in My geckos to get more yeses.`, true);
  };
  setTimeout(()=>m.querySelector('#ob-name').focus(),50);
}
render();
if(!S.onboarded) onboard(true);
});
document.addEventListener('click', e=>{ const s=$('#side'); if(s.classList.contains('open') && !e.target.closest('#side') && !e.target.closest('[data-act=openf]')) s.classList.remove('open'); });
document.addEventListener('change', e=>{
  const b=e.target.closest('[data-act]'); if(!b) return; const a=b.dataset.act, f=S.filters;
  if(a==='me'){ S.meId=b.value; }
  else if(a==='term'){ f.terms[b.dataset.k]=b.checked; }
  else if(a==='ship'){ f.shipping=b.checked; } else if(a==='proven'){ f.provenOnly=b.checked; }
  else if(a==='goal'){ f.target[b.dataset.k]=b.value||null; }
  else if(a==='sort'){ S.sort=b.value; }
  else if(a==='weight'){ f.minWeight[b.dataset.k]=+b.value; } else if(a==='miles'){ f.maxMiles=+b.value; }
  else if(a==='mg'){ const g=S.mine.find(x=>x.id===b.dataset.id); g.genes[b.dataset.k]={[b.value]:1}; }
  else if(a==='mw'){ S.mine.find(x=>x.id===b.dataset.id).weight=+b.value||0; }
  else if(a==='mname'){ S.mine.find(x=>x.id===b.dataset.id).name=b.value||'Unnamed'; }
  else return;
  save(); // ---------- first run: "add your gecko" ----------
const GENE_PICK = {
  lw:[['++','No'],['L+','Lilly White']],
  cs:[['++','None'],['C+','Cappuccino'],['S+','Sable']],
  ax:[['++','No'],['h50','50% Het'],['h66','66% Het'],['a+','Het'],['aa','Visual']],
  ph:[['++','No'],['h50','50% Het'],['h66','66% Het'],['p+','Het'],['pp','Visual']],
  ss:[['++','No'],['s+','Soft Scale']],
};
function pickToDist(id,v){ const het={ax:'a+',ph:'p+'}[id];
  if(v==='h50') return {[het]:.5,'++':.5}; if(v==='h66') return {[het]:2/3,'++':1/3}; return {[v]:1}; }
function onboard(first){
  S.onboarded=true; save();
  const m=modal(`<div class="modal onb" style="grid-template-columns:1fr;max-width:520px"><div class="body">
    <div class="muted">${first?'Welcome to CrestMatch':'Add a gecko'}</div>
    <h2 style="font-size:24px">Who are we finding a partner for?</h2>
    <p class="muted" style="margin:0">30 seconds. Genes are what the odds are based on. If you're not sure about a het, pick “No”, since hets can't be seen.</p>
    <div class="nf one">
      <label>Name<input id="ob-name" placeholder="e.g. Pollen" maxlength="40"></label>
      <label>Sex<select id="ob-sex"><option value="F">Female</option><option value="M">Male</option></select></label>
      <label>Weight (g)<input id="ob-w" type="number" inputmode="decimal" placeholder="e.g. 42"></label>
      ${LOCI.map(loc=>`<label>${loc.name}<select data-ob="${loc.id}">${GENE_PICK[loc.id].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      <label class="wide">Main diet <span class="muted">(optional)</span><input id="ob-diet" placeholder="e.g. Pangea Watermelon + dubias"></label>
    </div>
    <label class="addph" style="height:44px;align-self:flex-start">+ Add photos (optional)<input type="file" id="ob-ph" accept="image/*" multiple hidden></label>
    <div id="ob-phn"></div>
    <div class="foot" style="flex-wrap:wrap"><button class="btn rust" id="ob-go">Start matching</button>${first?'<button class="btn ghost" data-act="close">Skip, explore with demo geckos</button>':'<button class="btn ghost" data-act="close">Cancel</button>'}</div>
  </div></div>`);
  let photos=[];
  const drawPh=()=>{ m.querySelector('#ob-phn').innerHTML = photos.length ? `<div class="obth">${photos.map((p,i)=>`<span><img src="${esc(p.src)}" alt=""><button type="button" data-rm="${i}" aria-label="Remove photo">×</button></span>`).join('')}</div>` : ''; };
  m.querySelector('#ob-ph').onchange=e=>readImages(e.target.files).then(ph=>{ photos.push(...ph); drawPh(); e.target.value=''; });
  m.querySelector('#ob-phn').onclick=e=>{ const b=e.target.closest('[data-rm]'); if(b){ photos.splice(+b.dataset.rm,1); drawPh(); } };
  m.querySelector('#ob-go').onclick=()=>{
    const name=m.querySelector('#ob-name').value.trim()||'My gecko';
    const genes={}; m.querySelectorAll('[data-ob]').forEach(sel=>{ if(sel.value!=='++') genes[sel.dataset.ob]=pickToDist(sel.dataset.ob,sel.value); });
    const diet=m.querySelector('#ob-diet').value.trim();
    const g={ id:'me-'+Date.now(), name, sex:m.querySelector('#ob-sex').value, weight:+m.querySelector('#ob-w').value||0, ageMonths:0, base:'buckskin',
      traits:[], genes, photos, note:'Added by you', lineage:{}, offspring:[], diet:{main:diet, insects:[], freq:''},
      health:{fecals:[], vetExam:null, verified:false, lastAddition:null, weightTrend:'stable', collectionPositive:false, lastMeal:null} };
    S.mine = first ? [g] : [...S.mine, g]; S.meId=g.id; S.view='swipe'; m.remove();
    if(!trySave()) return; render(); toast(`Matching for ${name}. Add health records in My geckos to get more yeses.`, true);
  };
  setTimeout(()=>m.querySelector('#ob-name').focus(),50);
}
render();
if(!S.onboarded) onboard(true);
});
document.addEventListener('input', e=>{ const b=e.target; if(b.dataset.act==='weight') $('#wv').textContent=b.value+' g'; if(b.dataset.act==='miles') $('#mv').textContent=b.value+' mi'; });
document.addEventListener('keydown', e=>{
  const sc=document.querySelector('.scrim');
  if(sc){ if(e.key==='Escape') sc.remove(); const g=sc.querySelector('.gbox .gal'); if(g&&!/INPUT|SELECT/.test(document.activeElement?.tagName)){ if(e.key==='ArrowLeft') stepGal(g,-1); if(e.key==='ArrowRight') stepGal(g,1); } return; }
  if(S.view!=='swipe' || /INPUT|SELECT/.test(document.activeElement?.tagName)) return;
  if(e.key==='ArrowRight') decide('like'); else if(e.key==='ArrowLeft') decide('pass');
  else if(e.key==='ArrowUp'){ const c=topCard(); if(c){ e.preventDefault(); openProfile('listing', c.dataset.id);} }
  else if(e.key===' '){ const c=topCard(); if(c){ e.preventDefault(); stepGal(c.querySelector('.gal'),1);} }
  else if(e.key==='z'||e.key==='Z') undo();
});
// ---------- first run: "add your gecko" ----------
const GENE_PICK = {
  lw:[['++','No'],['L+','Lilly White']],
  cs:[['++','None'],['C+','Cappuccino'],['S+','Sable']],
  ax:[['++','No'],['h50','50% Het'],['h66','66% Het'],['a+','Het'],['aa','Visual']],
  ph:[['++','No'],['h50','50% Het'],['h66','66% Het'],['p+','Het'],['pp','Visual']],
  ss:[['++','No'],['s+','Soft Scale']],
};
function pickToDist(id,v){ const het={ax:'a+',ph:'p+'}[id];
  if(v==='h50') return {[het]:.5,'++':.5}; if(v==='h66') return {[het]:2/3,'++':1/3}; return {[v]:1}; }
function onboard(first){
  S.onboarded=true; save();
  const m=modal(`<div class="modal onb" style="grid-template-columns:1fr;max-width:520px"><div class="body">
    <div class="muted">${first?'Welcome to CrestMatch':'Add a gecko'}</div>
    <h2 style="font-size:24px">Who are we finding a partner for?</h2>
    <p class="muted" style="margin:0">30 seconds. Genes are what the odds are based on. If you're not sure about a het, pick “No”, since hets can't be seen.</p>
    <div class="nf one">
      <label>Name<input id="ob-name" placeholder="e.g. Pollen" maxlength="40"></label>
      <label>Sex<select id="ob-sex"><option value="F">Female</option><option value="M">Male</option></select></label>
      <label>Weight (g)<input id="ob-w" type="number" inputmode="decimal" placeholder="e.g. 42"></label>
      ${LOCI.map(loc=>`<label>${loc.name}<select data-ob="${loc.id}">${GENE_PICK[loc.id].map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      <label class="wide">Main diet <span class="muted">(optional)</span><input id="ob-diet" placeholder="e.g. Pangea Watermelon + dubias"></label>
    </div>
    <label class="addph" style="height:44px;align-self:flex-start">+ Add photos (optional)<input type="file" id="ob-ph" accept="image/*" multiple hidden></label>
    <div id="ob-phn"></div>
    <div class="foot" style="flex-wrap:wrap"><button class="btn rust" id="ob-go">Start matching</button>${first?'<button class="btn ghost" data-act="close">Skip, explore with demo geckos</button>':'<button class="btn ghost" data-act="close">Cancel</button>'}</div>
  </div></div>`);
  let photos=[];
  const drawPh=()=>{ m.querySelector('#ob-phn').innerHTML = photos.length ? `<div class="obth">${photos.map((p,i)=>`<span><img src="${esc(p.src)}" alt=""><button type="button" data-rm="${i}" aria-label="Remove photo">×</button></span>`).join('')}</div>` : ''; };
  m.querySelector('#ob-ph').onchange=e=>readImages(e.target.files).then(ph=>{ photos.push(...ph); drawPh(); e.target.value=''; });
  m.querySelector('#ob-phn').onclick=e=>{ const b=e.target.closest('[data-rm]'); if(b){ photos.splice(+b.dataset.rm,1); drawPh(); } };
  m.querySelector('#ob-go').onclick=()=>{
    const name=m.querySelector('#ob-name').value.trim()||'My gecko';
    const genes={}; m.querySelectorAll('[data-ob]').forEach(sel=>{ if(sel.value!=='++') genes[sel.dataset.ob]=pickToDist(sel.dataset.ob,sel.value); });
    const diet=m.querySelector('#ob-diet').value.trim();
    const g={ id:'me-'+Date.now(), name, sex:m.querySelector('#ob-sex').value, weight:+m.querySelector('#ob-w').value||0, ageMonths:0, base:'buckskin',
      traits:[], genes, photos, note:'Added by you', lineage:{}, offspring:[], diet:{main:diet, insects:[], freq:''},
      health:{fecals:[], vetExam:null, verified:false, lastAddition:null, weightTrend:'stable', collectionPositive:false, lastMeal:null} };
    S.mine = first ? [g] : [...S.mine, g]; S.meId=g.id; S.view='swipe'; m.remove();
    if(!trySave()) return; render(); toast(`Matching for ${name}. Add health records in My geckos to get more yeses.`, true);
  };
  setTimeout(()=>m.querySelector('#ob-name').focus(),50);
}
render();
if(!S.onboarded) onboard(true);
