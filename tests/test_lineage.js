// Run: node tests/test_lineage.js  -- every generated parent pair must be able to produce its child
const vm=require('vm'),fs=require('fs');
const strip=s=>s.replace(/^if\(typeof module.*$/m,'');
const ctx={console};vm.createContext(ctx);
vm.runInContext(['engine','data','gecko','lineage'].map(f=>strip(fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8'))).join('\n')+';this.L=LISTINGS;this.bl=buildLineage;this.LOCI=LOCI;this.cx=crossLocus;',ctx);
let fail=0,checked=0,off=0;
for(const l of ctx.L){ const {nodes,offspring}=ctx.bl(l); off+=offspring.length;
  if(Object.keys(nodes).length!==15){console.log('FAIL node count',l.name);fail++;}
  for(const [p,n] of Object.entries(nodes)){ const s=nodes[p+'s'], d=nodes[p+'d']; if(!s) continue;
    for(const loc of ctx.LOCI){ const kid=(n.genes||{})[loc.id]||{'++':1}; const o=ctx.cx(loc,s.genes[loc.id]||{'++':1},d.genes[loc.id]||{'++':1});
      for(const [g,q] of Object.entries(kid)) if(q>0){ checked++; if(!(o[g]>0)){ console.log('FAIL',l.name,p||'root',loc.id,g,JSON.stringify(s.genes[loc.id]),JSON.stringify(d.genes[loc.id])); fail++; } }
      if(o['LL']){ console.log('FAIL Lilly x Lilly in pedigree',l.name,p); fail++; } } } }
console.log(`${fail?'FAIL':'PASS'} ${checked} parent->child gene checks across ${ctx.L.length} pedigrees; ${off} past offspring generated`);
process.exit(fail?1:0);
