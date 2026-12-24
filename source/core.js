// محاكاة: shared library. Every simulator registers itself with MH.add({...}). See SPEC.md.
const MH=(()=>{
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sims={};let uid=0;
const $=(r,s)=>r.querySelector(s);
const node=(el,html)=>{const t=document.createElement('template');t.innerHTML=html.trim();const n=t.content.firstElementChild;el.append(n);return n};

// ---- numbers and maths markup (decimal comma, Latin digits, LTR isolation) ----
const fix=(x,d=2)=>{let v=(+x).toFixed(d);if(+v===0)v=(0).toFixed(d);return v.replace('.',',').replace('-','−')};
const sig=(x,n=3)=>{x=+x;if(x===0)return'0';const a=Math.abs(x);
 if(a>=1e5||a<1e-3){let[m,e]=x.toExponential(n-1).split('e');return String(+m).replace('.',',').replace('-','−')+'×10<sup>'+String(+e).replace('-','−')+'</sup>'}
 return String(+x.toPrecision(n)).replace('.',',').replace('-','−')};
const num=v=>{const s=String(v).trim().replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace('−','-').replace(/[,٫]/,'.').replace(/\s*[x×*]\s*10\^?\s*/,'e');const x=Number(s);return s!==''&&isFinite(x)?x:null};
// need: decimals that show a GIVEN value as it was typed (at least d, at most 4 significant digits); giv: that value as text.
// dig: decimals that keep 2 significant digits for a CALCULATED quantity whose largest value is M (at least d).
const need=(v,d)=>{const cap=v?Math.max(d,Math.min(7,3-Math.floor(Math.log10(Math.abs(v))+1e-9))):d;while(d<cap&&Math.abs(+(+v).toFixed(d)-v)>1e-9*Math.abs(v))d++;return d},giv=(v,d=0)=>fix(v,need(v,d));
const dig=(M,d)=>{M=Math.abs(M);return M>1e-12&&isFinite(M)?Math.max(d,Math.min(9,1-Math.floor(Math.log10(M)+1e-9))):d};
// MH.field whose typed value is never shown rounded; a computed (locked) field keeps its decimals
const exactField=(el,o)=>{const d=o.dec;let f;return f=MH.field(el,Object.defineProperty({...o},'dec',{get:()=>f&&f.el.classList.contains('calc')?d:need(f?f.get():o.value,d)}))};
const m=s=>`<bdi>${s}</bdi>`,sub=(a,b)=>`${a}<sub>${b}</sub>`,frac=(a,b)=>`<span class="f"><span>${a}</span><span>${b}</span></span>`;
const pick=a=>a[Math.floor(Math.random()*a.length)];

// ---- controls ----
function slider(el,o){const id='s'+(++uid),n=node(el,`<div class="sl"><label for="${id}"><span>${o.label}${o.sym?' '+m(o.sym):''}</span><b>${m('')}</b></label><input type="range" id="${id}" min="${o.min}" max="${o.max}" step="${o.step}"></div>`),i=$(n,'input'),b=$(n,'b bdi');
 const show=v=>b.innerHTML=o.show?o.show(v):sig(v,4)+(o.unit?' '+o.unit:'');i.value=o.value;show(+i.value);
 i.oninput=()=>{show(+i.value);o.on(+i.value)};
 return{el:n,get:()=>+i.value,set:v=>{i.value=v;show(+i.value)},lock:(on,text)=>{i.disabled=on;if(text!=null)b.innerHTML=text;else show(+i.value)}}}
function seg(el,o){const n=node(el,`<div class="${o.wrap?'row':'seg'}" role="group" aria-label="${o.label||''}"></div>`);let v=o.value;
 const bs=o.options.map(x=>{const b=node(n,`<button type="button">${x.label}</button>`);b.onclick=()=>{set(x.v);o.on(x.v)};return[x.v,b]});
 const set=x=>{v=x;for(const[k,b]of bs)b.setAttribute('aria-pressed',k===x)};set(v);return{el:n,get:()=>v,set}}
function toggle(el,o){const b=node(el,`<button type="button">${o.label}</button>`);let v=!!o.value;const set=x=>{v=x;b.setAttribute('aria-pressed',v)};set(v);b.onclick=()=>{set(!v);o.on(v)};return{el:b,get:()=>v,set}}
function button(el,o){const b=node(el,`<button type="button" class="${o.main?'go':''}">${o.label}</button>`);b.onclick=o.on;return b}
function readout(el){const n=node(el,'<div class="read"></div>');return{el:n,set:a=>{n.innerHTML=a.map(([s,v])=>`<div><span>${s}</span><b>${v}</b></div>`).join('')}}}

// ---- drawing ----
function stage(el,o){return node(el,`<svg class="stage" role="img" aria-label="${o.label}" viewBox="0 0 ${o.w} ${o.h}" ${o.maxw?`style="max-width:${o.maxw}px;margin-inline:auto"`:''}></svg>`)}
// SVG text symbol with a subscript: svgSym('u','C')
const svgSym=(a,b)=>b?`${a}<tspan dy="4" font-size=".72em">${b}</tspan><tspan dy="-4">&#8203;</tspan>`:a;
// vector arrow; o={color,width,label,lx,ly}. Returns '' when shorter than 3 px.
function arrow(x1,y1,x2,y2,o={}){const L=Math.hypot(x2-x1,y2-y1);if(L<3)return'';const w=o.width||4,c=o.color||'var(--red)',h=Math.min(5+w*2.2,L*.7),ux=(x2-x1)/L,uy=(y2-y1)/L,bx=x2-ux*h,by=y2-uy*h,k=h*.55;
 return`<path d="M${x1} ${y1}L${bx} ${by}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="M${x2} ${y2}L${bx-uy*k} ${by+ux*k}L${bx+uy*k} ${by-ux*k}z" fill="${c}" stroke="none"/>`+(o.label?`<text x="${x2+(o.lx??10)}" y="${y2+(o.ly??5)}" style="fill:${c};font-weight:600">${o.label}</text>`:'')}
const nice=x=>{if(!(x>0))return 1;const k=10**Math.floor(Math.log10(x)+1e-9),f=x/k;return(f<=1.0001?1:f<=2.0001?2:f<=5.0001?5:10)*k};
const decs=st=>Math.max(0,-Math.floor(Math.log10(st)+1e-9));
// graph on millimetre paper
function plot(el,o){
 const wrap=node(el,'<div></div>'),svg=node(wrap,`<svg class="plot" role="img" aria-label="${o.label}"></svg>`),cid='c'+(++uid);
 let A=null,G=null,items=[],track=null,cur=.6,ci=null,ct=null;
 if(o.cursor){const id='r'+(++uid);const n=node(wrap,`<div><label for="${id}" class="soft">مؤشر القراءة: <bdi></bdi></label><input type="range" id="${id}" min="0" max="1000" value="600"></div>`);ci=$(n,'input');ct=$(n,'bdi');ci.oninput=()=>{cur=ci.value/1000;o.onCursor&&o.onCursor();paint()};
  const pt=e=>{if(!G)return;cur=Math.max(0,Math.min(1,(at(e,svg)[0]-G.L)/G.pw));ci.value=cur*1000;o.onCursor&&o.onCursor();paint()};
  svg.style.cursor='crosshair';svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);pt(e)};svg.onpointermove=e=>{if(e.buttons)pt(e)}}
 function layout(){const W=svg.clientWidth,H=svg.clientHeight;if(!W||!A)return G=null;const fs=parseFloat(getComputedStyle(document.documentElement).fontSize)/16;
  const sx=nice((A.x1-A.x0)/(W<540?5:10)),sy=A.sy||nice((A.y1-A.y0)/5);
  const y0=Math.floor(A.y0/sy+1e-9)*sy,y1=Math.ceil(A.y1/sy-1e-9)*sy;
  const wd=Math.max(...[y0,y1].map(y=>fix(y,decs(sy)).length)),L=(wd>6?12+9*wd:54)*fs,R=18,T=30*fs,B=46*fs,pw=W-L-R,ph=H-T-B; // wider margin for graduations such as 0,00025
  const X=x=>L+pw*(x-A.x0)/(A.x1-A.x0),Y=y=>T+ph*(y1-y)/(y1-y0);
  let d1='',d2='',tx='';const mn=(px)=>px>=48?10:px>=22?5:2;
  const nx=mn(pw*sx/(A.x1-A.x0)),ny=mn(ph*sy/(y1-y0)),ox=Math.max(T,Math.min(H-B,Y(0))),every=Math.ceil((Math.max(...[A.x0,A.x1].map(v=>fix(v,decs(sx)).length))*8.4+4)*fs/(pw*sx/(A.x1-A.x0))); // long numbers: write one graduation out of two
  for(let i=Math.ceil(A.x0/sx*nx-1e-6);i<=A.x1/sx*nx+1e-6;i++){const v=i*sx/nx,x=X(v).toFixed(1);if(i%nx)d1+=`M${x} ${T}V${H-B}`;else{d2+=`M${x} ${T}V${H-B}`;if((Math.abs(v-A.x0)>1e-9||A.x0)&&i/nx%every===0)tx+=`<text x="${x}" y="${H-B+17*fs}" text-anchor="middle">${fix(v,decs(sx))}</text>`}}
  for(let i=Math.round(y0/sy*ny);i<=Math.round(y1/sy*ny);i++){const v=i*sy/ny,y=Y(v).toFixed(1);if(i%ny)d1+=`M${L} ${y}H${W-R}`;else{d2+=`M${L} ${y}H${W-R}`;tx+=`<text x="${L-7}" y="${+y+5*fs}" text-anchor="end">${fix(v,decs(sy))}</text>`}}
  const ax=Math.max(L,Math.min(W-R,X(0)));
  G={L,R,T,B,W,H,pw,ph,X,Y,y0,y1,x0:A.x0,x1:A.x1,html:`<defs><clipPath id="${cid}"><rect x="${L-7}" y="${T-7}" width="${pw+14}" height="${ph+14}"/></clipPath></defs><rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="var(--paper)"/><path d="${d1}" stroke="var(--g1)" stroke-width=".7"/><path d="${d2}" stroke="var(--g2)"/><path d="M${ax} ${T-8}V${H-B}M${L} ${ox}H${W-R+8}" stroke="var(--ink)" stroke-width="2"/>${tx}<text x="${L+6}" y="${T-11*fs}" style="font-weight:600">${A.yl}</text><text x="${W-R}" y="${H-5*fs}" text-anchor="end" style="font-weight:600">${A.xl}</text>`}}
 function one(i){const{X,Y}=G,c=i.color||'var(--pen)',ds=i.dash?`stroke-dasharray="${i.dash}"`:'',w=i.width||3.4;
  if(i.f){const a=Math.max(i.from??G.x0,G.x0),b=Math.min(i.to??G.x1,G.x1);if(!(b>=a))return'';const N=i.n||240;let d='',on=0;for(let j=0;j<=N;j++){const x=a+(b-a)*j/N,y=i.f(x);if(!isFinite(y)){on=0;continue}const cy=Math.max(-4000,Math.min(4000,Y(y)));d+=(on?'L':'M')+X(x).toFixed(1)+' '+cy.toFixed(1);on=1}return`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${ds}/>`}
  if(i.pts)return`<path d="${i.pts.map((p,j)=>(j?'L':'M')+X(p[0]).toFixed(1)+' '+Y(p[1]).toFixed(1)).join('')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" ${ds}/>`;
  if(i.dots)return i.dots.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${i.r||4.5}" fill="${c}"/>`).join('');
  if(i.h!=null)return`<path d="M${G.L} ${Y(i.h)}H${G.W-G.R}" stroke="${c}" stroke-width="${i.width||1.8}" ${ds}/>`;
  if(i.v!=null)return`<path d="M${X(i.v)} ${Y(i.top??G.y1)}V${Y(i.bottom??Math.max(0,G.y0))}" stroke="${c}" stroke-width="${i.width||1.8}" ${ds}/>`;
  if(i.text)return`<text x="${X(i.x)+(i.dx||0)}" y="${Y(i.y)+(i.dy||0)}" text-anchor="${i.anchor||'start'}" style="fill:${c};font-weight:600">${i.text}</text>`;return''}
 function paint(){if(!G)return;let h=items.map(one).join('');
  if(ct){if(track){const x=Math.min(G.x0+cur*(G.x1-G.x0),track.to??G.x1),y=track.f(x);h+=`<path d="M${G.X(x)} ${G.T}V${G.H-G.B}M${G.L} ${G.Y(y)}H${G.W-G.R}" stroke="var(--ink)" stroke-width="1"/><circle cx="${G.X(x)}" cy="${G.Y(y)}" r="5" fill="var(--bg)" stroke="var(--ink)" stroke-width="2"/>`;ct.innerHTML=o.read(x,y)}else ct.textContent='…'}
  svg.innerHTML=G.html+`<g clip-path="url(#${cid})">${h}</g>`}
 const ro=new ResizeObserver(()=>{layout();paint()});ro.observe(svg);
 return{el:wrap,svg,
  // axes({x0,x1,y0,y1,xl,yl}) in displayed units; y range is widened to round graduations
  axes(a){A={x0:0,y0:0,...a};if(A.y1-A.y0<1e-12)A.y1=A.y0+1;layout();paint()},
  draw(list,t){items=list;track=t||null;paint()},cursor:v=>{cur=v;if(ci)ci.value=v*1000;paint()},destroy(){ro.disconnect()}}}

