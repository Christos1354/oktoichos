/* Οκτώηχος · κοινά για όλες τις σελίδες · 25-12-2026 (v60) · Christos S Magides
   1) η επάνω μπάρα: ΠΙΣΩ · ΒΙΒΛΙΟΘΗΚΗ · ΕΥΡΕΣΗ · ΑΡΧΗ (στην ίδια θέση παντού)
   2) η εύρεση: πρώτα στο βιβλίο που είσαι μέσα και μετά σε όλα
   3) οι σύνδεσμοι που έχουν μέσα τους τα βιβλία PDF (π.χ. ονόματα μελοποιών) */
/* (8-11-2026) ΕΥΡΕΣΗ χωρίς ορθογραφία: η=ι=υ=ει=οι, ω=ο, αι=ε, διπλά γράμματα = ένα, χωρίς τόνους.
   Βρίσκει ΜΟΝΟ από την αρχή λέξης/συλλαβής, όχι από τη μέση. */
function evFold(t){
  let x=String(t||"").normalize("NFD")
    .replace(/([\u03b1\u03b5\u03bf\u0391\u0395\u039f])[\u0300\u0301\u0313\u0314]+[\u03b9\u03c5]/g,"$1\u03b7").replace(/[\u03b9\u03c5\u0399\u03a5][\u0300-\u0307\u0309-\u036f]*\u0308/g,"\u03b7")   // (25-12-2026) «ἄϋλος», «Μάιος»: δύο χωριστά φωνήεντα
    .replace(/[̀-ͯͅ]/g,"").toLowerCase()
    .replace(/µ/g,"μ").replace(/ς/g,"σ").replace(/ϲ/g,"σ");
  // (25-12-2026) λατινικά γράμματα που μοιάζουν με ελληνικά («N», «O» μέσα στα λόγια των βιβλίων)
  x=x.replace(/[a-z]/g,c=>({a:"α",b:"β",e:"ε",z:"ζ",h:"η",i:"ι",k:"κ",m:"μ",n:"ν",v:"ν",o:"ο",p:"ρ",t:"τ",y:"υ",u:"υ",x:"χ",w:"ω"}[c]||c));
  x=x.replace(/ου/g,"u").replace(/([αε])υ/g,"$1β").replace(/(ει|οι|υι)/g,"ι").replace(/αι/g,"ε")
     .replace(/[ηυ]/g,"ι").replace(/ω/g,"ο").replace(/γ[γκ]/g,"g");
  x=x.replace(/[^a-zα-ω\s]/g,"");
  return x.replace(/(.)\1+/g,"$1");
}
// συλλαβές → ένα κείμενο όπου το ΚΕΦΑΛΑΙΟ γράμμα σημαίνει «εδώ αρχίζει συλλαβή»
function evCode(syls){
  let o="";
  for(const sy of syls){ const f=evFold(sy).replace(/\s+/g,""); if(!f) continue;
    if((f==="αβ"||f==="εβ")&&o.slice(-2).toLowerCase()===f) continue;   // (25-12-2026) μέλισμα «αυ-αυ-αυ», «ευ-ευ»
    let first=true;
    for(const ch of f){
      if(o&&o[o.length-1].toLowerCase()===ch){ if(first){ o=o.slice(0,-1)+o[o.length-1].toUpperCase(); first=false; } continue; }
      o+=first?ch.toUpperCase():ch; first=false;
    }
  }
  return o;
}
// ευρετήριο ενός βιβλίου από την έτοιμη μουσική του
function evIndex(D){
  const P=[], S=(D.sect||[]).map(s=>[s.t||"",s.mode||""]);
  let li=0;
  (D.pages||[]).forEach(pg=>{
    const syls=[]; let sec=-1;
    for(let k=0;k<(pg.lines||[]).length;k++,li++){
      if(sec<0&&D.sect) for(let i=0;i<D.sect.length;i++) if(D.sect[i].l0<=li&&li<=D.sect[i].l1){ sec=i; break; }
      const L=(D.lines||[])[li]; if(!Array.isArray(L)) continue;
      L.forEach(n=>{ if(Array.isArray(n)&&typeof n[0]==="string") syls.push(n[0]); });
    }
    const c=evCode(syls); if(c) P.push([pg.pageNo,c,sec]);
  });
  return {v:1,p:P,s:S};
}
// βρίσκει τη φράση q σε κωδικοποιημένο κείμενο, μόνο σε αρχή συλλαβής
function evQ(q){ return evFold(q).replace(/\s+/g,"").replace(/(.)\1+/g,"$1"); }
// (20-12-2026) «γγ», «γκ» και «γ» ταιριάζουν μεταξύ τους (στο βιβλίο το «άγ-γε-λοι» είναι σε δύο συλλαβές)
const evRxC={};
function evRx(qq){ if(!evRxC[qq]){ let s=""; for(const ch of qq) s+=(ch==="g"||ch==="γ")?"(?:g|γκ|γ)":ch.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"); evRxC[qq]=s; } return new RegExp(evRxC[qq],"g"); }
// όλες οι θέσεις όπου βρίσκεται η φράση, μόνο σε αρχή συλλαβής: [[αρχή,τέλος],…]
function evAll(code,qq,max){
  const low=code.toLowerCase(), rx=evRx(qq), out=[]; let m;
  while((m=rx.exec(low))&&out.length<(max||1e9)){ const i=m.index; if(!m[0].length){ rx.lastIndex++; continue; }
    if(code[i]!==low[i]){ out.push([i,i+m[0].length]); rx.lastIndex=i+m[0].length; } else rx.lastIndex=i+1; }
  return out;
}
function evHit(code,qq){ return evAll(code,qq,1).length>0; }
// (25-12-2026) φράση που αρχίζει στο τέλος μιας σελίδας και συνεχίζει στην επόμενη · και στίχος που το μεγάλο αρχικό του γράμμα είναι ζωγραφιά μέσα στο βιβλίο
function evNext(P,k,qq){ const a=P[k][1], b=P[k+1]&&P[k+1][0]===P[k][0]+1?P[k+1][1]:""; if(!b) return a;
  return a+(a&&a[a.length-1].toLowerCase()===b[0].toLowerCase()?b.slice(1):b).slice(0,qq.length+4); }
function evPages(P,qq){ const go=q=>{ const o=[]; P.forEach((pg,k)=>{ const c=evAll(evNext(P,k,q),q,60).filter(h=>h[0]<pg[1].length).length; if(c) o.push([pg,c]); }); return o; };
  const r=go(qq); if(r.length||qq.length<8) return r; const r2=go(qq.slice(1)); r2.near=1; return r2; }
// για τίτλους: κάθε λέξη της εύρεσης να είναι αρχή κάποιας λέξης του τίτλου
function evTitleHit(title,qwords){
  const tw=evFold(title).split(/\s+/).filter(Boolean);
  return qwords.every(w=>tw.some(t=>t.startsWith(w)));
}
const evCache={};
function evLoad(path){ if(!evCache[path]) evCache[path]=fetch(path).then(r=>r.ok?r.json():null).catch(()=>null).then(j=>{ if(!j) delete evCache[path]; return j; }); return evCache[path]; }

// ---------- αποθήκη της συσκευής ----------
var OKT=window.OKT||{};window.OKT=OKT;
OKT.idb=function(mode,fn){return Promise.race([new Promise(function(res){try{var r=indexedDB.open("okt-pdf",1);r.onupgradeneeded=function(){r.result.createObjectStore("files");};r.onblocked=function(){res(null);};
  r.onsuccess=function(){try{var q=fn(r.result.transaction("files",mode).objectStore("files"));q.onsuccess=function(){res(q.result===undefined?null:q.result);r.result.close();};q.onerror=function(){res(null);r.result.close();};}catch(e){res(null);}};r.onerror=function(){res(null);};}catch(e){res(null);}}),new Promise(function(r){setTimeout(function(){r(null);},6000);})]);};
OKT.get=function(k){return OKT.idb("readonly",function(s){return s.get(k);});};
OKT.put=function(k,v){return OKT.idb("readwrite",function(s){return s.put(v,k);});};
OKT.hash=function(u8){var h=2166136261,step=Math.max(1,Math.floor(u8.length/4096));for(var i=0;i<u8.length;i+=step){h^=u8[i];h=Math.imul(h,16777619);}return (h>>>0).toString(36)+"-"+u8.length;};
OKT.lib=function(){try{var L=JSON.parse(localStorage.getItem("okt-lib"))||{};return Array.isArray(L.books)?L.books:[];}catch(e){return [];}};
OKT.books=async function(){var b=OKT.lib();if(b.some(function(x){return x&&x.ix;}))return b;
  try{var r=await fetch("library.json",{cache:"no-store"});if(r.ok){var j=await r.json();(j.books||[]).forEach(function(x){if(!b.some(function(y){return y.pdf===x.pdf;}))b.push(x);});}}catch(e){}return b;};
OKT.esc=function(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});};
// ευρετήριο ΚΑΘΕ βιβλίου: της κοινής βιβλιοθήκης από το έτοιμο αρχείο του, και όσων πρόσθεσες εσύ από τη μουσική που έχει ήδη διαβαστεί εδώ
async function evOfBook(bk){
  if(bk.ix) return evLoad(bk.ix+(bk.mv?"?v="+bk.mv:""));   // με αριθμό έκδοσης: αλλιώς η συσκευή κρατούσε για πάντα το παλιό ευρετήριο
  if(!bk.pdf) return null;
  try{ const k="ix2:"+bk.pdf, had=await OKT.get(k); if(had&&had.p) return had;
    const keys=((await OKT.idb("readonly",s=>s.getAllKeys()))||[]).filter(x=>typeof x==="string"&&x.startsWith("full:")); if(!keys.length) return null;
    const blob=await OKT.get(bk.pdf); if(!blob||!blob.arrayBuffer) return null;
    const h=OKT.hash(new Uint8Array(await blob.arrayBuffer())), num=x=>{ const m=x.match(/:r(\d+):f([\d.]+)$/); return m?Number(m[1])*1000+Number((m[2].split(".")[1])||0):0; };
    const mineK=keys.filter(x=>x.startsWith("full:"+h+":")).sort((a,b)=>num(b)-num(a))[0]; if(!mineK) return null;
    const D=await OKT.get(mineK); if(!D||!D.lines) return null; const ix=evIndex(D); await OKT.put(k,ix); return ix;
  }catch(e){ return null; } }
