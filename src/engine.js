// Crested gecko genetics engine. Each locus is independent (linkage unknown).
// A gecko = { locusId: {genotype: prob} }  (supports "possible het" mixtures)
const LOCI = [
  { id:'lw', name:'Lilly White', mode:'Incomplete dominant',
    genos:['++','L+','LL'],
    pheno:{'++':'—','L+':'Lilly White','LL':'Super Lilly (lethal)'},
    lethal:['LL'] },
  { id:'cs', name:'Cappuccino / Sable', mode:'Incomplete dominant, allelic',
    genos:['++','C+','S+','CC','SS','CS'],
    pheno:{'++':'—','C+':'Cappuccino','S+':'Sable','CC':'Super Cappuccino','SS':'Super Sable','CS':'Luwak (Capp × Sable)'},
    warn:{'CC':'Super Cappuccino (melanistic) is linked to narrowed nostrils and other health problems.'} },
  { id:'ax', name:'Axanthic', mode:'Recessive',
    genos:['++','a+','aa'], pheno:{'++':'—','a+':'het Axanthic','aa':'Axanthic'}, hidden:['a+'] },
  { id:'ph', name:'Phantom', mode:'Recessive',
    genos:['++','p+','pp'], pheno:{'++':'—','p+':'het Phantom','pp':'Phantom'}, hidden:['p+'] },
  { id:'ss', name:'Soft Scale', mode:'Incomplete dominant',
    genos:['++','s+','ss'], pheno:{'++':'—','s+':'Soft Scale','ss':'Super Soft Scale'} }
];
const LOC = Object.fromEntries(LOCI.map(l=>[l.id,l]));
const norm = g => g.split('').sort((a,b)=>a==='+'?1:b==='+'?-1:a<b?-1:1).join('');
// canonical spelling check: map any sorted allele pair onto the locus genotype list
function canon(loc, a, b){ const k1=a+b, k2=b+a; return loc.genos.includes(k1)?k1:k2; }

// visual class of a genotype (hets look normal)
function vis(loc,g){ return (loc.hidden||[]).includes(g) ? '++' : g; }

// cross two single-locus distributions -> offspring genotype distribution
function crossLocus(loc, d1, d2){
  const out={};
  for(const [g1,p1] of Object.entries(d1)) for(const [g2,p2] of Object.entries(d2)){
    if(!p1||!p2) continue;
    for(const a of g1) for(const b of g2){
      const g=canon(loc,a,b); out[g]=(out[g]||0)+p1*p2/4;
    }
  }
  return out;
}

// Full cross. Returns phenotype classes with prob per laid egg, lethal share, hidden-het odds
function cross(A,B){
  const per = LOCI.map(loc=>({loc, d:crossLocus(loc, A[loc.id]||{'++':1}, B[loc.id]||{'++':1})}));
  let combos=[{p:1, parts:{}, hets:{}}], lethal=0;
  for(const {loc,d} of per){
    // group by visual class
    const vc={};
    for(const [g,p] of Object.entries(d)){ const v=vis(loc,g); (vc[v]=vc[v]||{p:0,g:{}}); vc[v].p+=p; vc[v].g[g]=p; }
    const next=[];
    for(const c of combos) for(const [v,o] of Object.entries(vc)){
      next.push({p:c.p*o.p, parts:{...c.parts,[loc.id]:v}, hets:{...c.hets,[loc.id]:o}});
    }
    combos=next;
  }
  const res=[];
  for(const c of combos){
    const dead = LOCI.some(l=>(l.lethal||[]).includes(c.parts[l.id]));
    if(dead){ lethal+=c.p; continue; }
    const names=[], hetNotes=[], warns=[];
    for(const l of LOCI){
      const v=c.parts[l.id]; if(v!=='++') names.push(l.pheno[v]);
      if(l.warn&&l.warn[v]) warns.push(l.warn[v]);
      const o=c.hets[l.id]; if(v==='++'&&l.hidden){ const h=(o.g[l.hidden[0]]||0)/o.p; if(h>1e-9) hetNotes.push({name:l.name, p:h}); }
    }
    // genotype distribution of an animal from this class (for using it as a future parent)
    const geno={}; for(const l of LOCI){ const o=c.hets[l.id]; geno[l.id]=Object.fromEntries(Object.entries(o.g).map(([g,p])=>[g,p/o.p])); }
    res.push({p:c.p, label:names.length?names.join(' '):'Normal (no tracked genes)', hetNotes, warns, geno, parts:c.parts});
  }
  res.sort((a,b)=>b.p-a.p);
  return {classes:res, lethal};
}


