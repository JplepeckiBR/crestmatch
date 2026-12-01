// Pedigrees for demo listings, generated so every parent pair can genetically produce its child.
// Paths: '' = the animal, 's' = sire, 'd' = dam, 'sd' = sire's dam, ... up to great-grandparents (3 letters).
const ANC_NAMES=['Juno','Atlas','Biscuit','Nova','Rune','Ivy','Tamarind','Sprocket','Fable','Ochre','Pip','Quill','Sage','Umber','Vale','Wren','Yarrow','Zephyr','Bramble','Cobalt','Dune','Echo','Flint','Gale','Hazel','Indigo','Jasper','Kiwi','Lark','Maple','Nutmeg','Opal','Pecan','Quartz','Sumac','Thistle','Bay','Cricket','Dusk','Fig','Ginger','Hopper','Kelp','Lumen','Mango','Nectar','Orrin','Pesto','Clementine','Dahlia'];
const BASES=Object.keys(PAL);
const _allelesOf = loc => [...new Set(loc.genos.join('').replace(/\+/g,''))];
const _canon = (loc,a,b) => loc.genos.includes(a+b) ? a+b : b+a;

function _otherAllele(loc, passed, R){
  if(loc.id==='lw') return '+';                      // never stack Lilly in a pedigree
  if(loc.id==='cs' && passed!=='+') return '+';      // and no Super Cappuccino ancestors (health issues)
  if(R()<.72) return '+';
  return passed!=='+' ? passed : _allelesOf(loc)[Math.floor(R()*_allelesOf(loc).length)];
}
// child genes (may hold "possible het" mixtures) -> definite sire + dam genes
function parentsFor(childGenes, R){
  const sire={}, dam={};
  for(const loc of LOCI){
    const d=(childGenes||{})[loc.id]||{'++':1};
    const keys=Object.keys(d).filter(k=>d[k]>0);
    let gs, gd;
    if(keys.length===1){
      const [a,b]=keys[0].split(''); const flip=R()<.5;
      const toS=flip?a:b, toD=flip?b:a;
      gs=_canon(loc,toS,_otherAllele(loc,toS,R)); gd=_canon(loc,toD,_otherAllele(loc,toD,R));
    } else {
      const het=(loc.hidden||[])[0], p=d[het]||0;
      if(p>.6){ gs=het; gd=het; } else if(R()<.5){ gs=het; gd='++'; } else { gs='++'; gd=het; }
    }
    if(gs!=='++') sire[loc.id]={[gs]:1};
    if(gd!=='++') dam[loc.id]={[gd]:1};
  }
  return [sire,dam];
}
function _pickTraits(R, from){ const t=new Set(); if(from&&from.length&&R()<.6) t.add(from[Math.floor(R()*from.length)]); while(t.size<1+(R()<.5?1:0)) t.add(TRAITS[Math.floor(R()*TRAITS.length)]); return [...t]; }

// Real photos for ancestors and offspring (CC-licensed, iNaturalist), matched to the look the genes give:
// visual Axanthic -> grey animals, Lilly White -> light/patterned, Cappuccino/Sable -> dark, everything else -> any.
function _linPhoto(genes, PR, used){
  const P = typeof LIN_PHOTOS!=='undefined' ? LIN_PHOTOS : null; if(!P) return [];
  const v = id => visualOf(genes||{}, id);
  const bucket = v('ax')==='aa' ? 'grey' : v('lw')==='L+' ? 'light' : v('cs')!=='++' ? 'dark' : 'any';
  let pool = P[bucket].filter(p=>!used.has(p.src));
  if(!pool.length && bucket==='any') pool = [...P.light,...P.dark].filter(p=>!used.has(p.src));
  if(!pool.length) return [];   // no real photo with the right look left: keep the illustration rather than show a wrong morph
  const pick = pool[Math.floor(PR()*pool.length)]; used.add(pick.src); return [{...pick}];
}

function buildLineage(l){
  const R=rng(l.seed*31+5);
  const nodes={'':{...l, year:2026-Math.floor(l.ageMonths/12), root:true}};
  const used=new Set([l.name]);
  const nm=()=>{ let n; do n=ANC_NAMES[Math.floor(R()*ANC_NAMES.length)]; while(used.has(n)&&used.size<ANC_NAMES.length); used.add(n); return n; };
  const grow=(path,depth)=>{
    if(depth>=3) return;
    const kid=nodes[path]; const [sg,dg]=parentsFor(kid.genes,R);
    [['s','M',sg],['d','F',dg]].forEach(([k,sex,genes])=>{
      const own=R()<.6;
      nodes[path+k]={ name:nm(), sex, genes, base:R()<.5?kid.base:BASES[Math.floor(R()*BASES.length)], traits:_pickTraits(R,kid.traits),
        breeder: own?l.breeder:BREEDERS[Math.floor(R()*BREEDERS.length)][0], year:kid.year-2-Math.floor(R()*3), seed:Math.floor(R()*1e6), photos:[] };
      grow(path+k,depth+1);
    });
  };
  grow('',0);
  const PR=rng(l.seed*13+7), usedPh=new Set((l.photos||[]).map(p=>p.src));
  for(const [p,n] of Object.entries(nodes)) if(p) n.photos=_linPhoto(n.genes,PR,usedPh);
  // past offspring (proven animals only)
  const offspring=[];
  if(l.proven){
    const mGenes={}; const pick=LOCI[Math.floor(R()*LOCI.length)];
    if(pick.id!=='lw' || !l.genes.lw) mGenes[pick.id]={[pick.genos[1]]:1};
    const mate={name:nm(), sex:l.sex==='M'?'F':'M', genes:mGenes, base:BASES[Math.floor(R()*BASES.length)], traits:_pickTraits(R), seed:Math.floor(R()*1e6)};
    const res=cross(l.genes,mate.genes); const tot=1-res.lethal;
    const seasons = l.ageMonths>=36 ? [2024,2025] : [2025];
    for(const yr of seasons){ const n=2+Math.floor(R()*3);
      for(let i=0;i<n;i++){ let x=R()*tot, c=res.classes[0]; for(const k of res.classes){ x-=k.p; if(x<=0){c=k;break;} }
        const g=Object.fromEntries(Object.entries(c.geno).filter(([,d])=>!d['++']||d['++']<1));
        offspring.push({ name:`${l.name.slice(0,3).toUpperCase()}-${String(yr).slice(2)}${String.fromCharCode(65+i)}`, sex:R()<.5?'M':'F', genes:g, label:c.label,
          base:R()<.5?l.base:mate.base, traits:_pickTraits(R,[...l.traits,...mate.traits]), year:yr, seed:Math.floor(R()*1e6), photos:[] }); } }
    for(const o of offspring) o.photos=_linPhoto(o.genes,PR,usedPh);
    return {nodes, offspring, mate};
  }
  return {nodes, offspring, mate:null};
}