// ---------- αριθμός έκδοσης: φαίνεται στην αρχική σελίδα και στις ⚙ Ρυθμίσεις του βιβλίου ----------
OKT.VER="v64 · 29-12-2026";
(function(){const f=()=>document.querySelectorAll(".okt-ver").forEach(e=>{e.textContent=(e.dataset.p||"")+OKT.VER;});OKT.showVer=f;if(document.readyState!=="loading")f();else document.addEventListener("DOMContentLoaded",f);})();
// ---------- σύνδεσμοι του PDF: {σελίδα:[[x0,y0,x1,y1,σελίδα στόχου,ύψος στόχου],…]} σε κλάσματα της σελίδας ----------
OKT.pdfLinks=async function(doc,tick){
  const sz=[];let lastZ="";const out={sz},idx={},view={};   // sz: [σελίδα, πλάτος, ύψος] κάθε φορά που αλλάζει το μέγεθος της σελίδας
  const r4=v=>Math.round(v*1e4)/1e4;
  const vw=async p=>view[p]||(view[p]=(await doc.getPage(p)).getViewport({scale:1}));
  for(let p=1;p<=doc.numPages;p++){
    try{const pg=await doc.getPage(p),V=pg.getViewport({scale:1}),z=Math.round(V.width)+"x"+Math.round(V.height);if(z!==lastZ){sz.push([p,Math.round(V.width),Math.round(V.height)]);lastZ=z;}
      const an=await pg.getAnnotations();if(!an.length)continue;const L=[];let TX=null;
      const label=async q=>{if(!TX)TX=(await pg.getTextContent()).items.filter(i=>i.str&&i.str.trim()).map(i=>{const a=V.convertToViewportPoint(i.transform[4],i.transform[5]);return {x:a[0],y:a[1],w:i.width,s:i.str};});
        const x0=Math.min(q[0],q[2]),x1=Math.max(q[0],q[2]),y0=Math.min(q[1],q[3]),y1=Math.max(q[1],q[3]);
        return TX.filter(i=>i.x+i.w/2>x0-2&&i.x+i.w/2<x1+2&&i.y>y0+1&&i.y<=y1+1).sort((a,b)=>a.x-b.x).reduce((o,i)=>{const g=o.e==null?0:i.x-o.e;o.t+=(g>1.3?" ":"")+i.s;o.e=i.x+i.w;return o;},{t:"",e:null}).t.normalize("NFC").replace(/[.…·_\s]{4,}\d*\s*$/,"").replace(/\.{3,}/g," ").replace(/\s+/g," ").trim().slice(0,70);};
      for(const a of an){if(a.subtype!=="Link"||!a.dest)continue;
        try{const d=typeof a.dest==="string"?await doc.getDestination(a.dest):a.dest;if(!d||d[0]==null)continue;
          let t;if(typeof d[0]==="object"){const k=d[0].num+"."+d[0].gen;t=idx[k]!=null?idx[k]:(idx[k]=(await doc.getPageIndex(d[0]))+1);}else t=Number(d[0])+1;
          if(!(t>=1&&t<=doc.numPages)||t===p)continue;
          const TV=await vw(t),nm=d[1]&&d[1].name,top=nm==="XYZ"?d[3]:(nm==="FitH"||nm==="FitBH")?d[2]:null;
          let ty=0;if(typeof top==="number"){ty=TV.convertToViewportPoint(0,top)[1]/TV.height;ty=Math.min(.98,Math.max(0,ty));}
          const q=V.convertToViewportRectangle(a.rect);
          L.push([r4(Math.min(q[0],q[2])/V.width),r4(Math.min(q[1],q[3])/V.height),r4(Math.max(q[0],q[2])/V.width),r4(Math.max(q[1],q[3])/V.height),t,r4(ty),await label(q).catch(()=>"")]);
        }catch(e){}}
      if(L.length)out[p]=L;
    }catch(e){}
    if(p%8===0){if(tick)tick(p);await new Promise(r=>setTimeout(r,0));}}
  try{await autoLinks(doc,out,idx,vw,r4);}catch(e){console.error(e);}
  out.av=OKT.LKV;return out;};
