// Matching logic: hard filters (binary genetics first), lethal blocking, target odds, ranking.
// Depends on the planner engine (LOCI, cross, vis).
const _E = (typeof module!=='undefined' && typeof LOCI==='undefined') ? require('./engine.js') : {LOCI, cross, vis};

const GENE_FILTERS = {
  lw:{label:'Lilly White', opts:[['any','Any'],['vis','Lilly White'],['no','Not Lilly']]},
  cs:{label:'Cappuccino / Sable', opts:[['any','Any'],['C+','Cappuccino'],['S+','Sable'],['no','Neither']]},
  ax:{label:'Axanthic', opts:[['any','Any'],['vis','Visual'],['het','Het only'],['no','Not visual']]},
  ph:{label:'Phantom', opts:[['any','Any'],['vis','Visual'],['het','Het only'],['no','Not visual']]},
  ss:{label:'Soft Scale', opts:[['any','Any'],['vis','Soft Scale'],['no','Not Soft Scale']]},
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

const DEFAULT_FILTERS = () => ({ genes:{lw:'any',cs:'any',ax:'any',ph:'any',ss:'any'}, traits:{}, terms:{pick:false,loan:false},
  minWeight:{M:35,F:40}, maxMiles:250, shipping:true, provenOnly:false, target:{lw:null,cs:null,ax:null,ph:null,ss:null} });

function passes(l, f){
  for(const id in f.genes) if(!geneOk(l.genes,id,f.genes[id])) return false;
  for(const [tr,v] of Object.entries(f.traits||{})){ const has=l.traits.includes(tr); if(v===1&&!has) return false; if(v===-1&&has) return false; }
  const wantTerms=Object.entries(f.terms||{}).filter(([,v])=>v).map(([k])=>k);
  if(wantTerms.length && !wantTerms.some(k=>l.terms[k])) return false;
  const mw=typeof f.minWeight==='object'?f.minWeight[l.sex]:f.minWeight; if(l.weight < (mw||0)) return false;
  if(l.miles > f.maxMiles && !(f.shipping && l.ships)) return false;
  if(f.provenOnly && !l.proven) return false;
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

function geneLabel(genes){
  const parts=[];
  for(const loc of _E.LOCI){
    const d=distOf(genes,loc.id);
    const entries=Object.entries(d).filter(([,p])=>p>0);
    const visual=entries.filter(([g])=>_E.vis(loc,g)!=='++');
    if(visual.length && visual.reduce((s,[,p])=>s+p,0)>0.999){ parts.push(loc.pheno[visual[0][0]]); continue; }
    const carry=pCarry(genes,loc.id);
    if(carry>0.999) parts.push(`100% het ${loc.name}`);
    else if(carry>0) parts.push(`${Math.round(carry*100)}% poss het ${loc.name}`);
  }
  return parts;
}

if(typeof module!=='undefined') module.exports={GENE_FILTERS,DEFAULT_FILTERS,passes,geneOk,evaluate,candidatesFor,targetOdds,geneLabel};
