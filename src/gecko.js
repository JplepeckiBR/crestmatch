// Procedural top-down crested gecko illustration, driven by base colour, traits and genes.
// Stand-in for real photos in the prototype.
const PAL = {
  red:['#8f2c1d','#e07a3c'], orange:['#b9521b','#f0a24c'], yellow:['#b58a24','#f0d07a'],
  olive:['#615d33','#b3a35c'], buckskin:['#7e5b3a','#d4ab76'], charcoal:['#2a2826','#6a625a'],
  dark:['#36261d','#8a684b'], cream:['#bba887','#f3e8d2'],
};
function hx(c){ if(c.length===4) c='#'+[...c.slice(1)].map(x=>x+x).join(''); const n=parseInt(c.slice(1),16); return [n>>16,(n>>8)&255,n&255]; }
function toHex(a){ return '#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join(''); }
function mix(a,b,t){ const A=hx(a),B=hx(b); return toHex(A.map((v,i)=>v+(B[i]-v)*t)); }
function grey(c){ const [r,g,b]=hx(c); const y=.3*r+.59*g+.11*b; return toHex([y*.97,y*.99,y*1.04]); }
function rng(seed){ let s=seed>>>0||1; return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296); }
const visualOf = (g,id)=>{ const d=(g||{})[id]; if(!d) return '++'; let best='++',bp=-1; for(const [k,p] of Object.entries(d)) if(p>bp){bp=p;best=k;} return best; };