// (29-12-2026, v63) ΑΥΤΟΜΑΤΟΙ ΣΥΝΔΕΣΜΟΙ σε κάθε βιβλίο: πολλά βιβλία δεν έχουν σύνδεσμο πάνω στα ονόματα, έχουν όμως κρυφούς σελιδοδείκτες
// (κεφάλαιο, ύμνος, μελοποιός, με σελίδα και ύψος). Όσα ονόματα είναι γραμμένα ανάμεσα στον τίτλο ενός ύμνου και στην πρώτη μελωδία του,
// ή στη σελίδα των περιεχομένων, γίνονται σύνδεσμοι προς τον σελιδοδείκτη τους.
OKT.LKV=2;
const lkN=t=>{let k=String(t).replace(/[(\[][^)\]]*\d[^)\]]*[)\]]/g," ").replace(/V/g,"β").replace(/M/g,"Μ").replace(/I/g,"Ι").replace(/[.…·_\s]{3,}\d*\s*$/,"").toLowerCase().normalize("NFD").replace(/[^α-ως]/g,"").replace(/ς/g,"σ");
  return k.replace(/κουντιαδη$/,"κουντιαδου").replace(/^κωνσταντπαπ/,"κωνσταντινουπαπ").replace(/^χρυσθεοδ/,"χρυσανθουθεοδ").replace(/^(ιμ)?βατοπαιδ.*/,"βατοπαιδ");};