// ---- ready-made pages ----
function equations(el,list){node(el,`<div class="eqs">${list.map(e=>`<div><h3>${e.title}</h3><div class="eq">${e.eq}</div>${e.note?`<p class="soft">${e.note}</p>`:''}</div>`).join('')}</div>`)}
// pointer position in the drawing's own pixels, also when the page is enlarged for the class
function at(e,svg){const r=svg.getBoundingClientRect(),z=svg.clientWidth/r.width||1;return[(e.clientX-r.left)*z,(e.clientY-r.top)*z]}
// ---- registry and routing ----
let clean=[];
const add=s=>{sims[s.id]=s};
function leave(){for(const f of clean)try{f()}catch(e){console.error(e)}clean=[]}
function go(id,pg){location.hash=id?`${id}-${pg||sims[id].pages[0].id}`:'home'}
function route(){leave();const[id,pg]=location.hash.slice(1).split('-'),s=sims[id],home=document.getElementById('home'),sim=document.getElementById('sim');
 home.hidden=!!s;sim.hidden=!s;if(!s){document.title='محاكاة';scrollTo(0,0);dispatchEvent(new Event('mh-page'));return}
 const p=s.pages.find(x=>x.id===pg)||s.pages[0];document.title=s.title+' · محاكاة';$(sim,'h1').textContent=s.title;
 const tabs=$(sim,'#tabs');tabs.innerHTML='';s.pages.forEach(x=>{const b=node(tabs,`<button type="button" id="tab-${x.id}" ${x===p?'aria-current="page"':''} aria-pressed="${x===p}">${x.label}</button>`);b.onclick=()=>{go(s.id,x.id)}});
 const old=$(sim,'#page'),el=old.cloneNode(false);old.replaceWith(el);el.className='s-'+s.id;
 const api={calm,go:x=>go(s.id,x),refresh:route,onLeave:f=>clean.push(f),
  // loop(fn): fn(dt seconds) runs each frame until stop(), or until fn returns false, or the page is left
  loop(fn){let on=false,last=0,r=0;const t=ts=>{if(!on)return;const dt=last?Math.min(.05,(ts-last)/1e3):0;last=ts;if(fn(dt)===false){on=false;return}r=requestAnimationFrame(t)};const c={start(){if(on)return;on=true;last=0;r=requestAnimationFrame(t)},stop(){on=false;cancelAnimationFrame(r)},get on(){return on}};clean.push(c.stop);return c}};
 const c=p.render(el,api);if(typeof c==='function')clean.push(c);scrollTo(0,0);dispatchEvent(new Event('mh-page'))}
function boot(order){document.getElementById('tiles').innerHTML=order.filter(([id])=>sims[id]).map(([id,name,icon])=>`<a href="#${id}-${sims[id].pages[0].id}"><div><svg viewBox="0 0 120 120" aria-hidden="true">${icon}</svg></div><span>${name}</span></a>`).join('');
 const b=document.getElementById('big');b.onclick=()=>{const on=document.documentElement.classList.toggle('big');b.setAttribute('aria-pressed',on);route()};
 addEventListener('hashchange',route);route()}
return{at,calm,sims,add,go,boot,node,fix,sig,need,giv,dig,exactField,num,m,sub,frac,pick,slider,seg,toggle,button,readout,stage,svgSym,arrow,plot,nice,equations};
})();