function geckoSVG(animal, uid, crop){
  const R=rng(animal.seed||7);
  const g=animal.genes||{}, t=new Set(animal.traits||[]);
  let [base,pat]=PAL[animal.base]||PAL.buckskin;
  let cream='#f2e7d0', white='#fbf8f1';
  const cs=visualOf(g,'cs'), lw=visualOf(g,'lw')==='L+', ax=visualOf(g,'ax')==='aa', ph=visualOf(g,'ph')==='pp';
  if(cs==='S+'||cs==='SS'){ base=mix(base,'#1b1512',.45); pat=mix(pat,base,.55); }
  if(cs==='C+'||cs==='CC'||cs==='CS'){ base=mix(base,'#2a1a10',.3); }
  if(ph){ pat=mix(pat,base,.55); cream=mix(cream,base,.35); }
  if(ax){ base=grey(base); pat=grey(pat); cream=grey(cream); }
  const dark=mix(base,'#000',.45);
  const id='g'+uid;
  const sil = `
    <path d="M108,200 C98,262 150,312 194,284 C214,270 203,240 183,248 C192,253 194,268 183,274 C152,290 127,256 133,200 Z"/>
    <ellipse cx="120" cy="150" rx="37" ry="64"/>
    <path d="M86,72 C84,40 104,26 120,26 C136,26 156,40 154,72 C152,92 136,100 120,100 C104,100 88,92 86,72 Z"/>`;
  const legs = [[92,118,52,94,46,78],[148,118,188,94,194,78],[94,188,54,212,44,228],[146,188,186,212,196,228]]
    .map(([x1,y1,x2,y2,x3,y3])=>`<path d="M${x1},${y1} Q${(x1+x2)/2},${y1-4} ${x2},${y2} L${x3},${y3}" stroke="${base}" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      ${[-9,0,9].map(o=>`<circle cx="${x3+(x2<x1?o*.6:-o*.6)+(x2<x1?-4:4)}" cy="${y3+(y3<y2?-6:6)+o*.5}" r="4.6" fill="${mix(base,'#fff',.08)}"/>`).join('')}`).join('');
  let p='';
  // dorsal
  const dorsalCol = cs==='C+'||cs==='CC'||cs==='CS' ? mix(base,'#140b06',.5) : (t.has('Flame')||t.has('Harlequin')||t.has('Extreme Harlequin')||t.has('Tricolor')||t.has('Bicolor')) ? pat : null;
  if(dorsalCol) p+=`<path d="M104,40 C100,120 102,190 108,320 L134,320 C140,190 140,120 136,40 Z" fill="${dorsalCol}"/>`;
  if(t.has('Bicolor')) p+=`<rect x="70" y="20" width="100" height="300" fill="${mix(base,pat,.45)}" opacity=".55"/><path d="M104,40 C100,120 102,190 108,320 L134,320 C140,190 140,120 136,40 Z" fill="${pat}"/>`;
  if(t.has('Harlequin')||t.has('Extreme Harlequin')){
    const n=t.has('Extreme Harlequin')?9:5;
    for(let i=0;i<n;i++){ const y=100+i*(110/n)+R()*8, w=10+R()*10; p+=`<ellipse cx="${84+R()*6}" cy="${y}" rx="${w*.6}" ry="${w}" fill="${pat}" transform="rotate(${-20+R()*40} 86 ${y})"/><ellipse cx="${156-R()*6}" cy="${y+R()*6}" rx="${w*.6}" ry="${w}" fill="${pat}" transform="rotate(${-20+R()*40} 154 ${y})"/>`; }
    if(t.has('Extreme Harlequin')) p+=`<path d="M70,180 C80,150 160,150 172,180 L172,215 L70,215 Z" fill="${pat}" opacity=".8"/>`;
  }
  if(t.has('Tricolor')) for(let i=0;i<6;i++){ const y=95+i*20+R()*6; p+=`<ellipse cx="${88+R()*8}" cy="${y}" rx="5" ry="8" fill="${cream}"/><ellipse cx="${152-R()*8}" cy="${y+4}" rx="5" ry="8" fill="${cream}"/>`; }
  if(t.has('Brindle')) for(let i=0;i<14;i++){ const y=92+i*8; p+=`<path d="M78,${y} q10,${-3+R()*6} 20,0 M142,${y+3} q10,${-3+R()*6} 20,0" stroke="${pat}" stroke-width="2.5" fill="none"/>`; }
  if(lw){
    p+=`<path d="M106,30 C100,100 104,200 110,320 L132,320 C138,200 140,100 134,30 Z" fill="${white}" opacity=".92"/>`;
    for(let i=0;i<5;i++){ const y=95+i*24+R()*10; p+=`<path d="M70,${y} q14,${-8-R()*8} 26,${4+R()*6} q-10,10 -26,${8+R()*6} Z" fill="${white}"/><path d="M170,${y+6} q-14,${-8-R()*8} -26,${4+R()*6} q10,10 26,${8+R()*6} Z" fill="${white}"/>`; }
    p+=`<ellipse cx="120" cy="62" rx="20" ry="16" fill="${white}" opacity=".85"/>`;
  }
  if(t.has('White Wall')||t.has('Portholes')){
    if(t.has('White Wall')) p+=`<path d="M80,95 C70,140 72,190 88,212 L78,214 C62,190 60,140 74,95 Z M160,95 C170,140 168,190 152,212 L162,214 C178,190 180,140 166,95 Z" fill="${white}"/>`;
    if(t.has('Portholes')) for(let i=0;i<5;i++){ const y=112+i*18; p+=`<circle cx="${80+i%2}" cy="${y}" r="3.6" fill="${white}"/><circle cx="${160-i%2}" cy="${y+5}" r="3.6" fill="${white}"/>`; }
  }
  if(t.has('Pinstripe')) p+=`<path d="M103,92 C99,140 100,180 104,205 M137,92 C141,140 140,180 136,205" stroke="${cream}" stroke-width="4.5" stroke-dasharray="5 3" fill="none" stroke-linecap="round"/>`;
  if(t.has('Drippy Dorsal')) for(let i=0;i<7;i++){ const y=100+i*15; p+=`<path d="M106,${y} q-6,6 -5,${10+R()*8} M134,${y+6} q6,6 5,${10+R()*8}" stroke="${cream}" stroke-width="3" fill="none" stroke-linecap="round"/>`; }
  if(t.has('Dalmatian')) for(let i=0;i<26;i++) p+=`<circle cx="${80+R()*80}" cy="${40+R()*230}" r="${1.4+R()*2.6}" fill="${R()<.25?'#b8261c':'#1a1614'}"/>`;
  // crests
  let crest='';
  for(let i=0;i<9;i++){ const y=46+i*8, x=88-Math.sin(i/8*Math.PI)*2 - (i<2?0:i*.8); crest+=`<path d="M${x},${y} l-7,3 l7,3 Z M${240-x},${y} l7,3 l-7,3 Z" fill="${mix(base,pat,.5)}"/>`; }
  const eyes=[96,144].map(x=>`<ellipse cx="${x}" cy="58" rx="10" ry="9" fill="${ax?'#8a8a86':'#a2702c'}"/><ellipse cx="${x}" cy="58" rx="2" ry="7" fill="#120d0a"/><circle cx="${x-3}" cy="55" r="1.8" fill="#fff" opacity=".8"/>`).join('');
  const bg = mix(ax?grey(PAL[animal.base]?.[1]||'#ccc'):(PAL[animal.base]||PAL.buckskin)[1], '#f5f1e8', .72);
  return `<svg viewBox="${({1:'45 18 150 150',head:'52 10 136 140',body:'58 78 124 175',tail:'95 190 125 120'})[crop]||'0 0 240 320'}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of ${animal.name}">
    <defs><clipPath id="${id}c">${sil}</clipPath>
      <radialGradient id="${id}bg" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="${mix(bg,'#fff',.4)}"/><stop offset="1" stop-color="${mix(bg,'#000',.12)}"/></radialGradient>
      <linearGradient id="${id}sh" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".25" stop-color="#000" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs>
    <rect width="240" height="320" fill="url(#${id}bg)"/>
    <g opacity=".14" fill="#000" transform="translate(5,7)">${sil}</g>
    ${legs}
    <g fill="${base}">${sil}</g>
    <g clip-path="url(#${id}c)">${p}<rect width="240" height="320" fill="url(#${id}sh)"/></g>
    ${crest}${eyes}
    <path d="M110,92 q10,5 20,0" stroke="${dark}" stroke-width="1.6" fill="none" opacity=".5"/>
  </svg>`;
}