const lkW=t=>String(t).split(/[\s.]+/).map(lkN).filter(w=>w.length>2);
async function autoLinks(doc,out,idx,vw,r4){
  const ol=await doc.getOutline();if(!ol||!ol.length)return;const N=doc.numPages,E=[];
  const walk=async(L,par)=>{for(const o of L){let e=null;try{const d=typeof o.dest==="string"?await doc.getDestination(o.dest):o.dest;
        if(d&&d[0]!=null){let t;if(typeof d[0]==="object"){const k=d[0].num+"."+d[0].gen;t=idx[k]!=null?idx[k]:(idx[k]=(await doc.getPageIndex(d[0]))+1);}else t=Number(d[0])+1;
          if(t>=1&&t<=N){const V=await vw(t),nm=d[1]&&d[1].name,top=nm==="XYZ"?d[3]:(nm==="FitH"||nm==="FitBH")?d[2]:null;let y=0;if(typeof top==="number")y=Math.min(.98,Math.max(0,V.convertToViewportPoint(0,top)[1]/V.height));
            e={p:t,y,t:(o.title||"").normalize("NFC").replace(/\s+/g," ").trim(),k:lkN(o.title||""),d:[],ch:!!(o.items&&o.items.length),i:E.length};E.push(e);for(const a of par)a.d.push(e);}}}catch(x){}
      if(o.items&&o.items.length)await walk(o.items,e?par.concat(e):par);}};
  await walk(ol,[]);if(E.length<3)return;
  const O=E.slice().sort((a,b)=>a.p-b.p||a.y-b.y||a.i-b.i),cellC={};
  const cells=async p=>{if(cellC[p])return cellC[p];const pg=await doc.getPage(p),V=await vw(p),T=[];
    for(const i of (await pg.getTextContent()).items){if(!i.str||!i.str.trim())continue;const a=V.convertToViewportPoint(i.transform[4],i.transform[5]);T.push({x:a[0],y:a[1],w:i.width,h:Math.hypot(i.transform[2],i.transform[3])||10,s:i.str});}
    T.sort((a,b)=>a.y-b.y||a.x-b.x);const R=[];for(const i of T){const l=R[R.length-1];if(l&&Math.abs(l.y-i.y)<2.5)l.a.push(i);else R.push({y:i.y,a:[i]});}
    const C=[];for(const l of R){l.a.sort((a,b)=>a.x-b.x);let c=null;for(const i of l.a){const g=c?i.x-c.x1:1e9;if(c&&g<Math.max(6,i.h*.6)&&g>-i.h*2){c.t+=(g>1.3?" ":"")+i.s;c.x1=Math.max(c.x1,i.x+i.w);c.h=Math.max(c.h,i.h);}else{c={x0:i.x,x1:i.x+i.w,y:l.y,h:i.h,t:i.s};C.push(c);}}}
    C.forEach(c=>{c.t=c.t.normalize("NFC").replace(/\s+/g," ").trim();c.k=lkN(c.t);});C.W=V.width;C.H=V.height;return cellC[p]=C;};
  const has=(p,c,C)=>(out[p]||[]).some(q=>{const x=(c.x0+c.x1)/2/C.W,y=(c.y-c.h*.35)/C.H;return q[0]<=x&&q[2]>=x&&q[1]<=y&&q[3]>=y;});
  const add=(p,c,C,e,lab)=>{(out[p]=out[p]||[]).push([r4(Math.max(0,c.x0-8)/C.W),r4((c.y-c.h-1)/C.H),r4(Math.min(C.W,c.x1+8)/C.W),r4((c.y+c.h*.35+1)/C.H),e.p,r4(e.y),(lab||c.t).replace(/[.…·_\s]{4,}\d*\s*$/,"").slice(0,70)]);};
  const fit=(c,L)=>{let m=L.filter(e=>e.k===c.k);if(!m.length)m=L.filter(e=>e.k.startsWith(c.k));if(!m.length)m=L.filter(e=>e.k.length>7&&c.k.length<e.k.length+26&&c.k.startsWith(e.k));
    if(!m.length&&c.k.length>9)m=L.filter(e=>e.k.endsWith(c.k));
    if(!m.length){const w=lkW(c.t);if(w.length>1&&w.length<5)m=L.filter(e=>{const v=lkW(e.t);return v.length>1&&v[0].slice(0,3)===w[0].slice(0,3)&&v.some((x,i)=>i&&w.some((z,j)=>j&&z.length>4&&x.slice(0,6)===z.slice(0,6)));});if(m.length>1)m=[];}
    return m;};
  // 1) πλαίσια με ονόματα κάτω από τον τίτλο του ύμνου
  for(let i=0;i<O.length;i++){const S=O[i],X=O[i+1];if(!S.d.length||!X)continue;if(X.p-S.p>3)continue;
    const G=[];for(let p=S.p;p<=X.p;p++){const C=await cells(p);for(const c of C){const y=(c.y-c.h*.8)/C.H;if(p===S.p&&y<S.y-.004)continue;if(p===X.p&&y>X.y-.002)continue;G.push([p,c,C]);}}
    const used={},hit=[],free=[],set=new Set();
    // «Όνομα» και από κάτω «Σύντομος / Ἀργή»: ο σελιδοδείκτης λέει «Όνομα (Σύντομος)» ή «Σύντομος Όνομα»
    const pair=c0=>{const c=c0[1],z=G.filter(o=>o[0]===c0[0]&&o[1].k.length>7&&c.y-o[1].y>4&&c.y-o[1].y<26).sort((a,b)=>Math.abs(a[1].x0+a[1].x1-c.x0-c.x1)-Math.abs(b[1].x0+b[1].x1-c.x0-c.x1))[0];
      return z&&S.d.find(e=>e.k===z[1].k+c.k||e.k===c.k+z[1].k);};
    for(const g of G){const c=g[1];if(c.k.length<4)continue;const pe=pair(g);if(pe){set.add(pe);hit.push([g,pe]);continue;}const m=c.k.length<5?[]:fit(c,S.d);if(!m.length){free.push(g);continue;}const k=m[0].k,u=used[k]||0;used[k]=u+1;if(u>=m.length&&hit.some(o=>o[0][1].k===c.k))continue;const e=m[Math.min(u,m.length-1)];set.add(e);hit.push([g,e]);}
    const base=hit.slice(),fr=free;
    // όνομα γραμμένο λίγο αλλιώς από τον σελιδοδείκτη: μόνο αν ταιριάζει το μικρό όνομα και μένει ένας μοναδικός
    if(hit.length>1)fr.forEach(g=>{const c=g[1],w=lkW(c.t);if(w.length<2||c.t.length>45||!base.some(o=>o[0][0]===g[0]&&Math.abs(o[0][1].h-c.h)<.6&&Math.abs(o[0][1].y-c.y)<24))return;
      const m=S.d.filter(e=>!set.has(e)&&!e.ch&&(lkW(e.t)[0]||"").slice(0,4)===w[0].slice(0,4));if(m.length===1){set.add(m[0]);hit.push([g,m[0]]);}});
    if(hit.length===1){const [g,e]=hit[0];if(g[1].k!==e.k&&e.p===g[0]&&e.y-g[1].y/g[2].H<.08)hit.length=0;}   // ο ίδιος ο τίτλος του ύμνου
    // αν το βιβλίο έχει δικό του σύνδεσμο που βγάζει έξω από τον ύμνο (λάθος του βιβλίου), κρατάμε τον σελιδοδείκτη
    for(const [g] of hit){const [p,c,C]=g;if(out[p])out[p]=out[p].filter(q=>{const x=(c.x0+c.x1)/2/C.W,y=(c.y-c.h*.35)/C.H;return !(q[0]<=x&&q[2]>=x&&q[1]<=y&&q[3]>=y)||S.d.some(e=>e.p===q[4]);});}
    const own=new Map();
    for(const [g,e] of hit){const [p,c,C]=g;if(!has(p,c,C))add(p,c,C,e);
      const m=(c.x0+c.x1)/2,h=C.filter(q=>/^(ηχοσ)?(πλ|βαρυσ|λεγετοσ)?[αβγδ]?$/.test(q.k)&&q.k&&c.y-q.y>0&&c.y-q.y<75).sort((a,b)=>Math.abs((a.x0+a.x1)/2-m)-Math.abs((b.x0+b.x1)/2-m)||b.y-a.y)[0];
      if(h){if(!own.has(h))own.set(h,[]);own.get(h).push([g,e]);}}
    for(const [h,L] of own)if(L.length===1){const [g,e]=L[0],c=g[1];if(Math.abs((h.x0+h.x1-c.x0-c.x1)/2)<25&&!has(g[0],h,g[2]))add(g[0],h,g[2],e,h.t+" · "+c.t);}
    await new Promise(r=>setTimeout(r,0));}
  // 2) σελίδες περιεχομένων χωρίς συνδέσμους: οι γραμμές με τη σειρά των σελιδοδεικτών
  let at=0;for(let p=1;p<=Math.min(N,30);p++){if(out[p])continue;const C=await cells(p),M=[];let a=at;
    for(const c of C){if(c.k.length<4)continue;let j=-1;for(let q=a;q<Math.min(E.length,a+25);q++)if(E[q].k===c.k&&E[q].p>p){j=q;break;}if(j<0)continue;M.push([c,E[j]]);a=j+1;}
    if(M.length>=6&&M.length>=C.filter(c=>c.k.length>3).length*.4){M.forEach(([c,e])=>add(p,c,C,e));at=a;}}
}
const lkC={};
OKT.sizeOf=(K,p)=>{let r=null;if(K&&K.sz)for(const s of K.sz){if(s[0]<=p)r=s;else break;}return r?[r[1],r[2]]:null;};
OKT.links=function(pdf){if(lkC[pdf])return lkC[pdf];
  return lkC[pdf]=(async()=>{if(/^vivlia\/.+\.pdf$/i.test(pdf)){try{const b=OKT.lib().find(x=>x&&x.pdf===pdf);const r=await fetch(pdf.replace(/\.pdf$/i,".links.json")+"?v="+((b&&b.mv)||1)+"&l=63");if(r.ok)return await r.json();}catch(e){}delete lkC[pdf];return null;}
    let h=await OKT.get("links:"+pdf);if(h&&h.av!==OKT.LKV)h=Object.assign({old:1},h);if(!h||h.old)delete lkC[pdf];return h;})();};
