/* Showcase copy of the live site's data-driven wheel and box-tree renderers.
   Hardcoded family names were removed. The centre label, start strip, and
   quarter titles are read from DATA / QUARTERS (see data/sample_*.json).
   The layout math is unchanged. */
/* v42: fully data-driven ancestry wheel. No call-out boxes and no leader lines:
   every name is printed inside its own wedge. Ring g spans radius r0(g)..r1(g);
   slot n of generation g starts at (2^(g+1)-1-n)*360/2^g degrees clockwise from the top.
   Rings 0-6 are 43.65 thick; rings 7 and up are 110 thick so long names fit along the spoke.
   Works for any generation (10+ ready): it simply draws whoever is in DATA. */
function buildWheel(DATA, COLLAPSE){
 const CX=504, CY=504, RW=43.65, RT=110, D2R=Math.PI/180, CW=0.58;
 const gOf=n=>31-Math.clz32(n);
 const r0=g=>g<=7?RW*g:RW*7+RT*(g-7);   // ring 7 starts where ring 6 ends
 const R0=g=>g<=6?RW*g:RW*7+RT*(g-7), R1=g=>R0(g+1);
 const pol=(r,a)=>[CX+r*Math.sin(a*D2R),CY-r*Math.cos(a*D2R)];
 const f=v=>Math.round(v*100)/100;
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 const byId=new Map(DATA.map(p=>[p.id,p]));
 const slots=new Map(); DATA.forEach(p=>{if(p.id>1)slots.set(p.id,{p,link:p.id})});
 Object.keys(COLLAPSE||{}).forEach(k=>{const q=byId.get(COLLAPSE[k]);if(q)slots.set(+k,{p:q,link:q.id,collapse:true})});
 let maxG=6; slots.forEach((v,n)=>{maxG=Math.max(maxG,gOf(n))});
 const blue=n=>(n>>(gOf(n)-1))===2;
 const FILL=n=>blue(n)?"#c9dbef":"#cde8d4";
 const SC={V:"#1b5e20",SP:"#1565c0",P:"#8a4b00"};
 function wedge(g,a0,a1){const ra=R0(g),rb=R1(g),[ax,ay]=pol(ra,a0),[bx,by]=pol(rb,a0),[cx,cy]=pol(rb,a1),[dx,dy]=pol(ra,a1),big=(a1-a0)>180?1:0;
  return `M ${f(ax)} ${f(ay)} L ${f(bx)} ${f(by)} A ${f(rb)} ${f(rb)} 0 ${big} 1 ${f(cx)} ${f(cy)} L ${f(dx)} ${f(dy)} A ${f(ra)} ${f(ra)} 0 ${big} 0 ${f(ax)} ${f(ay)} Z`}
 /* choose the largest font that fits: across = space across the text lines, along = space along each line */
 function layout(p,across,along,extra){
  const st=p.status?"("+p.status+")":"";
  const L=(p.chart&&p.chart.length?p.chart:[p.name]).slice();
  const full=L.join(" ");
  const opts=[];
  opts.push(L.concat(st?[st]:[]).map(s=>({t:s})));
  opts.push([{t:L[0]},{t:(L.slice(1).join(" ")+" "+st).trim()||"",}].filter(x=>x.t));
  opts.push([{t:(full+" "+st).trim()}]);
  if(extra) opts.forEach(o=>o.push({t:extra,sub:true}));
  let best=null;
  opts.forEach(o=>{const n=o.length,mx=Math.max(...o.map(x=>x.t.length));
   const fs=Math.min(8.2,across/(n*1.22),along/(mx*CW));
   if(!best||fs>best.fs+0.05)best={fs,lines:o}});
  best.fs=Math.max(best.fs,2.2);
  return best;
 }
 function label(p,rot,x,y,fit,fillCol){
  const lh=fit.fs*1.22,n=fit.lines.length,y0=-(n-1)*lh/2+fit.fs*0.35;
  let h=`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})" style="pointer-events:none">`;
  fit.lines.forEach((l,i)=>{const isSt=/^\((V|SP|P)\)$/.test(l.t);
   h+=`<text x="0" y="${f(y0+i*lh)}" style="font-size:${f(fit.fs*(l.sub?0.85:1))}px;font-family:'DejaVu Sans';text-anchor:middle;fill:${isSt?(SC[l.t.slice(1,-1)]||"#15202b"):"#15202b"};${l.sub?"font-style:italic;":""}">${esc(l.t)}</text>`});
  return h+"</g>";
 }
 function place(p,g,am,w,extra){
  const ra=R0(g),rb=R1(g),rm=(ra+rb)/2,[x,y]=pol(rm,am),th=rb-ra;
  if(g<=2){const fit=layout(p,Math.min(th*1.1,60),th*0.98,extra);return label(p,0,x,y,fit)}
  const arcMid=rm*w*D2R;
  if(g<=4){ // tangential
   const fit=layout(p,th*0.9,Math.min(arcMid*0.95,th*3.2),extra);
   const rot=(am>90&&am<270)?am+180:am; return label(p,rot,x,y,fit)}
  // radial, upright on both halves
  const fit=layout(p,arcMid*0.9,th*0.93,extra);
  const rot=am<180?am-90:am+90; return label(p,rot,x,y,fit);
 }
 let out="";
 // faint empty slots in the inner rings, so the shape of the wheel reads
 for(let g=1;g<=6;g++){const N=1<<g,w=360/N;for(let n=N;n<2*N;n++){if(slots.has(n))continue;
  const a0=(2*N-1-n)*w;out+=`<path d="${wedge(g,a0,a0+w)}" style="fill:#f7f7f7;stroke:#c4c4c4;stroke-width:.3"/>`}}
 // filled wedges
 let texts="";
 slots.forEach((s,n)=>{const g=gOf(n),N=1<<g,w=360/N,a0=(2*N-1-n)*w,a1=a0+w,am=a0+w/2,p=s.p;
  const imm=p.immigrant&&!s.collapse;
  const id="w-"+n+'" data-slot="'+n+(s.link!==n?'" data-link="'+s.link:"");
  out+=`<g id="${id}"><path d="${wedge(g,a0,a1)}" style="fill:${FILL(n)};stroke:${s.collapse?"#8a4b00":"#000"};stroke-width:${s.collapse?0.9:0.4}${s.collapse?";stroke-dasharray:2.2 1.4":""}"/>`
  +(imm?`<path d="${wedge(g,a0,a1)}" style="fill:none;stroke:#d4a017;stroke-width:1.25"/>`:"")
  +place(s.collapse?Object.assign({},p,{status:""}):p,g,am,w,s.collapse?"= slot "+s.link:null)+"</g>";
 });
 // centre: home person (id 1) and optional siblings from DATA
 const home=byId.get(1);
 const centreLines=(home&&Array.isArray(home.centreLines)&&home.centreLines.length)
   ? home.centreLines
   : [((home&&(home.chartName||home.name))||"Ancestor A")];
 const c0=-(centreLines.length-1)*10;
 const centreTexts=centreLines.map((t,i)=>`<text x="${CX}" y="${CY+c0+i*10}" style="font-size:9px;font-family:'DejaVu Sans';text-anchor:middle;fill:#15202b">${esc(t)}</text>`).join("");
 const cStat=(home&&home.status)||"";
 const cCol={V:"#1b5e20",SP:"#1565c0",P:"#8a4b00"};
 out+=`<g id="centre"><circle cx="${CX}" cy="${CY}" r="${RW}" style="fill:#f3e6b8;stroke:#000;stroke-width:.4"/>`
  +centreTexts
  +(cStat?`<text x="${CX}" y="${CY+c0+centreLines.length*10+2}" style="font-size:6.5px;font-family:'DejaVu Sans';text-anchor:middle;fill:${cCol[cStat]||"#15202b"}">(${esc(cStat)})</text>`:"")
  +`</g>`;
 const RO=R1(maxG)+10;
 const top=CY-RO, left=CX-RO, size=RO*2;
 out+=`<text x="${f(left+4)}" y="${f(top+8)}" style="font-size:11px;font-weight:bold;font-family:'DejaVu Sans';fill:#1565c0">FATHER’S SIDE</text>`
  +`<text x="${f(left+size-4)}" y="${f(top+8)}" style="font-size:11px;font-weight:bold;font-family:'DejaVu Sans';text-anchor:end;fill:#2e7d32">MOTHER’S SIDE</text>`
  +`<text x="${CX}" y="${f(CY+RO+26)}" style="font-size:14px;font-family:'DejaVu Sans';text-anchor:middle;fill:#14213D">Direct Line Ancestry Wheel</text>`
  +`<g transform="translate(${f(left+4)} ${f(CY+RO-6)})" style="font-size:7px;font-family:'DejaVu Sans'"><rect width="9" height="9" style="fill:#c9dbef;stroke:#000;stroke-width:.4"/><text x="13" y="7.5">Father’s side</text><rect y="13" width="9" height="9" style="fill:#cde8d4;stroke:#000;stroke-width:.4"/><text x="13" y="20.5">Mother’s side</text><rect y="26" width="9" height="9" style="fill:none;stroke:#d4a017;stroke-width:1.25"/><text x="13" y="33.5">European immigrant</text></g>`;
 return {svg:out, box:[f(left),f(top),f(size),f(size+40)]};
}

