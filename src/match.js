// Matching logic: hard filters (binary genetics first), lethal blocking, target odds, ranking.
// Depends on the planner engine (LOCI, cross, vis).
const _E = (typeof module!=='undefined' && typeof LOCI==='undefined') ? require('./engine.js') : {LOCI, cross, vis};

const GENE_FILTERS = {
  lw:{label:'Lilly White', opts:[['any','Any'],['vis','Lilly White'],['no','No Lilly']]},
  cs:{label:'Cappuccino / Sable', opts:[['any','Any'],['C+','Cappuccino'],['S+','Sable'],['no','Neither']]},
  ax:{label:'Axanthic', opts:[['any','Any'],['vis','Visual'],['het','Het / Pos Het'],['no','Not visual']]},
  ph:{label:'Phantom', opts:[['any','Any'],['vis','Visual'],['het','Het / Pos Het'],['no','Not visual']]},
  ss:{label:'Soft Scale', opts:[['any','Any'],['vis','Soft Scale'],['no','No']]},
};
const VISUAL = {lw:'L+', ax:'aa', ph:'pp', ss:'s+'};
const locOf = id => _E.LOCI.find(l=>l.id===id);
const distOf = (genes,id) => (genes&&genes[id]) || {'++':1};
function pVisual(genes,id,visual){ const loc=locOf(id); let p=0; for(const [g,q] of Object.entries(distOf(genes,id))) if(_E.vis(loc,g)===visual) p+=q; return p; }
function pCarry(genes,id){ const loc=locOf(id); let p=0; for(const [g,q] of Object.entries(distOf(genes,id))) if((loc.hidden||[]).includes(g)) p+=q; return p; }

function geneOk(genes,id,want){
  if(!want||want==='any') return true;
  if(id==='cs'){ const v=Object.keys(distOf(genes,'cs')); return want==='no' ? v.every(g=>g==='++') : pVisual(genes,'cs',want)>0.999; }
  if(id==='ss' && want==='vis') return pVisual(genes,'ss','s+')+pVisual(genes,'ss','ss')>0.999;
  if(id==='ss' && want==='no') return pVisual(genes,'ss','++')>0.999;
  if(want==='vis') return pVisual(genes,id,VISUAL[id])>0.999;
  if(want==='no')  return pVisual(genes,id,VISUAL[id])<0.001;
  if(want==='het') return pVisual(genes,id,VISUAL[id])<0.001 && pCarry(genes,id)>0;
  return true;
}

// ---------- health screening ----------
// cleared: two vet-run negative fecals (latest <=45 d, 2+ weeks apart), vet exam <=12 mo, closed collection 60+ d, weight not dropping
// risk: any positive fecal in 6 months, a positive elsewhere in the collection, or weight loss
const DAY=864e5;
function healthStatus(h, now=Date.now()){
  const today = new Date(now - new Date(now).getTimezoneOffset()*6e4).toISOString().slice(0,10);
  const ago = iso => Math.round((Date.parse(today)-Date.parse(iso))/DAY);   // whole calendar days, local time
  const risks=[], gaps=[];
  if(!h) return {level:'check', risks, gaps:['No health record'], label:'No record'};
  const fec=[...(h.fecals||[])].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
  for(const f of fec) if(f.result==='positive' && ago(f.date)<=180) risks.push(`${f.organism||'Parasites'} found ${ago(f.date)} days ago`);
  if(h.collectionPositive) risks.push('Parasite positive elsewhere in their collection this year');
  if(h.weightTrend==='losing') risks.push('Losing weight');
  const neg=fec.filter(f=>f.result==='negative');
  if(!neg.length) gaps.push('No fecal test on file');
  else {
    if(ago(neg[0].date)>45) gaps.push(`Last fecal ${ago(neg[0].date)} days ago`);
    const second=neg.find(f=>Date.parse(neg[0].date)-Date.parse(f.date)>=14*DAY && ago(f.date)<=120);
    if(!second) gaps.push('Only one recent negative fecal');
    if(neg.slice(0,2).some(f=>f.by!=='vet')) gaps.push('Fecals are self-reported');
  }
  if(!h.vetExam || ago(h.vetExam)>365) gaps.push('No vet exam in the last 12 months');
  if(h.lastMeal){ const d=ago(h.lastMeal); if(d>=14) gaps.push(`Not eating: last meal ${d} days ago`); }
  if(h.lastAddition){ const d=ago(h.lastAddition); if(d<60) gaps.push(d<0?`New animal arriving in ${-d} day${d===-1?'':'s'}: quarantine resets`:`New animal added ${d} days ago (quarantine)`); }
  const level = risks.length?'risk':gaps.length?'check':'cleared';
  return {level, risks, gaps, label:{risk:'Health risk',check:'Needs check',cleared:'Health cleared'}[level]};
}