// ---------- Lineage inference ----------
// Given parents' distributions and what the baby LOOKS like at one locus,
// return the baby's genotype distribution there (Bayes: condition the cross on the visual).
// Returns null when the visual is impossible from these parents (lineage conflict).
function inferLocus(loc, childVisual, d1, d2){
  const off=crossLocus(loc,d1||{'++':1},d2||{'++':1});
  let tot=0; const m={};
  for(const [g,p] of Object.entries(off)){
    if((loc.lethal||[]).includes(g)) continue;
    if(vis(loc,g)===childVisual){ m[g]=p; tot+=p; }
  }
  if(tot<=0) return null;
  for(const g in m) m[g]/=tot;
  return m;
}

// ---------- Planner ----------
// Target: {locusId: visualGenotype or null(any)}
// Buyable genotypes per locus (what is realistically sold; LL never)
const BUY = { lw:['++','L+'], cs:['++','C+','S+','CC','SS','CS'], ax:['++','a+','aa'], ph:['++','p+','pp'], ss:['++','s+','ss'] };
// purchase "cost" proxy: rarer / more complex genetics cost more
const COST = { lw:{'++':0,'L+':1}, cs:{'++':0,'C+':1,'S+':1.2,'CC':2.5,'SS':2.5,'CS':2.5}, ax:{'++':0,'a+':0.8,'aa':2}, ph:{'++':0,'p+':0.6,'pp':1.5}, ss:{'++':0,'s+':1,'ss':2} };

function hitProb(loc, dist, tgt){ // prob offspring dist matches target visual
  if(tgt==null){ // any: only lose lethal
    let p=0; for(const [g,q] of Object.entries(dist)) if(!(loc.lethal||[]).includes(g)) p+=q; return p; }
  let p=0; for(const [g,q] of Object.entries(dist)) if(vis(loc,g)===tgt) p+=q; return p;
}
function hasL(d){ return Object.entries(d).some(([g,p])=>p>0&&g.includes('L')); }
const pt = g=>({[g]:1});

// Enumerate per-locus options for a plan shape. slots: array of owned locus-dists or null (buy)
// shape '1gen': P1×P2 ; 'out': (P1×P2)->F1 × P3 ; 'sib': (P1×P2)->F1a × F1b
function locusOptions(loc, shape, slots, tgt, banLL, kv, banF1, avoidCC){
  const choices = slots.map((s,i)=> s? [{d:s,g:null,c:0}] : BUY[loc.id].filter(g=>!(kv[i]===loc.id&&vis(loc,g)===tgt)&&!(avoidCC&&g==='CC')).map(g=>({d:pt(g),g,c:COST[loc.id][g]})));
  const opts=[];
  const rec=(i,acc)=>{
    if(i===choices.length){ evalCombo(acc); return; }
    for(const ch of choices[i]) rec(i+1,[...acc,ch]);
  };
  const evalCombo=(acc)=>{
    const cost=acc.reduce((s,x)=>s+x.c,0);
    const [a,b,c]=acc;
    if(banLL && hasL(a.d)&&hasL(b.d)) return;
    const f1=crossLocus(loc,a.d,b.d);
    if(shape==='1gen'){ const p=hitProb(loc,f1,tgt); opts.push({p,cost,buy:acc.map(x=>x.g),f1sel:null,pf1:1}); return; }
    // choose an F1 visual class (alive); mixture within class
    const vc={}; for(const [g,p] of Object.entries(f1)){ if((loc.lethal||[]).includes(g)) continue; const v=vis(loc,g); (vc[v]=vc[v]||{p:0,g:{}}); vc[v].p+=p; vc[v].g[g]=p; }
    for(const [v,o] of Object.entries(vc)){
      if(banF1 && tgt!=null && v===tgt) continue;
      if(avoidCC && v==='CC') continue; // keeper already shows target at this gene -> redundant 2nd gen
      const m=Object.fromEntries(Object.entries(o.g).map(([g,p])=>[g,p/o.p]));
      if(shape==='out'||shape==='bc'){
        const c2=shape==='bc'?b:c;
        if(banLL && hasL(m)&&hasL(c2.d)) continue;
        opts.push({p:hitProb(loc,crossLocus(loc,m,c2.d),tgt),cost,buy:acc.map(x=>x.g),f1sel:v,pf1:o.p,mix:m});
        continue;
        opts.push({p:hitProb(loc,crossLocus(loc,m,c.d),tgt),cost,buy:acc.map(x=>x.g),f1sel:v,pf1:o.p,mix:m});
      } else { // sib: two F1 of same class (simplification: both picked from same visual class)
        if(banLL && hasL(m)) { // both carry L only if class is L+
          if(v.includes('L')) continue; }
        opts.push({p:hitProb(loc,crossLocus(loc,m,m),tgt),cost,buy:acc.map(x=>x.g),f1sel:v,pf1:o.p,mix:m,sib:true});
      }
    }
  };
  rec(0,[]);
  return opts;
}