// ---------- βήματα «πίσω» μέσα στα βιβλία ----------
const BS="okt-bstack";
OKT.steps=function(){try{return JSON.parse(sessionStorage.getItem(BS)||"[]")||[];}catch(e){return [];}};
OKT.setSteps=function(a){try{sessionStorage.setItem(BS,JSON.stringify(a.slice(-60)));}catch(e){}};
OKT.push=function(u){if(!u)return;const a=OKT.steps();if(a[a.length-1]!==u)a.push(u);OKT.setSteps(a);OKT.refresh();};
OKT.isIndex=!!document.getElementById("viewLib");
OKT.here=function(){if(window.__oktView){const v=__oktView();if(v)return v;}return location.pathname.split("/").pop()+location.search;};
OKT.back=function(){
  const pk=document.getElementById("oktPick");if(pk){pk.remove();return true;}const pop=document.getElementById("oktFind");if(pop&&!pop.hidden){OKT.closeFind();return true;}
  if(OKT.isIndex)return window.__oktBack?__oktBack():false;
  const a=OKT.steps(),u=a.pop();
  if(u){OKT.setSteps(a);OKT.refresh();if(window.__oktPlace&&__oktPlace(u))return true;location.replace("./"+u);return true;}
  try{const c=window.__oktCur&&__oktCur();if(c)sessionStorage.setItem("okt-fwd",c);if(window.__oktSave)__oktSave();}catch(e){}
  let ui=null;try{ui=sessionStorage.getItem("okt-ui");}catch(e){}
  location.replace("./index.html"+(ui?"":"#lib"));return true;};
// φεύγω από βιβλίο προς Βιβλιοθήκη ή Αρχή: το ΠΙΣΩ εκεί ξαναγυρίζει στο βιβλίο, στο ίδιο σημείο
OKT.leave=function(ui){try{if(window.__oktSave)__oktSave();
    const st=JSON.parse(sessionStorage.getItem("okt-navstack")||"[]")||[],o=JSON.parse(sessionStorage.getItem("okt-ui")||"null");
    if(o)st.push({tab:o.tab,mode:o.mode,lv:o.libView,oid:o.openId,ed:!!o.editing,pg:o.pg||0,y:o.y||0});
    st.push({u:OKT.here(),bs:OKT.steps()});sessionStorage.setItem("okt-navstack",JSON.stringify(st.slice(-40)));sessionStorage.removeItem(BS);
    sessionStorage.setItem("okt-ui",JSON.stringify(ui));sessionStorage.setItem("okt-session","1");}catch(e){}
  location.href="./index.html";};
