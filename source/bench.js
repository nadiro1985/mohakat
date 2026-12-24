// ---------- laboratory-bench controls: slider + typed number, show/hide boxes, dimension lines ----------
Object.assign(MH,{
 // field: {label,sym,color,unit,min,max,step,dec,value,lo,hi,on}. lo/hi = limits for a typed value.
 field(el,o){const id='f'+Math.random().toString(36).slice(2,8),n=MH.node(el,`<div class="fld" style="--c:${o.color||'var(--ink)'}"><label for="${id}"><span>${o.label}</span> ${MH.m(o.sym)}</label><span class="val"><input type="text" id="${id}" inputmode="decimal" autocomplete="off"><bdi>${o.unit}</bdi></span><input type="range" min="${o.min}" max="${o.max}" step="${o.step}" aria-label="${o.label}"></div>`),[t,r]=n.querySelectorAll('input');let v=o.value,hid=false,seen='';
  const put=()=>{t.value=hid&&t.readOnly?'؟':MH.fix(v,o.dec);seen=t.value;r.value=v},lo=o.lo??o.min,hi=o.hi??o.max;put();
  r.oninput=()=>{v=+r.value;t.value=seen=MH.fix(v,o.dec);o.on(v)};
  const typed=()=>{if(t.value===seen||t.readOnly)return;const x=MH.num(t.value);if(x===null)return put();v=Math.max(lo,Math.min(hi,x));put();o.on(v);put()};
  t.onchange=typed;t.onfocus=()=>t.select();t.onkeydown=e=>{if(e.key==='Enter'){typed();t.select()}};
  return{el:n,get:()=>v,mask(on){hid=on;put()}, // mask: hide a computed value behind ؟
  set(x){v=x;if(document.activeElement!==t||t.readOnly)put();else r.value=v},lock(on){t.readOnly=on;r.disabled=on;n.classList.toggle('calc',on);put()}}},
 // show: list of [key,label,color]; state object holds booleans
 show(el,list,state,on){const n=MH.node(el,'<fieldset class="show"><legend>إظهار</legend></fieldset>');for(const[k,l,c]of list){const b=MH.node(n,`<label style="--c:${c||'var(--ink)'}"><input type="checkbox" ${state[k]?'checked':''}><span>${l}</span></label>`);b.firstElementChild.onchange=e=>{state[k]=e.target.checked;on(k)}}return n},
 card(el,title,cls=''){const n=MH.node(el,`<section class="card ${cls}"><h3>${title}</h3><div></div></section>`);return n.lastElementChild},
 // dimension line with an arrow head at each end; text is drawn with a halo so it stays readable
 dim(x1,y1,x2,y2,text,c,o={}){const L=Math.hypot(x2-x1,y2-y1);let s='';if(L>16){const ux=(x2-x1)/L,uy=(y2-y1)/L,h=(x,y,d)=>`M${x+d*ux*9-uy*4.5} ${y+d*uy*9+ux*4.5}L${x} ${y}L${x+d*ux*9+uy*4.5} ${y+d*uy*9-ux*4.5}`;s=`<path d="M${x1} ${y1}L${x2} ${y2}${h(x1,y1,1)}${h(x2,y2,-1)}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`}
  return s+MH.tag(o.x??(x1+x2)/2,o.y??(y1+y2)/2+6,text,c,o.anchor)},
 // label on a small plate, for text placed on a line
 plate:(x,y,text,c,fill='var(--paper)')=>{const n=text.replace(/<[^>]*>|&#8203;/g,'').length*9.4*parseFloat(getComputedStyle(document.documentElement).fontSize)/16+10;return`<rect x="${x-n/2}" y="${y-17}" width="${n}" height="24" fill="${fill}"/><text x="${x}" y="${y}" text-anchor="middle" class="tag" style="fill:${c};stroke:none">${text}</text>`},
 tag:(x,y,text,c,anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" class="tag" style="fill:${c}">${text}</text>`,
 // ---- shared frame of every bench page (see sims/orbit_lab.js for a finished example) ----
 bench(el){el.innerHTML='<div class="bench"><div class="ctl"></div><div class="main"></div></div>';return{ctl:el.querySelector('.ctl'),main:el.querySelector('.main')}},
 line:(el,t)=>MH.node(el,`<p style="font-weight:600;margin-bottom:-5px">${t}</p>`),
 // transport: تشغيل / من جديد / time slider. o={toggle(),reset(),scrub(fraction)}; set({on,end,frac,text}). Without scrub the slider is left out.
 transport(el,o){const pr=MH.node(el,'<div class="play"></div>'),p=MH.button(pr,{label:'تشغيل',main:1,on:o.toggle});MH.button(pr,{label:'من جديد',on:o.reset});const s=o.scrub&&MH.node(pr,'<input type="range" min="0" max="1000" aria-label="اللحظة t">'),t=MH.node(pr,'<b></b>');if(s)s.oninput=()=>o.scrub(s.value/1000);
  return{el:pr,set(x){p.textContent=x.on?'إيقاف':x.end?'إعادة':'تشغيل';if(s)s.value=1000*x.frac;t.innerHTML=x.text}}},
 // results strip: set([[color,symbol,'12,3 m'],...])
 strip(el){const n=MH.node(el,'<div class="out strip"></div>');return{el:n,set:a=>{n.innerHTML=a.map(([c,s,v])=>`<div style="--c:${c}"><span>${s}</span><span>${v}</span></div>`).join('')}}},
 // equations strip: [[color,html],...], 3 to 5 laws, same colours as the scene
 laws:(el,a)=>MH.node(el,`<section class="card formulas" aria-label="المعادلات">${a.map(([c,h])=>`<div style="color:${c}">${h}</div>`).join('')}</section>`),
 tools:el=>MH.node(el,'<div class="row"></div>'),
 // moving labels: wrap them in MH.mv, then call MH.tidy after drawing. Each one takes the nearest free place, clear of the
 // other texts, of the segments [[x1,y1,x2,y2],...] and of the curve points [[x,y],...], and keeps its place while it is free.
 mv:h=>`<g class="mv">${h}</g>`,
 tidy(svg,segs=[],pts=[],[wx,wy,W,H]=[0,0,svg.clientWidth,svg.clientHeight]){const P=pts.slice(),box=t=>{const b=t.getBBox();return[b.x,b.y+b.height*.18,b.x+b.width,b.y+b.height*.84]};
  for(const[a,b,c,d]of segs){const n=Math.ceil(Math.hypot(c-a,d-b)/7)||1;for(let i=0;i<=n;i++)P.push([a+(c-a)*i/n,b+(d-b)*i/n])}
  const T=[...svg.querySelectorAll('text')].filter(t=>!t.closest('.mv')&&t.textContent.trim()).map(box),old=svg.mvAt||{},now=svg.mvAt={};
  for(const g of svg.querySelectorAll('.mv')){const[x1,y1,x2,y2]=box(g),k=g.textContent.split('=')[0],o=old[k]||[0,0];let best=1e9,D=[0,0];
   for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const dx=i*18,dy=j*14,a=x1+dx,b=y1+dy,c=x2+dx,d=y2+dy;if(a<wx+4||c>W-4||b<wy+3||d>H-3)continue;
    let s=Math.hypot(dx,dy*1.2)*.13+Math.hypot(dx-o[0],dy-o[1])*.08;for(const t of T){const w=Math.min(c,t[2])-Math.max(a,t[0])+4,h=Math.min(d,t[3])-Math.max(b,t[1])+2;if(w>0&&h>0)s+=60+w}if(s>=best)continue;
    for(const p of P)if(p[0]>a-3&&p[0]<c+3&&p[1]>b-2&&p[1]<d+2)s+=6;if(s<best){best=s;D=[dx,dy]}}
   now[k]=D;if(D[0]||D[1])g.setAttribute('transform',`translate(${D})`);T.push([x1+D[0],y1+D[1],x2+D[0],y2+D[1]])}},
 // vector name with its arrow on top, for svg; the arrow clears tall letters (P, Π, f) and follows the font size
 vname:(x,y,s,c,anchor='start')=>MH.tag(x,y,s,c,anchor)+`<path d="M${anchor==='end'?x-12:x} ${(y-(/^[a-eg-z]/.test(s)?14:17.5)*parseFloat(getComputedStyle(document.documentElement).fontSize)/16).toFixed(1)}h11m-4-3l4 3l-4 3" fill="none" stroke="${c}" stroke-width="1.6"/>`
});
