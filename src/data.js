// Seeded demo data. All breeders and animals are fictional.
// Genes use the planner engine's format: {locusId: {genotype: probability}}
const MY_GECKOS = [
  { id:'me-sable', name:'Sable Lilly female', sex:'F', weight:44, ageMonths:30, base:'buckskin',
    traits:['Harlequin'], genes:{lw:{'L+':1}, cs:{'S+':1}}, photos:[], health:{fecals:[], vetExam:null, verified:false, lastAddition:'2026-12-01', weightTrend:'stable', collectionPositive:false}, diet:{main:'Repashy Crested Gecko MRP', insects:['Crickets'], freq:''}, lineage:{}, offspring:[], note:'Troy\'s Geckos, arriving Dec 1' },
  { id:'me-yellow', name:'Pollen', sex:'F', weight:47, ageMonths:30, base:'yellow',
    traits:['Flame'], genes:{}, photos:[], health:{fecals:[], vetExam:null, verified:false, lastAddition:'2026-12-01', weightTrend:'stable', collectionPositive:false}, diet:{main:'Repashy Crested Gecko MRP', insects:['Crickets'], freq:''}, lineage:{}, offspring:[], note:'Yellow female, expo pair, Crested Gecko Queen line' },
  { id:'me-charcoal', name:'Capacitor', sex:'M', weight:38, ageMonths:30, base:'charcoal',
    traits:['Patternless'], genes:{}, photos:[], health:{fecals:[], vetExam:null, verified:false, lastAddition:'2026-12-01', weightTrend:'stable', collectionPositive:false}, diet:{main:'Repashy Crested Gecko MRP', insects:['Crickets'], freq:''}, lineage:{s:{name:'Sire (name unknown)', morph:'Charcoal', breeder:'First Class Geckos', sex:'M', base:'charcoal', traits:[], genes:{}, photos:[], seed:11}, d:{name:'Dam (name unknown)', morph:'Charcoal', breeder:'First Class Geckos', sex:'F', base:'charcoal', traits:[], genes:{}, photos:[], seed:12}}, offspring:[], note:'Charcoal male, expo pair (Charcoal is polygenic, not predicted)' },
];

const TRAITS = ['Tricolor','Harlequin','Extreme Harlequin','Pinstripe','Dalmatian','Super Dalmatian','Flame','Tiger','Bicolor','Patternless','Brindle','Portholes','Snowflake','White Wall','Drippy Dorsal'];

const BREEDERS = [
  ['Mossline Geckos','Worcester, MA',47,true],['Tidepool Reptiles','Providence, RI',50,true],
  ['Granite State Cresties','Nashua, NH',38,true],['Quiet Fern Herps','Hartford, CT',101,true],
  ['Lowlight Geckos','Albany, NY',170,true],['Brick & Branch','Brooklyn, NY',215,true],
  ['Saltmarsh Cresties','Portland, ME',107,false],['North Shore Geckos','Salem, MA',16,false],
  ['Cedar Hollow Herps','Burlington, VT',215,true],['Two Moons Reptiles','Philadelphia, PA',310,true],
];