OKT.goLib=function(){OKT.closeFind();if(OKT.isIndex){document.getElementById("tabLib").click();return;}OKT.leave({tab:"lib",libView:"list",openId:null,editing:false,y:0});};
OKT.goHome=function(){OKT.closeFind();if(OKT.isIndex){document.getElementById("btnHome").click();return;}OKT.leave({tab:"scales",libView:"list",openId:null,editing:false,y:0});};
// ---------- η επάνω μπάρα ----------
const EN=()=>{if(!OKT.isIndex)return false;try{const v=localStorage.getItem("okt-lang");if(v)return v==="en";}catch(e){}return !/^el/i.test(navigator.language||"el");};
(function(){
  const s=document.createElement("style");s.textContent=`
  :root{--okt-top:58px}
  #oktTop{zoom:var(--zinv,1);position:fixed;left:0;right:0;top:0;z-index:45;box-sizing:border-box;height:calc(58px + env(safe-area-inset-top,0px));padding:calc(4px + env(safe-area-inset-top,0px)) max(6px,env(safe-area-inset-right,0px)) 4px max(6px,env(safe-area-inset-left,0px));display:flex;gap:6px;justify-content:center;background:#0a1230;border-bottom:2px solid #e2bd5e;box-shadow:0 4px 14px rgba(0,0,0,.4)}
  #oktTop button{flex:1 1 0;max-width:210px;min-width:0;height:48px;margin:0;padding:2px 3px;border-radius:12px;border:2px solid #e2bd5e;background:#172a5e;color:#f6ecd4;font:800 12px/1.1 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;white-space:nowrap;overflow:hidden;touch-action:manipulation}
  #oktTop button i{font-style:normal;font-size:21px;line-height:1}
  #oktTop #otBack{background:#6fa8ff;color:#0b1a33;border-color:#cfe0ff}#oktTop #otBack i{font-size:27px;line-height:.7}
  #oktTop #otFind{background:#ffd54a;color:#0e1838;border-color:#fff1b8}
  #oktTop #otFwd{flex:0 0 46px;background:#24407f}
  #oktTop button[hidden]{display:none!important}#oktTop.f5 button{font-size:10.5px}
  #oktTop button:disabled{opacity:.38}
  #oktTop button.on{outline:3px solid #fff;outline-offset:-4px}
  @media (min-width:700px){#oktTop button,#oktTop.f5 button{flex-direction:row;gap:9px;font-size:17px}#oktTop #otFwd{flex:0 0 150px}}
  @media (max-width:360px){#oktTop button{font-size:10.5px}}
  @media (orientation:landscape) and (max-height:600px){:root{--okt-top:44px}#oktTop{height:calc(44px + env(safe-area-inset-top,0px));padding-top:calc(2px + env(safe-area-inset-top,0px));padding-bottom:2px}#oktTop button{height:38px;flex-direction:row;gap:7px;font-size:14px}}
  .homebtn{display:none!important}
  body.editing #oktTop{display:none!important}
  #oktFind{zoom:var(--zinv,1);position:fixed;inset:0;z-index:70;background:#0e1838;color:#f6ecd4;display:flex;flex-direction:column;font-family:-apple-system,"Segoe UI",Roboto,Arial,sans-serif;padding:calc(8px + env(safe-area-inset-top,0px)) 0 0}
  #oktFind[hidden]{display:none!important}
  #oktFind .fh{display:flex;gap:8px;padding:4px 12px 10px;max-width:900px;width:100%;margin:0 auto;box-sizing:border-box;align-items:center}
  #oktFind input{flex:1 1 auto;min-width:0;font-size:22px;padding:13px 14px;border-radius:14px;border:3px solid #ffd54a;background:#fffaf0;color:#0e1838;box-sizing:border-box}
  #oktFind .fx{flex:0 0 auto;font-size:19px;font-weight:800;min-height:54px;padding:6px 14px;border-radius:14px;border:3px solid #ffd54a;background:#ffd54a;color:#0e1838;cursor:pointer}
  #oktFind .fr{flex:1 1 auto;overflow:auto;-webkit-overflow-scrolling:touch;padding:0 12px calc(30px + env(safe-area-inset-bottom,0px));max-width:900px;width:100%;margin:0 auto;box-sizing:border-box}
  #oktFind h3{font-size:19px;color:#ffd54a;margin:16px 0 6px;letter-spacing:.02em}
  #oktFind h4{font-size:18px;color:#e2bd5e;margin:14px 0 4px}
  #oktFind p{font-size:18px;line-height:1.4;margin:8px 0}
  #oktFind .r{display:flex;width:100%;justify-content:space-between;align-items:center;gap:10px;text-align:left;font-size:19px;line-height:1.35;padding:11px 13px;margin:6px 0;border-radius:13px;border:2px solid #e2bd5e;background:#172a5e;color:#f6ecd4;cursor:pointer;font-family:inherit}
  #oktFind .r small{display:block;font-size:16px;opacity:.85}
  #oktFind .r em{flex:0 0 auto;font-style:normal;font-size:15px;font-weight:800;background:#e2bd5e;color:#0e1838;border-radius:9px;padding:4px 8px}
  #oktFind .m{display:block;width:100%;font-size:18px;font-weight:800;padding:11px;margin:6px 0;border-radius:13px;border:2px dashed #e2bd5e;background:transparent;color:#ffd54a;cursor:pointer}
  .oktlk{position:absolute;z-index:4;cursor:pointer;border:0;box-shadow:0 1px 0 #2f6fd0;background:rgba(47,111,208,.12);border-radius:3px 3px 0 0;padding:0;margin:0;box-sizing:border-box;-webkit-tap-highlight-color:rgba(47,111,208,.4)}
  .oktlk:hover{background:rgba(47,111,208,.28)}`;
  document.head.appendChild(s);
  const mk=()=>{ if(document.getElementById("oktTop")) return;
    const b=document.createElement("nav");b.id="oktTop";b.setAttribute("data-noi18n","");b.setAttribute("aria-label","Μενού");
    b.innerHTML='<button type="button" id="otBack"><i>‹</i><span></span></button><button type="button" id="otLib"><i>📚</i><span></span></button><button type="button" id="otFind"><i>🔍</i><span></span></button><button type="button" id="otHome"><i>🏠</i><span></span></button><button type="button" id="otFwd" hidden><i>›</i><span></span></button>';
    document.body.appendChild(b);
    const $=i=>document.getElementById(i);
    $("otBack").onclick=()=>OKT.back();$("otLib").onclick=()=>OKT.goLib();$("otHome").onclick=()=>OKT.goHome();
    $("otFind").onclick=()=>OKT.openFind();$("otFwd").onclick=()=>{const f=$("btnNavFwd");if(f)f.click();};
    OKT.label();OKT.refresh();if(OKT.isIndex)setInterval(OKT.refresh,300);
    addEventListener("popstate",()=>{if(!OKT.isIndex){if(OKT.steps().length||!$("oktFind")||!$("oktFind").hidden)OKT.back();else history.back();}}); };
  OKT.label=()=>{const e=EN(),t={otBack:e?"BACK":"ΠΙΣΩ",otLib:e?"LIBRARY":"ΒΙΒΛΙΟΘΗΚΗ",otFind:e?"SEARCH":"ΕΥΡΕΣΗ",otHome:e?"HOME":"ΑΡΧΗ",otFwd:innerWidth>=700?(e?"FORWARD":"ΜΠΡΟΣΤΑ"):""};
    const l={otBack:"Ένα βήμα πίσω",otLib:"Βιβλιοθήκη",otFind:"Εύρεση",otHome:"Αρχική σελίδα",otFwd:"Ένα βήμα μπροστά"};
    Object.keys(t).forEach(k=>{const b=document.getElementById(k);if(!b)return;b.querySelector("span").textContent=t[k];b.setAttribute("aria-label",e?(t[k]||"FORWARD"):l[k]);});};
  OKT.refresh=()=>{const k=document.getElementById("otBack");if(!k)return;
    if(OKT.isIndex){k.disabled=!(window.__oktCanBack&&__oktCanBack());const f=document.getElementById("btnNavFwd"),g=document.getElementById("otFwd");if(f&&g){g.hidden=f.hidden;g.parentElement.classList.toggle("f5",!g.hidden);}
      const v=document.getElementById("viewLib");document.getElementById("otLib").classList.toggle("on",!!v&&!v.hidden);}
    else k.disabled=false;};
  if(document.body)mk();else document.addEventListener("DOMContentLoaded",mk);
  OKT.topH=()=>{const b=document.getElementById("oktTop");return b?b.offsetHeight:58;};
})();
// ---------- πάτημα σε σύνδεσμο: με το δάχτυλο, όταν τα ονόματα είναι κολλητά, ρωτά ποιο εννοείς με μεγάλα κουμπιά ----------
OKT.pick=function(K,q,e,r,go){
  const X=e.clientX,Y=e.clientY,touch=e.pointerType?e.pointerType!=="mouse":(matchMedia&&matchMedia("(pointer:coarse)").matches);
  const c=!touch?[]:K.map(l=>{const dx=Math.max(r.left+l[0]*r.width-X,0,X-(r.left+l[2]*r.width)),cy=r.top+(l[1]+l[3])/2*r.height;return {l,dx,dy:Math.abs(cy-Y),cy};}).filter(o=>o.dx<14&&o.dy<30).sort((a,b)=>(a.dy+a.dx)-(b.dy+b.dx)).filter((o,i,A)=>A.findIndex(x=>x.l[4]===o.l[4]&&x.l[5]===o.l[5])===i).slice(0,5).sort((a,b)=>a.cy-b.cy||a.l[0]-b.l[0]);
  if(c.length<2){go(c.length?c[0].l:q);return;}
  const old=document.getElementById("oktPick");if(old)old.remove();
  const w=document.createElement("div");w.id="oktPick";w.setAttribute("data-noi18n","");w.style.cssText="position:fixed;inset:0;z-index:68;background:rgba(5,10,30,.6);display:flex;align-items:flex-end;justify-content:center";
  const b=document.createElement("div");b.style.cssText="width:100%;max-width:640px;box-sizing:border-box;background:#0e1838;border:3px solid #ffd54a;border-bottom:0;border-radius:20px 20px 0 0;padding:14px 14px calc(16px + env(safe-area-inset-bottom,0px));font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif";
  b.innerHTML='<p style="margin:0 0 8px;font-size:21px;font-weight:800;color:#ffd54a">Ποιο θέλεις;</p>';
  const mk=(t,sub,f,hi)=>{const x=document.createElement("button");x.type="button";x.style.cssText="display:block;width:100%;text-align:left;font:700 20px/1.3 inherit;font-size:20px;font-weight:700;padding:13px 14px;margin:7px 0;border-radius:14px;border:"+(hi?"4px solid #ffd54a":"2px solid #e2bd5e")+";background:#172a5e;color:#f6ecd4;cursor:pointer";x.innerHTML=OKT.esc(t)+(sub?' <span style="opacity:.75;font-weight:400;font-size:17px">· σελίδα '+sub+'</span>':"");x.onclick=f;b.appendChild(x);};
  c.forEach(o=>mk(o.l[6]||"Σελίδα "+o.l[4],o.l[6]?o.l[4]:"",()=>{w.remove();go(o.l);},o.l===q));mk("✕ Κανένα","",()=>w.remove());
  w.onclick=ev=>{if(ev.target===w)w.remove();ev.stopPropagation();};w.appendChild(b);document.body.appendChild(w);};