/* v43: data-driven family tree (box diagram). Four quarters (the four grandparents' lines),
   each laid out left to right: the grandparent at the left, ancestors to the right, one
   column per generation. Built from the same DATA as the wheel, so it stays in sync. */
function buildTree(DATA, COLLAPSE){
 const byId=new Map(DATA.map(p=>[p.id,p]));
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
 const BW=172, BH=38, CW=214, PITCH=46, PAD=18, TOP=40;
 const SC={V:"#2e7d32",SP:"#7b3fa0",P:"#1565c0"};
 const QS=(typeof QUARTERS!=="undefined"&&QUARTERS&&QUARTERS.length)
   ? QUARTERS.map(q=>[q.id, q.root, q.title])
   : [["line-a",4,"Line A (sample)"],["line-b",5,"Line B (sample)"],["line-c",6,"Line C (sample)"],["line-d",7,"Line D (sample)"]];
 const hideYears=new Set(DATA.filter(p=>p.living).map(p=>p.id));
 function node(n,d){
  const p=byId.get(n);
  if(!p) return null;
  const kids=[];
  [2*n,2*n+1].forEach(c=>{
   if(byId.has(c)) kids.push(node(c,d+1));
   else if(COLLAPSE&&COLLAPSE[c]&&byId.get(COLLAPSE[c])) kids.push({n:c,p:byId.get(COLLAPSE[c]),d:d+1,ref:true,kids:[]});
  });
  return {n,p,d,kids};
 }
 let y=0;
 function lay(t){ if(!t.kids.length){t.y=y;y+=PITCH;} else {t.kids.forEach(lay);t.y=(t.kids[0].y+t.kids[t.kids.length-1].y)/2;} }
 function depth(t){return Math.max(t.d,...t.kids.map(depth))}
 let out="", meta={quarters:{}}, Y=0, maxW=0;
 // start strip: home person and parents (ids 1, 2, 3) from DATA
 const startY=Y+34;
 const homeP=byId.get(1);
 const strip=[[1,"",0],[2,"",1],[3,"",2]];
 const stripTitle=homeP?("The starting point: "+(homeP.chartName||homeP.name)):"The starting point";
 out+=`<text x="${PAD}" y="${Y+22}" style="font:600 15px 'Cormorant Garamond',Georgia,serif;fill:#14213D">${esc(stripTitle)}</text>`;
 const box=(x,yy,p,link,opts)=>{
  opts=opts||{};
  const st=p.status||"", col=SC[st]||"#555";
  const yrs=(hideYears.has(p.id)||opts.noYears)?"":(p.years&&p.years!=="(unknown)"?p.years:"");
  const nm=p.chartName||p.name; const fs=Math.min(11.5,(BW-26)/(nm.length*0.56));
  let h=`<g class="fp" data-p="${link}" style="cursor:pointer"><rect x="${x}" y="${yy}" width="${BW}" height="${BH}" rx="4" style="fill:${opts.ref?"#fbf5e6":"#f4efe0"};stroke:${opts.ref?"#8a4b00":col};stroke-width:1.1${opts.ref?";stroke-dasharray:3 2":""}"/><rect x="${x}" y="${yy}" width="5" height="${BH}" rx="2" style="fill:${col}"/>`;
  h+=`<text x="${x+BW/2+2}" y="${yy+15}" style="font:600 ${fs.toFixed(2)}px 'DejaVu Sans',sans-serif;text-anchor:middle;fill:#14213D">${esc(nm)}</text>`;
  const sub=opts.ref?("same as slot "+link):yrs;
  h+=`<text x="${x+BW/2-(st&&!opts.ref?10:0)+2}" y="${yy+29}" style="font:9.5px 'DejaVu Sans',sans-serif;text-anchor:middle;fill:#4A5068">${esc(sub)}</text>`;
  if(st&&!opts.ref) h+=`<text x="${x+BW-8}" y="${yy+29}" style="font:700 9px 'DejaVu Sans',sans-serif;text-anchor:end;fill:${col}">(${esc(st)})</text>`;
  return h+"</g>";
 };
 strip.forEach(([n],i)=>{const p=byId.get(n); if(p) out+=box(PAD+i*(BW+20),startY+8,p,n,{noYears:true});});
 Y=startY+8+BH+26;
 QS.forEach(([key,slot,title])=>{
  const t=node(slot,0); if(!t) return;
  y=0; lay(t);
  const nd=depth(t), qh=y+TOP+PAD, qw=(nd+1)*CW-(CW-BW)+PAD*2;
  const qx=10, qy=Y;
  let g=`<rect x="${qx}" y="${qy}" width="${qw}" height="${qh}" rx="10" style="fill:#fbfcfe;stroke:#c5cbd6;stroke-width:1"/><text x="${qx+PAD}" y="${qy+26}" style="font:600 17px 'Cormorant Garamond',Georgia,serif;fill:#14213D">${esc(title)}</text>`;
  const lines=[],boxes=[];
  (function walk(t){
   const bx=qx+PAD+t.d*CW, by=qy+TOP+t.y;
   boxes.push(box(bx,by,t.p,t.ref?t.p.id:t.n,{ref:t.ref}));
   t.kids.forEach(k=>{
    const kx=qx+PAD+k.d*CW, ky=qy+TOP+k.y, x1=bx+BW, y1=by+BH/2, x2=kx, y2=ky+BH/2, mx=(x1+x2)/2;
    const solid=(k.p.status==="V")&&!k.ref;
    lines.push(`<path d="M ${x1} ${y1} H ${mx} V ${y2} H ${x2}" style="fill:none;stroke:#14213D;stroke-width:1.1;${solid?"":"stroke-dasharray:4 3;"}"/>`);
    walk(k);
   });
  })(t);
  out+=g+lines.join("")+boxes.join("");
  meta.quarters[key]={title,x:qx,y:qy,w:qw,h:qh,col:0};
  maxW=Math.max(maxW,qw+20); Y+=qh+18;
 });
 out+=`<g transform="translate(${PAD} ${Y+4})" style="font:10px 'DejaVu Sans',sans-serif;fill:#4A5068"><text y="8">Solid line: verified parent link. Dashed line: strong probable or probable.</text><text y="22">Badge: (V) verified, (SP) strong probable, (P) probable. A dashed brown box marks a person who appears twice (pedigree collapse).</text></g>`;
 meta.W=Math.max(maxW,520); meta.H=Y+40;
 return {svg:out, meta};
}