const DEFAULT_FILTERS = () => ({ health:'norisk', genes:{lw:'any',cs:'any',ax:'any',ph:'any',ss:'any'}, traits:{}, terms:{pick:false,loan:false},
  minWeight:{M:35,F:40}, maxMiles:250, shipping:true, provenOnly:false, target:{lw:null,cs:null,ax:null,ph:null,ss:null} });

function passes(l, f){
  for(const id in f.genes) if(!geneOk(l.genes,id,f.genes[id])) return false;
  for(const [tr,v] of Object.entries(f.traits||{})){ const has=l.traits.includes(tr); if(v===1&&!has) return false; if(v===-1&&has) return false; }
  const wantTerms=Object.entries(f.terms||{}).filter(([,v])=>v).map(([k])=>k);
  if(wantTerms.length && !wantTerms.some(k=>l.terms[k])) return false;
  const mw=typeof f.minWeight==='object'?f.minWeight[l.sex]:f.minWeight; if(l.weight < (mw||0)) return false;
  if(l.miles > f.maxMiles && !(f.shipping && l.ships)) return false;
  if(f.provenOnly && !l.proven) return false;
  if(f.health && f.health!=='any'){ const lv=healthStatus(l.health).level; if(lv==='risk') return false; if(f.health==='cleared' && lv!=='cleared') return false; }
  return true;
}

// share of laid eggs that hit every locus the target specifies
function targetOdds(res, target){
  const keys=Object.entries(target||{}).filter(([,v])=>v!=null);
  if(!keys.length) return null;
  let p=0; for(const c of res.classes) if(keys.every(([id,v])=>c.parts[id]===v)) p+=c.p;
  return p;
}

function evaluate(me, l, f){
  const res=_E.cross(me.genes||{}, l.genes||{});
  const warns=[...new Set(res.classes.flatMap(c=>c.warns))];
  return { res, lethal:res.lethal, warns, odds:targetOdds(res,f.target) };
}

function candidatesFor(me, listings, f){
  const shown=[], blocked=[];
  for(const l of listings){
    if(l.sex===me.sex) continue;
    if(!passes(l,f)) continue;
    const ev=evaluate(me,l,f);
    if(ev.lethal>0){ blocked.push({l, ev, reason:`${Math.round(ev.lethal*100)}% of eggs would be lethal Super Lilly`}); continue; }
    shown.push({l, ev});
  }
  shown.sort((a,b)=> (b.ev.odds??0)-(a.ev.odds??0) || (b.l.proven-a.l.proven) || a.l.miles-b.l.miles);
  return {shown, blocked};
}

// MorphMarket vocabulary: "Het Axanthic", "66% Het Axanthic", Frappuccino = Cappuccino + Lilly White, Melanistic = Super Cappuccino
function mmLabel(label){
  return String(label).replace(/Lilly White Cappuccino/g,'Frappuccino').replace(/Super Cappuccino/g,'Melanistic')
    .replace(/Luwak \(Capp × Sable\)/g,'Luwak (Cappuccino × Sable)').replace(/Normal \(no tracked genes\)/g,'Normal (no tracked genes)');
}
function geneLabel(genes){
  const parts=[], hets=[];
  for(const loc of _E.LOCI){
    const d=distOf(genes,loc.id);
    const entries=Object.entries(d).filter(([,p])=>p>0);
    const visual=entries.filter(([g])=>_E.vis(loc,g)!=='++');
    if(visual.length && visual.reduce((s,[,p])=>s+p,0)>0.999){ parts.push(loc.pheno[visual[0][0]]); continue; }
    const carry=pCarry(genes,loc.id);
    if(carry>0.999) hets.push(`Het ${loc.name}`);
    else if(carry>0) hets.push(`${Math.round(carry*100)}% Het ${loc.name}`);
  }
  const vis = parts.length ? [mmLabel(parts.join(' '))] : [];
  return [...vis, ...hets];
}
// MorphMarket-style listing title: genes, then traits, then hets
function mmTitle(a){ const g=geneLabel(a.genes||{}); const vis=g.filter(x=>!/Het /.test(x)), het=g.filter(x=>/Het /.test(x));
  return [...vis, ...(a.traits||[]), ...het].join(' ') || 'Normal'; }

if(typeof module!=='undefined') module.exports={mmLabel,mmTitle,healthStatus,GENE_FILTERS,DEFAULT_FILTERS,passes,geneOk,evaluate,candidatesFor,targetOdds,geneLabel};