// [name, sex, weight g, age months, proven, breederIdx, base, traits, genes, terms, lineage]
const RAW = [
 ['Basalt','M',46,34,true,0,'charcoal',['Pinstripe','Drippy Dorsal'],{cs:{'C+':1}},{pick:'1st pick of every clutch',loan:'Mar–Aug season, $200 deposit'},'Out of a Frappuccino × Cappuccino pairing'],
 ['Marrow','M',41,26,true,1,'cream',['Tricolor','Harlequin'],{lw:{'L+':1}},{pick:'2 babies of breeder\'s choice'},'Lilly White line, 3rd generation'],
 ['Ember','M',39,22,false,2,'red',['Tricolor','Extreme Harlequin'],{ph:{'p+':1}},{pick:'1st pick of 1st clutch'},'100% het Phantom from a Phantom father'],
 ['Wraith','M',43,30,true,3,'olive',['Patternless'],{ph:{'pp':1}},{loan:'Feb–Jul season, $250 deposit',pick:'1 baby per clutch'},'Visual Phantom, proven 2025'],
 ['Graphite','M',48,40,true,4,'charcoal',['Harlequin','Portholes'],{ax:{'aa':1}},{loan:'Full season, $400 deposit'},'Visual Axanthic, grey on grey'],
 ['Cinder','M',37,20,false,5,'dark',['Dalmatian','Pinstripe'],{ax:{'a+':1},cs:{'S+':1}},{pick:'1st + 3rd pick of season'},'Sable, 100% het Axanthic'],
 ['Marigold','M',40,24,true,6,'yellow',['Flame','Pinstripe'],{},{pick:'1 baby per clutch'},'Clean flame line'],
 ['Ghost Pepper','M',44,28,true,7,'red',['Tricolor','Harlequin','White Wall'],{lw:{'L+':1},ph:{'p+':.66,'++':.34}},{pick:'1st pick of every clutch'},'Lilly White, 66% poss het Phantom'],
 ['Slate','M',45,36,true,8,'charcoal',['Extreme Harlequin'],{ax:{'a+':1}},{loan:'Mar–Aug, $300 deposit',pick:'1st pick of season'},'100% het Axanthic, very dark base'],
 ['Kestrel','M',36,18,false,9,'orange',['Harlequin','Pinstripe'],{ss:{'s+':1}},{pick:'2 babies of breeder\'s choice'},'Soft Scale from Soft Scale × normal'],
 ['Latte','M',42,30,true,0,'buckskin',['Bicolor'],{cs:{'C+':1},ax:{'a+':1}},{pick:'1st pick of every clutch'},'Cappuccino, 100% het Axanthic'],
 ['Oxide','M',47,38,true,1,'red',['Tricolor','Extreme Harlequin','Drippy Dorsal'],{},{loan:'Apr–Sep, $350 deposit'},'High-end red tricolor line'],
 ['Nimbus','M',39,22,false,2,'cream',['Patternless','White Wall'],{lw:{'L+':1},ax:{'a+':1}},{pick:'1st pick of 1st clutch'},'Lilly White, 100% het Axanthic'],
 ['Moth','M',41,26,true,3,'olive',['Brindle'],{ph:{'pp':1},ax:{'a+':.5,'++':.5}},{pick:'1 baby per clutch'},'Phantom, 50% poss het Axanthic'],
 ['Obsidian','M',49,44,true,4,'dark',['Harlequin'],{cs:{'S+':1},ph:{'p+':1}},{pick:'1st pick of every clutch',loan:'Full season, $450 deposit'},'Sable, 100% het Phantom'],
 ['Tangerine','M',38,20,false,5,'orange',['Tricolor','Pinstripe'],{},{pick:'2 babies of breeder\'s choice'},'Orange tricolor, unproven'],
 ['Pewter','M',44,32,true,6,'charcoal',['Dalmatian'],{ax:{'aa':1},cs:{'C+':1}},{loan:'Mar–Aug, $500 deposit'},'Axanthic Cappuccino'],
 ['Rook','M',35,16,false,7,'dark',['Patternless'],{},{pick:'1 baby per clutch'},'Young, under breeding weight'],
 ['Saffron','M',43,28,true,8,'yellow',['Tricolor','Harlequin'],{ph:{'p+':1}},{pick:'1st pick of every clutch'},'Yellow tricolor, 100% het Phantom'],
 ['Driftwood','M',40,30,true,9,'buckskin',['Pinstripe','Portholes'],{ss:{'s+':1},ax:{'a+':.66,'++':.34}},{loan:'Feb–Jul, $200 deposit'},'Soft Scale, 66% poss het Axanthic'],
 // females (for the Charcoal male)
 ['Vesper','F',48,36,true,0,'cream',['Tricolor','Extreme Harlequin'],{lw:{'L+':1}},{pick:'1st pick of every clutch'},'Lilly White tricolor'],
 ['Juniper','F',45,30,true,1,'olive',['Harlequin'],{ax:{'a+':1}},{loan:'Mar–Aug, $300 deposit'},'100% het Axanthic'],
 ['Clove','F',51,40,true,2,'dark',['Patternless'],{cs:{'S+':1}},{pick:'2 babies of breeder\'s choice'},'Sable, proven 2024 & 2025'],
 ['Pearl','F',42,26,false,3,'cream',['Pinstripe','White Wall'],{lw:{'L+':1},ax:{'a+':1}},{pick:'1st pick of 1st clutch'},'Lilly White, 100% het Axanthic'],
 ['Smoke','F',47,34,true,4,'charcoal',['Dalmatian'],{ax:{'aa':1}},{loan:'Full season, $400 deposit',pick:'1 baby per clutch'},'Visual Axanthic'],
 ['Paprika','F',44,28,true,5,'red',['Tricolor','Harlequin'],{ph:{'p+':1}},{pick:'1st pick of every clutch'},'Red tricolor, 100% het Phantom'],
 ['Mocha','F',49,38,true,6,'buckskin',['Bicolor','Drippy Dorsal'],{cs:{'C+':1}},{pick:'1st pick of every clutch'},'Cappuccino'],
 ['Fennel','F',39,20,false,7,'yellow',['Flame'],{},{pick:'1 baby per clutch'},'Under breeding weight'],
 ['Ash','F',46,32,true,8,'charcoal',['Harlequin','Portholes'],{ph:{'pp':1},ax:{'a+':1}},{loan:'Mar–Aug, $350 deposit'},'Phantom, 100% het Axanthic'],
 ['Sorrel','F',45,30,true,9,'orange',['Extreme Harlequin','Pinstripe'],{ss:{'s+':1}},{pick:'2 babies of breeder\'s choice'},'Soft Scale'],
];