// ---------- παράθυρο εύρεσης ----------
(function(){
  let run=0,tm=null,box=null;const E=OKT.esc;
  const url=(bk,p,q)=>"selida-vivlio.html?pdf="+encodeURIComponent(bk.pdf)+"&page="+p+"&auto=0&t="+encodeURIComponent(bk.title||"")+(q?"&q="+encodeURIComponent(q):"");
  function open(bk,p,q){ const cur=window.__oktBook&&__oktBook();
    OKT.closeFind();
    if(!OKT.isIndex&&cur&&cur.pdf===bk.pdf&&window.__oktGo){__oktGo(p,{q});return;}
    if(OKT.isIndex){try{window.__oktLeave&&__oktLeave(bk.id);}catch(e){}}else OKT.push(OKT.here());
    location.href="./"+url(bk,p,q); }
  function row(a,b,c,f){const x=document.createElement("button");x.type="button";x.className="r";x.innerHTML="<span>"+E(a)+"<small>"+E(b)+"</small></span>"+(c?"<em>"+E(c)+"</em>":"");x.onclick=f;return x;}
  function group(R,bk,ix,hits,q,first,own){
    const mk=([pg,c])=>{const s=ix.s&&ix.s[pg[2]];return row(s&&s[0]?s[0]:bk.title,"σελίδα "+pg[0]+" · "+(c===1?"1 φορά":c+" φορές"),s&&s[1]?s[1]:"",()=>open(bk,pg[0],q));};
    if(!own){const h=document.createElement("h4");h.textContent="📕 «"+bk.title+"» · "+(hits.length===1?"1 σελίδα":hits.length+" σελίδες")+(hits.near?" · σχεδόν ίδια φράση":"");R.appendChild(h);}
    hits.slice(0,first).forEach(h=>R.appendChild(mk(h)));
    if(hits.length>first){const m=document.createElement("button");m.type="button";m.className="m";const k=hits.length-first;m.textContent="▼ Δες "+(k===1?"άλλη 1 σελίδα":"άλλες "+k+" σελίδες");m.onclick=()=>{const f=document.createDocumentFragment();hits.slice(first,400).forEach(h=>f.appendChild(mk(h)));m.replaceWith(f);};R.appendChild(m);}}
  async function go(){const me=++run,R=document.getElementById("ofRes"),q=document.getElementById("ofQ").value.trim(),qq=evQ(q),words=evFold(q).split(/\s+/).filter(Boolean);
    try{sessionStorage.setItem("okt-findq",q);}catch(e){}
    const cur=window.__oktBook&&__oktBook();
    if(qq.length<2){R.innerHTML='<p>Γράψε μια λέξη ή έναν στίχο, όπως σου έρχεται: χωρίς τόνους και χωρίς ορθογραφία.</p>'+(cur?'<p>Ψάχνει πρώτα στο βιβλίο που είσαι μέσα, «'+E(cur.title)+'», και μετά σε όλα τα άλλα.</p>':'<p>Ψάχνει σε όλα τα βιβλία της Βιβλιοθήκης.</p>');return;}
    R.innerHTML='<p>⏳ Ψάχνω…</p>';
    const books=await OKT.books();if(me!==run)return;
    const f=document.createElement("div");
    if(cur){const bk=books.find(b=>b.pdf===cur.pdf)||cur,ix=(cur.full&&window.__evBook)||await evOfBook(bk);if(me!==run)return;
      const h=document.createElement("h3");f.appendChild(h);
      if(!ix||!ix.p||!ix.p.length){h.textContent="ΣΕ ΑΥΤΟ ΤΟ ΒΙΒΛΙΟ";const p=document.createElement("p");p.textContent="Το βιβλίο δεν έχει διαβαστεί ακόμη ολόκληρο (ή είναι φωτογραφημένο), γι' αυτό δεν μπορώ να ψάξω μέσα του.";f.appendChild(p);}
      else{const hits=evPages(ix.p,qq);h.textContent="ΣΕ ΑΥΤΟ ΤΟ ΒΙΒΛΙΟ · "+(hits.length?(hits.length===1?"1 σελίδα":hits.length+" σελίδες")+(hits.near?" (σχεδόν ίδια φράση)":""):"δεν βρέθηκε");group(f,bk,ix,hits,q,12,true);}
      R.innerHTML="";R.appendChild(f);}
    const wait=document.createElement("p");wait.textContent="⏳ Ψάχνω και στα άλλα βιβλία…";if(!cur)R.innerHTML="";R.appendChild(wait);
    const rest=books.filter(b=>b&&b.pdf&&(!cur||b.pdf!==cur.pdf)),g=document.createElement("div");
    // τίτλοι βιβλίων, ύμνων και οι δικοί σου ψαλμοί
    const T=[];rest.forEach(b=>{if(evTitleHit(b.title,words))T.push([b.title,"Βιβλίο","",()=>open(b,1,"")]);});
    let toc={};try{toc=JSON.parse(localStorage.getItem("okt-toc")||"{}")||{};}catch(e){}
    rest.concat(cur?[books.find(b=>b.pdf===cur.pdf)||cur]:[]).forEach(b=>{const it=(toc[b.pdf]&&toc[b.pdf].items)||b.toc||[];it.forEach(t=>{if(T.length<60&&evTitleHit(t[0],words))T.push([t[0],b.title+" · σελίδα "+t[1],t[2]||"",()=>open(b,t[1],"")]);});});
    try{(window.__oktMine?__oktMine():[]).forEach(m=>{if(evTitleHit(m.t,words))T.push([m.t,m.s,"",()=>{OKT.closeFind();m.go();}]);});}catch(e){}
    const all=qq.length>=3?await Promise.all(rest.map(b=>evOfBook(b).then(ix=>({b,ix})))):[];if(me!==run)return;wait.remove();
    const found=[],no=[];all.forEach(({b,ix})=>{if(!ix||!ix.p||!ix.p.length){no.push(b.title);return;}const h=evPages(ix.p,qq);if(h.length)found.push([b,ix,h]);});
    found.sort((a,b)=>(a[2].near||0)-(b[2].near||0));
    const n=found.reduce((a,x)=>a+x[2].length,0),h=document.createElement("h3");
    h.textContent=(cur?"ΣΕ ΟΛΑ ΤΑ ΑΛΛΑ ΒΙΒΛΙΑ":"ΣΕ ΟΛΑ ΤΑ ΒΙΒΛΙΑ")+" · "+(n?(n===1?"1 σελίδα":n+" σελίδες")+" σε "+(found.length===1?"1 βιβλίο":found.length+" βιβλία"):"δεν βρέθηκε");g.appendChild(h);
    found.forEach(([b,ix,x])=>group(g,b,ix,x,q,4,false));
    if(T.length){const h2=document.createElement("h3");h2.textContent="ΣΕ ΤΙΤΛΟΥΣ · "+T.length+(T.length>=60?"+":"");g.appendChild(h2);const put=(a)=>a.forEach(t=>g.appendChild(row(...t)));put(T.slice(0,8));
      if(T.length>8){const m=document.createElement("button");m.type="button";m.className="m";m.textContent="▼ Δες και τους άλλους τίτλους";m.onclick=()=>{const d=document.createDocumentFragment();T.slice(8).forEach(t=>d.appendChild(row(...t)));m.replaceWith(d);};g.appendChild(m);}}
    if(no.length){const p=document.createElement("p");p.style.opacity=".8";p.textContent="Δεν μπορώ να ψάξω ακόμη σε: "+no.slice(0,6).map(t=>"«"+t+"»").join(", ")+(no.length>6?" κ.ά.":"")+". Αν το πρόσθεσες εσύ, άνοιξέ το μία φορά για να διαβαστεί ολόκληρο. Τα φωτογραφημένα βιβλία δεν διαβάζονται.";g.appendChild(p);}
    R.appendChild(g);}
  OKT.openFind=function(){
    if(!box){box=document.createElement("div");box.id="oktFind";box.setAttribute("data-noi18n","");box.setAttribute("role","dialog");box.setAttribute("aria-label","Εύρεση");
      box.innerHTML='<div class="fh"><input id="ofQ" type="search" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="🔍 Λέξη ή στίχος…" aria-label="Λέξη ή στίχος"><button type="button" class="fx" id="ofX">✕ Κλείσε</button></div><div class="fr" id="ofRes"></div>';
      document.body.appendChild(box);
      document.getElementById("ofX").onclick=OKT.closeFind;const i=document.getElementById("ofQ");
      i.oninput=()=>{clearTimeout(tm);tm=setTimeout(go,300);};i.onkeydown=e=>{e.stopPropagation();if(e.key==="Enter"){clearTimeout(tm);i.blur();go();}if(e.key==="Escape")OKT.closeFind();};
      let o="";try{o=sessionStorage.getItem("okt-findq")||"";}catch(e){}i.value=o;}
    box.hidden=false;document.documentElement.style.overflow="hidden";const i=document.getElementById("ofQ");i.focus();i.select();go();};
  OKT.closeFind=function(){run++;if(box)box.hidden=true;document.documentElement.style.overflow="";};
})();