// lambda: purchase-cost penalty in log space. Returns best plans.
function plan(target, owned, {lambda=0.4, banLL=true, avoidCC=true}={}){
  const shapes=[['1gen',2],['out',3],['sib',2],['bc',2]];
  const ids=owned.map((_,i)=>i);
  const plans=[];
  // Never let a purchased animal already be the target: for each target locus k,
  // forbid buying the target look at k (so no bought animal matches on every locus).
  const tl=LOCI.filter(l=>target[l.id]!=null&&target[l.id]!=='++').map(l=>l.id);
  const KS=tl.length?tl:[null];
  const KV=[];for(const a of KS)for(const b of KS)for(const c of KS)KV.push([a,b,c]);
  for(const kv of KV) for(const k2 of KS)
  for(const [shape,n] of shapes){
    if(shape==='1gen'&&k2!==KS[0]) continue;
    if(n<3&&kv[2]!==KS[0]) continue;
    // slot assignments: each slot owned index or -1 (buy), owned not repeated
    const assigns=[];
    const rec=(i,acc)=>{ if(i===n){assigns.push(acc);return;}
      rec(i+1,[...acc,-1]); for(const k of ids) if(!acc.includes(k)) rec(i+1,[...acc,k]); };
    rec(0,[]);
    for(const as of assigns){
      // symmetric duplicates: for P1/P2 require ordering
      if(as[0]!==-1&&as[1]!==-1&&as[0]>as[1]) continue;
      if(shape!=='bc'&&as[0]===-1&&as[1]!==-1) continue;
      let P=1, Pf1=1, cost=0, per={}, ok=true;
      for(const loc of LOCI){
        const slots=as.map(k=>k===-1?null:(owned[k].g[loc.id]||{'++':1}));
        const opts=locusOptions(loc,shape,slots,target[loc.id]??null,banLL,kv,loc.id===k2,avoidCC);
        if(!opts.length){ok=false;break;}
        // score: log(p) + small weight on log(pf1) - lambda*cost
        let best=null,bs=-Infinity;
        for(const o of opts){ if(o.p<=0) continue; const s=Math.log(o.p)+(o.sib?0.7:0.35)*Math.log(o.pf1)-lambda*o.cost; if(s>bs){bs=s;best=o;} }
        if(!best){ok=false;break;}
        P*=best.p; Pf1*=best.pf1; cost+=best.cost; per[loc.id]=best;
      }
      if(!ok||P<1e-6) continue;
      plans.push({shape, as, P, Pf1, cost, per, usesOwned:as.some(x=>x!==-1), buys:as.filter(x=>x===-1).length});
    }
  }
  // 2-gen plans cost ~18 months more; each extra animal bought costs something too
  plans.forEach(p=>p.score=Math.log(p.P)+(p.shape==='sib'?0.7:0.35)*Math.log(p.Pf1)-lambda*p.cost-(p.shape==='1gen'?0:0.3)-0.25*p.buys);
  plans.sort((a,b)=>b.score-a.score);
  // dedupe identical descriptions
  const seen=new Set(), out=[];
  for(const p of plans){ const lab=i=>p.as[i]===-1?'B:'+buyLabel(p.per,i):'O:'+p.as[i];
    const pair=[lab(0),lab(1)];if(p.shape==='1gen'||p.shape==='sib')pair.sort();
    const k=p.shape+pair.join('+')+(p.shape==='out'?lab(2):'')+selLabel(p.per); if(seen.has(k))continue; seen.add(k); out.push(p); if(out.length>=6)break; }
  return out;
}

// helper: describe a purchased animal from per-locus picks
function buyLabel(per, slot){
  const parts=[];
  for(const l of LOCI){ const g=per[l.id].buy[slot]; if(g&&g!=='++') parts.push(l.pheno[g].replace('het ','100% het ')); }
  return parts.length?parts.join(' '):'Normal (any polygenic look you like)';
}
function selLabel(per){
  const parts=[];
  for(const l of LOCI){ const v=per[l.id].f1sel; if(v&&v!=='++') parts.push(l.pheno[v]);
    const m=per[l.id].mix; if(m&&l.hidden&&v==='++'){ const h=m[l.hidden[0]]||0; if(h>0&&h<1) parts.push(`${Math.round(h*100)}% poss het ${l.name}`); else if(h===1) parts.push(`100% het ${l.name}`);} }
  return parts.length?parts.join(' '):'any normal-looking baby';
}
if(typeof module!=='undefined') module.exports={LOCI,cross,crossLocus,plan,buyLabel,selLabel,inferLocus,vis};
