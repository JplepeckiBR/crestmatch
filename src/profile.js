// Profiles: photo galleries, family tree, health record. Used for listings and for your own geckos.
const VIEWS=[{view:null,label:'Full body'},{view:'head',label:'Head & crests'},{view:'body',label:'Dorsal pattern'},{view:'tail',label:'Tail & hips'}];
const GI={};                      // gallery position per key (not persisted)
const LIN={};                     // generated pedigrees per listing
const linOf = l => (LIN[l.id] ||= buildLineage(l));

function photoList(a){ return a.photos&&a.photos.length ? a.photos.map(p=>({src:p.src,label:p.label||'Photo',credit:p.credit||'',uri:p.uri||''})) : VIEWS; }
const creditHTML = p => p&&p.credit ? (p.uri?`<a href="${esc(p.uri)}" target="_blank" rel="noopener">${esc(p.credit)} · iNaturalist</a>`:esc(p.credit)) : '';
const capHTML = (ph,i) => `${i+1} / ${ph.length} · ${esc(ph[i].label)}${ph[i].credit?` · ${creditHTML(ph[i])}`:''}`;
// whole photo, never cropped: a blurred copy fills the frame behind it
function slideHTML(a,ph){ return ph.src ? `<img class="bgf" src="${esc(ph.src)}" alt="" aria-hidden="true" draggable="false"><img class="fit" src="${esc(ph.src)}" alt="${esc(a.name||'')}" draggable="false">` : geckoSVG(a,uid(),ph.view); }
function thumbHTML(a){ return a.photos&&a.photos.length ? `<img src="${esc(a.photos[0].src)}" alt="" draggable="false">` : geckoSVG(a,uid(),1); }
function galleryHTML(a,key){
  const ph=photoList(a), i=Math.min(GI[key]||0,ph.length-1);
  return `<div class="gal" data-gal="${esc(key)}" data-n="${ph.length}">${ph.map((p,k)=>`<div class="sl ${k===i?'on':''}">${slideHTML(a,p)}</div>`).join('')}
    ${ph.length>1?`<div class="dots">${ph.map((p,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>`:''}</div>`;
}
function stepGal(el,dir,to){
  const n=+el.dataset.n, k=el.dataset.gal; if(n<2) return;
  GI[k]= to!=null ? to : ((GI[k]||0)+dir+n)%n;
  el.querySelectorAll('.sl').forEach((s,j)=>s.classList.toggle('on',j===GI[k]));
  el.querySelectorAll('.dots i').forEach((s,j)=>s.classList.toggle('on',j===GI[k]));
  const box=el.parentElement; box.querySelectorAll(':scope > .thumbs button').forEach((b,j)=>b.classList.toggle('on',j===GI[k]));
  const cap=box.querySelector(':scope > .cap'); if(cap && cap.dataset.src){ const a=cap.dataset.src==='mine'?S.mine.find(g=>g.id===cap.dataset.id):L(cap.dataset.id); if(a) cap.innerHTML=capHTML(photoList(a),GI[k]); }
}
function healthBadge(h){ const st=healthStatus(h); return `<span class="hb ${st.level}">${st.label}</span>`; }
const todayISO = () => { const t=new Date(); return new Date(t.getTime()-t.getTimezoneOffset()*6e4).toISOString().slice(0,10); };
const agoTxt = iso => { const d=Math.round((Date.parse(todayISO())-Date.parse(iso))/864e5); return d<=0?'today':d===1?'yesterday':`${d} days ago`; };
const dietLine = a => { const d=a.diet||{}; const bits=[d.main, (d.insects||[]).length?`+ ${d.insects.join(', ').toLowerCase()}`:''].filter(Boolean).join(' ');
  const lm=a.health?.lastMeal; return (bits||'Not set') + (lm?` · ate ${agoTxt(lm)}`:''); };
const fmtDate = iso => iso ? new Date(iso+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : '—';

// resize uploads so a few dozen photos fit in browser storage
function readImages(files){
  return Promise.all([...files].filter(f=>f.type.startsWith('image/')).map(f=>new Promise(res=>{
    const img=new Image(); img.onload=()=>{ const k=Math.min(1,900/Math.max(img.width,img.height)); const c=document.createElement('canvas');
      c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      URL.revokeObjectURL(img.src); res({src:c.toDataURL('image/jpeg',.78), label:'Photo'}); };
    img.onerror=()=>res(null); img.src=URL.createObjectURL(f); }))).then(a=>a.filter(Boolean));
}
function trySave(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); return true; }catch(e){ toast('Browser storage is full. Remove a few photos.', false); return false; } }

// ---------- family tree ----------
const GENS=[[''],['s','d'],['ss','sd','ds','dd'],['sss','ssd','sds','sdd','dss','dsd','dds','ddd']];
function relName(p){ if(!p) return 'This gecko'; const last=p.slice(-1)==='s'?'sire':'dam';
  if(p.length===1) return last==='sire'?'Sire':'Dam';
  return `${p[0]==='s'?'Paternal':'Maternal'} ${p.length===2?'grand':'great-grand'}${last}`; }
const morphOf = n => n.morph || (n.manual ? 'Morph not set' : '') || (n.label && mmLabel(n.label)) || geneLabel(n.genes||{}).join(' ') || 'Normal (no tracked genes)';
// phones: stacked generations instead of a wide branching tree (no sideways scrolling)
function treeListHTML(nodes, sel, editable){
  const names=['Parents','Grandparents','Great-grandparents'];
  const card=(p)=>{ const n=nodes[p];
    if(!n) return `<button class="tn unk" data-node="${p}" ${editable?'':'disabled'}><span>${editable?'+ Add ':''}${relName(p)}</span></button>`;
    return `<button class="tn ${p===sel?'on':''} ${n.sex==='M'?'m':n.sex==='F'?'f':''}" data-node="${p}"><span class="tt">${thumbHTML(n)}</span><span class="tx"><b>${esc(n.name)}</b><small>${esc(morphOf(n))}</small><small class="rel">${relName(p)}</small></span></button>`; };
  return `<div class="gens">${GENS.slice(1).map((paths,g)=>`<div class="gen"><div class="sect" style="margin:10px 0 6px">${names[g]}</div><div class="gengrid">${paths.map(card).join('')}</div></div>`).join('')}</div>`;
}
function treeHTML(nodes, sel, editable){
  if(window.matchMedia && matchMedia('(max-width:600px)').matches) return treeListHTML(nodes, sel, editable);
  const COLW=172, GAP=30, ROWH=52, H=8*ROWH, NH=42, W=4*COLW+3*GAP;
  const pos=(g,i)=>({x:g*(COLW+GAP), y:(i+.5)*(H/2**g)-NH/2});
  let lines='', boxes='';
  GENS.forEach((paths,g)=>paths.forEach((p,i)=>{
    const {x,y}=pos(g,i), n=nodes[p];
    if(g<3) [0,1].forEach(j=>{ const q=pos(g+1,i*2+j); const x1=x+COLW, y1=y+NH/2, x2=q.x, y2=q.y+NH/2, mx=x1+GAP/2;
      lines+=`<path d="M${x1},${y1} H${mx} V${y2} H${x2}" class="${nodes[p+(j?'d':'s')]?'':'dim'}"/>`; });
    const style=`left:${x}px;top:${y}px;width:${COLW}px;height:${NH}px`;
    if(!n) boxes+=`<button class="tn unk" data-node="${p}" style="${style}" ${editable?'':'disabled'}><span>${editable?'+ Add ':''}${relName(p)}</span></button>`;
    else boxes+=`<button class="tn ${p===sel?'on':''} ${n.sex==='M'?'m':n.sex==='F'?'f':''}" data-node="${p}" style="${style}"><span class="tt">${thumbHTML(n)}</span><span class="tx"><b>${esc(n.name)}</b><small>${esc(morphOf(n))}</small></span></button>`;
  }));
  return `<div class="treewrap"><div class="tree" style="width:${W}px;height:${H}px"><svg width="${W}" height="${H}">${lines}</svg>${boxes}</div></div>`;
}

// ---------- profile modal ----------
function openProfile(kind, id, opts={}){
  const mine = kind==='mine';
  const get = ()=> mine ? S.mine.find(g=>g.id===id) : L(id);
  let tab=opts.tab||'overview', sel='';
  const m=modal(`<div class="modal prof"></div>`); const box=m.querySelector('.prof');
  const lineage = ()=>{ const a=get(); if(!mine) return linOf(a);
    const nodes={'':a}; for(const [p,n] of Object.entries(a.lineage||{})) nodes[p]=n; return {nodes, offspring:a.offspring||[], mate:null}; };
  const nodeAt = p => p.startsWith('o') ? lineage().offspring[+p.slice(1)] : lineage().nodes[p];

  function overview(a){
    const e = mine ? null : ev(a), r = mine ? null : bucket('requests')[a.id], sw = mine ? null : bucket('swiped')[a.id];
    const ph=photoList(a); const st=healthStatus(a.health); const lin=lineage();
    const sire=lin.nodes.s, dam=lin.nodes.d;
    return `<div class="ov"><div class="gbox">${galleryHTML(a,'p'+id)}
        ${ph.length>1?`<button class="gnav l" data-p="gprev" aria-label="Previous photo">‹</button><button class="gnav r" data-p="gnext" aria-label="Next photo">›</button>`:''}
        <div class="cap" data-src="${mine?'mine':'listing'}" data-id="${esc(id)}">${capHTML(ph,Math.min(GI['p'+id]||0,ph.length-1))}</div>
        <div class="thumbs">${ph.map((p,k)=>`<button class="${k===(GI['p'+id]||0)?'on':''}" data-p="gto" data-i="${k}">${p.src?`<img src="${esc(p.src)}" alt="">`:geckoSVG(a,uid(),p.view)}${mine&&p.src?`<span class="rm" data-p="rmphoto" data-i="${k}" title="Remove">×</span>`:''}</button>`).join('')}
          ${mine?`<label class="addph">+ Photos<input type="file" accept="image/*" multiple data-p="upload" hidden></label>`:''}</div>
        ${!a.photos?.length?`<div class="hint">${mine?'Illustration until you add photos of your gecko.':'Illustrated stand-in. Real listings carry the breeder\'s own photos.'}</div>`:''}
      </div>
      <div class="ob">
        <div class="genes" style="margin:0">${genePills(a,'chip')}</div>
        <dl class="kv"><dt>Sex · weight</dt><dd>${a.sex==='M'?'Male':'Female'} · ${a.weight} g</dd>
          ${mine?`<dt>Notes</dt><dd>${esc(a.note||'—')}</dd>`:`<dt>Age</dt><dd>${Math.floor(a.ageMonths/12)} y ${a.ageMonths%12} m</dd><dt>Proven</dt><dd>${a.proven?`Yes · ${lin.offspring.length} offspring on record`:'Not yet'}</dd><dt>Breeder</dt><dd>${esc(a.breeder)} · ${esc(a.city)} · ${a.miles} mi${a.ships?' · ships':' · pickup only'}</dd>`}
          <dt>Lineage</dt><dd><button class="lnk" data-p="tab" data-t="lineage">${sire?esc(sire.name):'Unknown'} × ${dam?esc(dam.name):'Unknown'} · family tree →</button></dd>
          <dt>Diet</dt><dd><button class="lnk" data-p="tab" data-t="health">${esc(dietLine(a))} →</button></dd>
          <dt>Health</dt><dd><button class="lnk" data-p="tab" data-t="health">${healthBadge(a.health)} ${esc((st.risks[0]||st.gaps[0]||'All checks passed'))} →</button></dd>
          ${mine?'':Object.entries(a.terms).map(([k,v])=>`<dt>${TERM_LABEL[k]}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        ${mine?'':`<div><div class="sect" style="margin-top:0">Babies with ${esc(me().name)} · per laid egg</div>
          <table class="off">${e.res.classes.map(c=>`<tr><td>${esc(mmLabel(c.label))}${c.hetNotes.length?`<br><small>${c.hetNotes.map(h=>`${pct(h.p)} Het ${h.name}`).join(', ')}</small>`:''}</td><td>${pct(c.p)}</td></tr>`).join('')}
          ${e.lethal?`<tr><td style="color:var(--nope)">Lethal Super Lilly (dies in egg)</td><td style="color:var(--nope)">${pct(e.lethal)}</td></tr>`:''}</table>
          ${e.odds!=null?`<div class="hint">Goal (${esc(goalName())}): <b>${pct(e.odds)}</b> of eggs</div>`:''}</div>
          ${e.warns.map(w=>`<div class="warn">⚠ ${esc(w)}</div>`).join('')}
          ${e.lethal?`<div class="warn">Blocked from your deck: Lilly White × Lilly White.</div>`:''}
          ${st.level==='risk'?`<div class="warn bad">Health risk: ${esc(st.risks.join('; '))}. Hidden from your deck unless you set Health to “Any”.</div>`:''}
          <div class="foot">${r?`<span class="st ${r.status}" style="align-self:center">${stLabel(r)}${r.reason?` · ${esc(r.reason)}`:''}</span>`: e.lethal||a.sex===me().sex? '' : `${sw?'':`<button class="btn ghost" data-p="pass">Pass</button>`}<button class="btn rust" data-p="like">Send pairing request</button>`}</div>`}
      </div></div>`;
  }

  function lineageTab(a){
    const lin=lineage(); const n=nodeAt(sel)||null; const isOff=sel.startsWith('o');
    const panel = (()=>{
      if(sel==='' ) return `<div class="np"><div class="muted">Tap any ancestor or offspring to see their photos and details.${mine?' Tap an empty slot to add one.':''}</div></div>`;
      if(!n && mine) return nodeForm(sel,{});
      if(!n) return '';
      return `<div class="np"><div class="npg">${galleryHTML(n,'n'+id+sel)}${n.photos?.[0]?.credit?`<div class="cap">${creditHTML(n.photos[0])}</div>`:''}</div><div class="npb">
          <div class="muted">${isOff?`Offspring · ${n.year} season`:relName(sel)}</div><h3>${esc(n.name)} <small>${n.sex==='M'?'♂':n.sex==='F'?'♀':''}</small></h3>
          <div><b>${esc(morphOf(n))}</b></div>${n.traits?.length?`<div class="muted">${esc(n.traits.join(', '))}</div>`:''}
          <div class="muted">${esc(n.breeder||'')}${n.year&&!isOff?` · hatched ${n.year}`:''}</div>
          ${mine?`<div style="margin-top:8px">${nodeFields(sel,n)}</div>`:''}</div></div>`;
    })();
    const off = lin.offspring;
    return `<div class="lin">
      <div class="lhead"><div><b>Pedigree</b> <span class="muted">· 3 generations back</span></div>${mine?'<span class="muted">You\'re the breeder here: add ancestors and their photos.</span>':`<span class="muted">${esc(a.breeder)} · ${'verified by breeder'}</span>`}</div>
      ${treeHTML(lin.nodes, sel, mine)}
      ${panel}
      <div class="sect">Past offspring ${off.length?`(${off.length})`:''}</div>
      ${lin.mate?`<div class="muted" style="margin-bottom:8px">With ${esc(lin.mate.name)} (${esc(geneLabel(lin.mate.genes).join(' ')||'normal')}) · ${[...new Set(off.map(o=>o.year))].join(' & ')} seasons</div>`:''}
      ${off.length?`<div class="offg">${off.map((o,i)=>`<button class="tn off ${sel==='o'+i?'on':''}" data-node="o${i}"><span class="tt">${thumbHTML(o)}</span><span class="tx"><b>${esc(o.name)}</b><small>${esc(morphOf(o))} · ${o.year}</small></span></button>`).join('')}</div>`
        : `<div class="muted">${mine?'No clutches logged yet.':'Not proven yet. No offspring on record.'}</div>`}
      ${mine?`<button class="btn ghost" data-p="addoff" style="margin-top:8px">+ Log an offspring</button>`:''}
    </div>`;
  }
  const nodeFields=(p,n)=>`<div class="nf"><label>Name<input data-nf="name" value="${esc(n.name||'')}"></label><label>Morph<input data-nf="morph" value="${esc(n.morph||'')}" placeholder="e.g. Charcoal, Lilly White"></label>
    <label>Breeder<input data-nf="breeder" value="${esc(n.breeder||'')}"></label><label>${p.startsWith('o')?'Season':'Hatched'}<input data-nf="year" type="number" value="${esc(n.year||'')}"></label></div>
    <div class="row" style="justify-content:flex-start;gap:8px"><label class="addph">+ Photos<input type="file" accept="image/*" multiple data-p="nupload" hidden></label>
    ${n.photos?.length?`<button class="btn ghost" data-p="nclearph">Remove photos (${n.photos.length})</button>`:''}<button class="btn ghost" data-p="nremove">Remove ${p.startsWith('o')?'offspring':'ancestor'}</button></div>`;
  const nodeForm=(p,n)=>`<div class="np"><div class="npb" style="width:100%"><div class="muted">${relName(p)}</div><h3>Add ${relName(p).toLowerCase()}</h3>${nodeFields(p,n)}</div></div>`;
  function nodeEdit(p, patch){
    const a=get(); if(p.startsWith('o')){ const o=a.offspring[+p.slice(1)]; Object.assign(o,patch); return; }
    a.lineage ||= {}; const sex=p.slice(-1)==='s'?'M':'F';
    a.lineage[p] = Object.assign(a.lineage[p]||{manual:true, name:relName(p), sex, base:'buckskin', traits:[], genes:{}, photos:[], seed:p.length*97+p.charCodeAt(0)}, patch);
  }

  function healthTab(a){
    const h=a.health||{}, st=healthStatus(h);
    const fec=[...(h.fecals||[])].map((f,i)=>({...f,i})).sort((x,y)=>Date.parse(y.date)-Date.parse(x.date));
    return `<div class="hl">
      <div class="hs ${st.level}"><div class="hsl">${st.label}</div>
        ${st.risks.map(r=>`<div>✕ ${esc(r)}</div>`).join('')}${st.gaps.map(g=>`<div>• ${esc(g)}</div>`).join('')}
        ${st.level==='cleared'?'<div>Two negative fecals run by a vet, at least two weeks apart · vet exam this year · no new animals for 60+ days · stable weight</div>':''}</div>
      <div class="hgrid"><div><div class="sect" style="margin-top:0">Fecal / parasite tests</div>
        ${fec.length?`<table class="off">${fec.map(f=>`<tr><td>${fmtDate(f.date)}<br><small>${f.by==='vet'?'Vet lab':'Self-reported'}</small></td><td style="color:${f.result==='positive'?'var(--nope)':'var(--like)'}">${f.result==='positive'?`Positive${f.organism?': '+esc(f.organism):''}`:'Negative'}${mine?` <button class="lnk" data-p="rmfec" data-i="${f.i}">remove</button>`:''}</td></tr>`).join('')}</table>`:'<div class="muted">None on file.</div>'}
        ${mine?`<div class="addfec"><input type="date" data-hf="date" value="${new Date().toISOString().slice(0,10)}"><select data-hf="result"><option value="negative">Negative</option><option value="positive">Positive</option></select>
          <input data-hf="organism" placeholder="Parasite, if positive"><select data-hf="by"><option value="vet">Vet lab</option><option value="self">Self-run</option></select><button class="btn" data-p="addfec">Log test</button></div>`:''}</div>
      <div><div class="sect" style="margin-top:0">Record</div>
        ${mine?`<div class="nf"><label>Last vet exam<input type="date" data-hk="vetExam" value="${h.vetExam||''}"></label>
          <label>Last new animal in collection<input type="date" data-hk="lastAddition" value="${h.lastAddition||''}"></label>
          <label>Weight trend<select data-hk="weightTrend">${['stable','gaining','losing'].map(t=>`<option ${h.weightTrend===t?'selected':''}>${t}</option>`).join('')}</select></label></div>
          <label class="tg"><input type="checkbox" data-hk="collectionPositive" ${h.collectionPositive?'checked':''}> A parasite was found elsewhere in my collection this year</label>`
        :`<dl class="kv"><dt>Vet exam</dt><dd>${fmtDate(h.vetExam)}</dd><dt>Records</dt><dd>${h.verified?'Vet documents on file':'Owner-reported only'}</dd>
          <dt>Last new animal</dt><dd>${fmtDate(h.lastAddition)}</dd><dt>Weight</dt><dd>${esc(h.weightTrend||'—')}</dd><dt>Collection</dt><dd>${h.collectionPositive?'<span style="color:var(--nope)">Positive case this year</span>':'No positives reported'}</dd></dl>`}</div></div>
      <div class="sect">Diet & feeding</div>
      ${mine?`<div class="nf"><label>Main diet<input data-dk="main" value="${esc(a.diet?.main||'')}" placeholder="e.g. Pangea Watermelon, Repashy MRP"></label>
          <label>Live insects<input data-dk="insects" value="${esc((a.diet?.insects||[]).join(', '))}" placeholder="e.g. Dubia roaches, Crickets"></label>
          <label>How often<input data-dk="freq" value="${esc(a.diet?.freq||'')}" placeholder="e.g. Diet 3×/week, insects weekly"></label>
          <label>Last meal<input type="date" data-hk="lastMeal" value="${h.lastMeal||''}"></label></div>`
        :`<dl class="kv"><dt>Main diet</dt><dd>${esc(a.diet?.main||'—')}</dd><dt>Live insects</dt><dd>${esc((a.diet?.insects||[]).join(', ')||'None')}</dd>
          <dt>How often</dt><dd>${esc(a.diet?.freq||'—')}</dd><dt>Last meal</dt><dd>${h.lastMeal?`${fmtDate(h.lastMeal)} (${agoTxt(h.lastMeal)})`:'—'}</dd></dl>
          <div class="hint">On a loan, send this diet along with the animal. A gecko in a new home can refuse food it doesn't know.</div>`}
      <div class="why"><b>Why the bar is two tests.</b> Parasites shed on and off, so one clean fecal can miss an infection. Two tests a few weeks apart, plus a collection with no new arrivals, is what protects your animal. Some infections, like Cryptosporidium, have no reliable cure in geckos, so screening before contact is the only real protection.</div>
    </div>`;
  }

  function draw(){
    const a=get(); if(!a){ m.remove(); return; }
    box.classList.toggle('wide', tab!=='overview');
    box.innerHTML=`<div class="ph"><div><h2>${esc(a.name)}</h2><div class="muted">${a.sex==='M'?'Male':'Female'}${mine?' · your gecko':` · ${esc(a.breeder)}`} · ${healthBadge(a.health)}</div></div>
      <nav class="ptabs">${[['overview','Profile'],['lineage','Lineage'],['health','Health & diet']].map(([k,t])=>`<button class="${tab===k?'on':''}" data-p="tab" data-t="${k}">${t}</button>`).join('')}</nav>
      <button class="x" data-act="close" aria-label="Close">×</button></div>
      <div class="pb">${tab==='overview'?overview(a):tab==='lineage'?lineageTab(a):healthTab(a)}</div>`;
  }
  const after = ()=>{ if(mine){ trySave(); } draw(); render(); };

  box.addEventListener('click', e=>{
    const t=e.target.closest('[data-p],[data-node]'); if(!t) return;
    if(t.dataset.node!=null){ sel = sel===t.dataset.node && t.dataset.node!=='' ? '' : t.dataset.node; draw();
      if(sel && window.matchMedia && matchMedia('(max-width:600px)').matches) box.querySelector('.np')?.scrollIntoView({behavior:'smooth', block:'center'});
      return; }
    const a=get(), p=t.dataset.p, gal=box.querySelector('.gbox .gal');
    if(p==='tab'){ tab=t.dataset.t; draw(); }
    else if(p==='gprev') stepGal(gal,-1); else if(p==='gnext') stepGal(gal,1);
    else if(p==='rmphoto'){ e.stopPropagation(); a.photos.splice(+t.dataset.i,1); GI['p'+id]=0; after(); }
    else if(p==='gto') stepGal(gal,0,+t.dataset.i);
    else if(p==='like'||p==='pass'){ const dir=p==='like'?'like':'pass'; m.remove();
      if(S.view==='swipe' && topCard()?.dataset.id===id){ decide(dir); return; }
      bucket('swiped')[id]=dir; bucket('hist').push(id); if(dir==='like') sendRequest(a); save(); render(); }
    else if(p==='addoff'){ a.offspring ||= []; a.offspring.push({manual:true, name:`${a.name.slice(0,3).toUpperCase()}-${a.offspring.length+1}`, sex:'?', genes:{}, base:a.base, traits:[], photos:[], year:new Date().getFullYear(), seed:a.offspring.length*13+7}); sel='o'+(a.offspring.length-1); after(); }
    else if(p==='nremove'){ if(sel.startsWith('o')) a.offspring.splice(+sel.slice(1),1); else if(a.lineage) delete a.lineage[sel]; sel=''; after(); }
    else if(p==='nclearph'){ nodeEdit(sel,{photos:[]}); after(); }
    else if(p==='rmfec'){ a.health.fecals.splice(+t.dataset.i,1); after(); }
    else if(p==='addfec'){ const v=k=>box.querySelector(`[data-hf=${k}]`).value; if(!v('date')) return;
      (a.health.fecals ||= []).push({date:v('date'), result:v('result'), organism:v('result')==='positive'?v('organism'):'', by:v('by')});
      a.health.verified = a.health.fecals.some(f=>f.by==='vet'); after(); }
  });
  box.addEventListener('change', e=>{
    const t=e.target, a=get();
    if(t.dataset.p==='upload'){ readImages(t.files).then(ph=>{ (a.photos ||= []).push(...ph); after(); }); }
    else if(t.dataset.p==='nupload'){ readImages(t.files).then(ph=>{ const n=nodeAt(sel)||{}; nodeEdit(sel,{photos:[...(n.photos||[]),...ph]}); after(); }); }
    else if(t.dataset.nf){ const v=t.dataset.nf==='year'?(+t.value||''):t.value; nodeEdit(sel,{[t.dataset.nf]:v}); after(); }
    else if(t.dataset.dk){ a.diet ||= {}; a.diet[t.dataset.dk] = t.dataset.dk==='insects' ? t.value.split(',').map(x=>x.trim()).filter(Boolean) : t.value; after(); }
    else if(t.dataset.hk){ a.health[t.dataset.hk] = t.type==='checkbox'?t.checked:(t.value||null); after(); }
  });
  draw();
}