const HEALTH = {"Basalt": [12, 40, "neg", 4, 1, 180, "stable", 0], "Marrow": [20, 51, "neg", 6, 1, 120, "stable", 0], "Ember": [70, null, "neg", null, 0, 30, "gaining", 0], "Wraith": [9, 38, "neg", 3, 1, 240, "stable", 0], "Graphite": [15, 44, "neg", 2, 1, 365, "stable", 0], "Cinder": [null, null, null, null, 0, 14, "stable", 0], "Marigold": [25, 60, "neg", 8, 0, 90, "stable", 0], "Ghost Pepper": [18, 47, "neg", 5, 1, 150, "stable", 0], "Slate": [6, 35, "neg", 1, 1, 400, "stable", 0], "Kestrel": [21, null, "pos:Pinworms (oxyurids)", 2, 1, 60, "stable", 0], "Latte": [30, 62, "neg", 10, 1, 200, "stable", 0], "Oxide": [11, 41, "neg", 3, 1, 300, "gaining", 0], "Nimbus": [45, null, "neg", 14, 0, 45, "stable", 0], "Moth": [16, 46, "neg", 4, 1, 210, "stable", 0], "Obsidian": [8, 36, "neg", 2, 1, 500, "stable", 0], "Tangerine": [35, null, "neg", null, 0, 20, "losing", 0], "Pewter": [14, 43, "neg", 6, 1, 95, "stable", 1], "Rook": [null, null, null, null, 0, 10, "stable", 0], "Saffron": [19, 49, "neg", 5, 1, 160, "stable", 0], "Driftwood": [40, 75, "neg", 11, 0, 130, "stable", 0], "Vesper": [10, 39, "neg", 3, 1, 260, "stable", 0], "Juniper": [22, 52, "neg", 7, 1, 140, "stable", 0], "Clove": [13, 42, "neg", 2, 1, 330, "stable", 0], "Pearl": [60, null, "neg", null, 0, 40, "stable", 0], "Smoke": [17, 48, "neg", 4, 1, 220, "stable", 0], "Paprika": [24, null, "pos:Coccidia", 3, 1, 75, "losing", 0], "Mocha": [9, 37, "neg", 5, 1, 410, "stable", 0], "Fennel": [null, null, null, null, 0, 25, "gaining", 0], "Ash": [14, 44, "neg", 6, 1, 190, "stable", 0], "Sorrel": [28, 58, "neg", 9, 0, 110, "stable", 0]};

// Relative days -> ISO dates, so the demo stays current
const _day=864e5, _iso=d=>d==null?null:new Date(Date.now()-d*_day).toISOString().slice(0,10);
function healthFrom(h){ const [f1,f2,res,vetMo,ver,closed,trend,colPos]=h; const fecals=[];
  if(f1!=null) fecals.push({date:_iso(f1), result:res&&res.startsWith('pos')?'positive':'negative', organism:res&&res.startsWith('pos:')?res.slice(4):'', by:ver?'vet':'self'});
  if(f2!=null) fecals.push({date:_iso(f2), result:'negative', organism:'', by:ver?'vet':'self'});
  return {fecals, vetExam:vetMo==null?null:_iso(vetMo*30), verified:!!ver, lastAddition:_iso(closed), weightTrend:trend, collectionPositive:!!colPos}; }

// Diet: what each animal is used to eating (matters most for loans: a gecko in a new home can refuse unfamiliar food)
const DIETS=['Pangea Fruit Mix Complete (Watermelon)','Repashy Crested Gecko MRP (Classic)','Pangea Fruit Mix with Insects','Repashy Grubs \'N\' Fruit','Pangea Fruit Mix Complete (Banana Apricot)','Pangea Fig & Insects'];
const INSECTS=[['Dubia roaches'],['Crickets'],['Dubia roaches','Black soldier fly larvae'],['Crickets','Dubia roaches'],[]];
const FREQ=['Diet 3×/week, insects 1×/week','Diet every other day, insects weekly','Diet 3×/week, no live insects','Diet daily (fresh), insects 2×/week'];
const LAST_MEAL={Tangerine:18, Paprika:9, Rook:1, Fennel:2};
function dietFor(name,seed){ const ins=INSECTS[(seed>>3)%INSECTS.length]; return {main:DIETS[seed%DIETS.length], insects:ins, freq:ins.length?FREQ[(seed>>5)%FREQ.length]:'Diet 3×/week, no live insects'}; }

const LISTINGS = RAW.map((r,i)=>{
  const [name,sex,weight,ageMonths,proven,bi,base,traits,genes,terms,lineage]=r;
  const b=BREEDERS[bi];
  const ph=(typeof PHOTO_SET!=='undefined'&&PHOTO_SET[name])||{};
  return {id:'l'+i, name, sex, weight, ageMonths, proven, breeder:b[0], city:b[1], miles:b[2], ships:b[3],
    base:ph.base||base, traits:ph.traits||traits, genes, terms, lineage, seed:i*7919+13, health:{...healthFrom(HEALTH[name]), lastMeal:_iso(LAST_MEAL[name]??(1+(i*7)%4))}, diet:dietFor(name,i*7919+13), photos:ph.photos||[]};
});
