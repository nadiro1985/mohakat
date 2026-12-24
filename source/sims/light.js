const {m,sub,frac,fix,svgSym,tag}=MH;
// ---------- physics (SI, angles in degrees measured from the normal) ----------
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI,sin=d=>Math.sin(rad(d)),cos=d=>Math.cos(rad(d));
// laser fixed at angle a from the first normal, mirror turned by b (away from the laser): angles i, r and direction of the reflected ray, from the first normal
const mirror=(a,b=0)=>({i:a+b,r:a+b,out:a+2*b,turn:2*b});
const limit=(n1,n2)=>n1>n2?deg(Math.asin(n2/n1)):null;
// R = part of the light that is reflected (Fresnel, natural light); it only sets how strong the rays are drawn
function refract(n1,n2,i1){const s=n1*sin(i1)/n2;if(s>1)return{i2:null,R:1};const i2=deg(Math.asin(s)),c1=cos(i1),c2=cos(i2);
 return{i2,R:.5*(((n1*c1-n2*c2)/(n1*c1+n2*c2))**2+((n1*c2-n2*c1)/(n1*c2+n2*c1))**2)}}
const n2For=(n1,i1,i2)=>n1*sin(i1)/sin(i2);
// thin lens, algebraic values: x = OA (< 0 for a real object), f = OF'. OA' is null when the image is at infinity
function lens(x,f,h=1){const v=1/f+1/x;if(Math.abs(v)<1e-9)return{x2:null,g:null,h2:null,C:1/f};const x2=1/v;return{x2,g:x2/x,h2:h*x2/x,C:1/f}}
const fFor=(x,x2)=>1/(1/x2-1/x);
// plane mirror seen from above: centre M, unit vector t along it, width w. Image of the eye, then test "does the line E'P cross the mirror?"
function image(E,M,t){const n=[-t[1],t[0]],k=(E[0]-M[0])*n[0]+(E[1]-M[1])*n[1];return[E[0]-2*k*n[0],E[1]-2*k*n[1]]}
function sees(E,M,t,w,P){const n=[-t[1],t[0]],d=p=>(p[0]-M[0])*n[0]+(p[1]-M[1])*n[1];if(d(E)*d(P)<=0)return false;
 const e=image(E,M,t),k=d(e)/(d(e)-d(P)),x=e[0]+k*(P[0]-e[0])-M[0],y=e[1]+k*(P[1]-e[1])-M[1];return Math.abs(x*t[0]+y*t[1])<=w/2}

// ---------- state ----------
const fresh={lab:()=>({mode:'ref',i:40,a:40,b:0,d:25,h:15,ey:.35,hide:false,on:{norm:true,ang:true,two:true,rays:false,im:true,dims:true}}),
 field:()=>({mode:'room',w:1.2,ex:0,ed:1.3,tilt:19,s:8,cw:.2,hide:false,keep:null,step:-1,on:{im:true,rays:true,zone:true,dims:true}}),
 refr:()=>({n1:1,n2:1.5,i:45,j:28.1,ask:'i',hide:false,keep:null,graph:false,line:false,rec:[],on:{norm:true,ang:true,refl:true,lim:false,ext:false}}),
 lens:()=>({kind:1,ask:'x',d:30,f:10,h:8,x:15,r:0,hide:false,keep:null,step:-1,on:{o:true,p:true,f:true,im:true,dims:true}})};
let L=fresh.lab(),V=fresh.field(),R=fresh.refr(),Z=fresh.lens(),lev='m4';
const C={i:'var(--ink)',r:'var(--pen)',b:'var(--amber)',a:'var(--violet)',ray:'var(--red)',im:'var(--pen)',f:'var(--leaf)',L:'var(--ink)',lim:'var(--violet)',soft:'var(--soft)'};
const MED=[['هواء',1],['ماء',1.33],['زجاج',1.5]],medium=n=>(MED.find(x=>Math.abs(x[1]-n)<.0005)||['وسط شفاف'])[0];
// nb, dg: a given value, as typed; pm: a calculated algebraic value, never 0 when it is small
const trim=(x,d)=>Number.isInteger(+x.toFixed(d))?0:d,nb=x=>MH.giv(x),dg=x=>nb(x)+'°',pm=(x,d=1)=>{d=MH.dig(x,d);return(+x.toFixed(d)>0?'+':'')+fix(x,trim(x,d))};
const SI1=sub('i','1'),SI2=sub('i','2'),IL=sub('i','L'),i1=svgSym('i','1'),i2=svgSym('i','2'),ar=s=>`<span dir="rtl">${s}</span>`;
const ov=s=>`<span class="ov">${s}</span>`,OA=ov('OA'),OA2=ov('OA′'),OF2=ov('OF′'),AB=ov('AB'),AB2=ov('A′B′'),so=s=>`<tspan text-decoration="overline">${s}</tspan>`;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),half=x=>Math.round(x*2)/2;

// ---------- drawing helpers (coordinates = CSS pixels) ----------
const ln=(x1,y1,x2,y2,c='var(--ink)',w=2.5,ds='',o=1)=>`<path d="M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${ds?`stroke-dasharray="${ds}"`:''} opacity="${o}"/>`;
const virt=(x1,y1,x2,y2)=>ln(x1,y1,x2,y2,C.im,2.5,'7 7');
// real light: red line, arrow head at fraction k, moving dots showing the direction
let dots=0;
function ray(x1,y1,x2,y2,o={}){const l=Math.hypot(x2-x1,y2-y1);if(l<2)return'';const ux=(x2-x1)/l,uy=(y2-y1)/l,k=(o.k??.5)*l,x=x1+ux*(k+8),y=y1+uy*(k+8),w=o.w||4.5;
 return`<g opacity="${o.o??1}">${ln(x1,y1,x2,y2,C.ray,w)}<path class="fl" d="M${x1} ${y1}L${x2} ${y2}" stroke="var(--bg)" stroke-width="${w*.55}" stroke-linecap="round" stroke-dasharray="0 24" stroke-dashoffset="${dots}" fill="none"/>${l>50?`<path d="M${x} ${y}l${-ux*16-uy*8} ${-uy*16+ux*8}l${uy*16} ${-ux*16}z" fill="${C.ray}"/>`:''}</g>`}
const pol=(cx,cy,r,a)=>[cx+r*sin(a),cy-r*cos(a)]; // a from the upward vertical, clockwise
const arc=(cx,cy,r,a,b)=>`M${pol(cx,cy,r,a)}A${r} ${r} 0 ${Math.abs(b-a)>180?1:0} ${b>a?1:0} ${pol(cx,cy,r,b)}`;
const wedge=(cx,cy,r,a,b,c)=>Math.abs(b-a)<.3?'':`<path d="${arc(cx,cy,r,a,b)}L${cx} ${cy}z" fill="${c}" opacity=".8"/><path d="${arc(cx,cy,r,a,b)}" fill="none" stroke="var(--ink)" stroke-width="1.6"/>`;
// label of the angle from..to, half width hw: inside the sector if there is room, else just after its second side
function atag(cx,cy,r,from,to,hw,text,c,side){const w=Math.abs(to-from),da=deg(Math.asin(Math.min(.95,(hw+7)/r))),p=pol(cx,cy,r,w>=2*da?(from+to)/2:to+side*da);return tag(p[0],p[1]+6,text,c)}
function disc(cx,cy,R,full){const d=['','',''];let t='';for(let a=full?-179:-90;a<=(full?180:90);a++){const k=a%10?a%5?0:1:2,p=pol(cx,cy,R,a),q=pol(cx,cy,R-[5,9,13][k],a);d[k]+=`M${p.map(z=>z.toFixed(1))}L${q.map(z=>z.toFixed(1))}`;if(k===2){const u=Math.abs(a),z=pol(cx,cy,R+14,a);t+=`<text x="${z[0].toFixed(1)}" y="${(z[1]+5).toFixed(1)}" text-anchor="middle" style="fill:var(--soft)">${u>90?180-u:u}</text>`}}
 return`<path d="${d[0]}" stroke="var(--soft)" stroke-width=".8"/><path d="${d[1]}" stroke="var(--soft)" stroke-width="1.3"/><path d="${d[2]}" stroke="var(--ink)" stroke-width="1.7"/><path d="${full?`M${cx-R} ${cy}a${R} ${R} 0 1 0 ${2*R} 0a${R} ${R} 0 1 0 ${-2*R} 0`:arc(cx,cy,R,-90,90)}" fill="none" stroke="var(--ink)" stroke-width="2"/>${t}`}
// source: body of length sl(R) inside the graduations, light leaves it at the distance st(R) from the centre
const sl=R=>R>160?36:24,st=R=>R*.95-sl(R)-6,laser=(cx,cy,R,a)=>{const w=R>160?22:18;return`<g transform="rotate(${-a} ${cx} ${cy})"><rect x="${cx-w/2}" y="${cy-R*.95}" width="${w}" height="${sl(R)}" rx="4" fill="var(--ink)"/><rect x="${cx-w/4}" y="${cy-st(R)-6}" width="${w/2}" height="7" fill="${C.ray}"/></g>`};
function plane(cx,cy,w,b,op=1){let h='';for(let x=-w+8;x<=w-4;x+=15)h+=`M${cx+x} ${cy+3}l-8 11`;return`<g transform="rotate(${b} ${cx} ${cy})" opacity="${op}"><path d="${h}" stroke="var(--soft)" stroke-width="2"/><path d="M${cx-w} ${cy}H${cx+w}" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/></g>`}
const paper=(W,H)=>`<rect width="${W}" height="${H}" fill="var(--paper)"/>`,norm=(cx,cy,r,b=0,r2=0)=>ln(...pol(cx,cy,-r2,b),...pol(cx,cy,r,b),'var(--ink)',2,'9 5 2 5');

// ---------- shared frame of the four benches ----------
const ring=r=>`<circle r="${r}" fill="none" stroke="var(--pen)" stroke-width="2.4" stroke-dasharray="4 5"/>`,GRIP='<circle r="15" fill="var(--bg)" stroke="var(--pen)" stroke-width="2.4"/><path d="M-9 0H9M-5 -4L-9 0L-5 4M5 -4L9 0L5 4" fill="none" stroke="var(--pen)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
const free=()=>{const a=document.activeElement;if(a&&a.matches('#page input'))a.blur()};
// o={label,h (css height),keys: swept value {get,set,range,step}, state(), save(new state), draw(b), after(), laws, cls}
function kit(el,api,o){const{ctl,main}=MH.bench(el);main.classList.add(o.cls||'x');const S=o.state;
 const box=MH.node(main,'<div></div>'),svg=MH.node(box,`<svg class="scene" style="height:${o.h}" role="img" aria-label="${o.label}"></svg>`),NS='http://www.w3.org/2000/svg',g=svg.appendChild(document.createElementNS(NS,'g'));
 const K={ctl,main,box,svg,F:{},handle(fn,look='',hit='<circle r="26" fill="transparent"/>'){const c=svg.appendChild(document.createElementNS(NS,'g'));c.setAttribute('class','hd');c.innerHTML=hit+look;let on=false;
   c.onpointerdown=e=>{on=true;free();c.setPointerCapture(e.pointerId);e.preventDefault()};c.onpointermove=e=>{if(!on)return;const b=svg.getBoundingClientRect();K.halt(1);const z=svg.clientWidth/b.width||1;fn((e.clientX-b.left)*z,(e.clientY-b.top)*z);K.paint()};c.onpointerup=c.onpointercancel=()=>on=false;c.addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); // Safari does not apply touch-action to parts of a drawing
   return(x,y)=>{c.style.display=x==null?'none':'';if(x!=null)c.setAttribute('transform',`translate(${x} ${y})`)}}};
 // «تشغيل» moves one value slowly to and fro; «من جديد» gives back the value it had before
 let t=0,p=0,from=null;const k=o.keys;
 const loop=api.loop(dt=>{t+=dt;const[a,b]=k.range(),lo=Math.min(a,from),hi=Math.max(b,from),A=(hi-lo)/2;if(t>=9){loop.stop();k.set(from);from=null;K.paint();return false}k.set(Math.round((lo+A+A*Math.sin(p+2*Math.PI*t/9))/k.step)*k.step);K.paint()});
 K.halt=own=>{loop.stop();if(own)from=null};
 const tr=MH.transport(main,{toggle(){free();if(loop.on)loop.stop();else{if(from===null)from=k.get();const[a,b]=k.range(),lo=Math.min(a,from),hi=Math.max(b,from);p=Math.asin(clamp((k.get()-(lo+hi)/2)/((hi-lo)/2),-1,1));t=0;loop.start()}K.paint()},reset(){loop.stop();if(from!==null)k.set(from);from=null;K.paint()}}),back=tr.el.children[1];
 const strip=MH.strip(main);MH.laws(main,o.laws);const tools=K.tools=MH.tools(main),hide=MH.button(tools,{label:'',on(){S().hide=!S().hide;K.paint()}});
 if(o.keep){const b=MH.button(tools,{label:'',on(){S().keep=S().keep?null:o.keep();K.paint()}});K.kb=b}
 if(o.steps){const b=K.sb=MH.button(tools,{label:'',on(){const s=S(),n=o.steps.length;if(s.step<0){for(const[key]of o.steps)s.on[key]=false;s.step=0}else{s.on[o.steps[s.step][0]]=true;if(++s.step>=n)s.step=-1}K.sync();K.paint()}})}
 K.field=(key,f)=>{const g=f.get||(()=>S()[key]);K.F[key]=MH.exactField(f.el||ctl,{...f,value:g(),on:v=>{K.halt(f.own);(f.set||(x=>S()[key]=x))(v);K.paint()}});K.F[key].read=g};
 K.show=list=>{const n=MH.show(ctl,list,S().on,()=>{S().step=-1;K.paint()});K.sync=()=>n.querySelectorAll('input').forEach((x,j)=>x.checked=S().on[list[j][0]])};
 K.cases=list=>{MH.line(ctl,'حالات جاهزة');const n=MH.node(ctl,'<div class="seg"></div>');for(const[t,f]of list)MH.button(n,{label:t,on(){K.halt(1);f();K.paint()}})};
 K.origin=f=>MH.button(ctl,{label:'القيم الأصلية',on(){f();api.refresh()}});
 K.paint=()=>{o.solve&&o.solve(K);const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const s=S(),Q=v=>s.hide?'؟':v;for(const key in K.F){const f=K.F[key],lock=f.el.classList.contains('calc');f.set(f.read());if(lock&&s.hide)f.el.querySelector('input').value='؟'}
  g.innerHTML=o.draw(W,H,Q,K);const a=o.out(Q);strip.set(a[0]);tr.set({on:loop.on,end:false,frac:0,text:a[1]});back.disabled=from===null;hide.textContent=s.hide?'أظهر القيم':'أخفِ القيم';
  if(K.kb)K.kb.textContent=s.keep?'احذف المقارنة':'ثبّت للمقارنة';if(K.sb)K.sb.innerHTML=s.step<0?'أنشئ خطوة خطوة':o.steps[s.step][1];o.after&&o.after(K)};
 const ro=new ResizeObserver(()=>K.paint());ro.observe(svg);api.onLeave(()=>ro.disconnect());
 if(!api.calm)api.loop(dt=>{dots=(dots-46*dt)%24;for(const x of svg.querySelectorAll('.fl'))x.setAttribute('stroke-dashoffset',dots)}).start();
 return K}

// ---------- page 1: plane mirror ----------
function drawMirror(W,H,Q,K){const rot=L.mode==='rot',big=W>560,a=rot?L.a:L.i,b=rot?L.b:0,q=mirror(a,b),R=Math.min(W/2-30,rot?(H-58)/1.26:H-74),cx=W/2,cy=rot?H-24-.26*R:H-42,o=L.on,hw=big?36:rot?8:32,rl=R*(big?.5:rot?.55:.72),rs=R*(big?.3:.34);let s=paper(W,H)+disc(cx,cy,R);
 if(o.ang)s+=wedge(cx,cy,rs,b,-a,'var(--peach)')+wedge(cx,cy,rs,b,q.out,'var(--sky)');
 if(rot){s+=plane(cx,cy,R*.95,0,.3)+(o.norm&&b?ln(cx,cy,...pol(cx,cy,R*.9,0),C.soft,1.8,'3 6'):'')+(b?ln(...pol(cx,cy,R*.7,a),...pol(cx,cy,R*.94,a),C.soft,3,'9 7'):'');
  if(o.two&&b)s+=`<path d="${arc(cx,cy,R*.86,a,q.out)}" fill="none" stroke="${C.a}" stroke-width="3.5"/><path d="${arc(cx,cy,R*.62,90,90+b)}" fill="none" stroke="${C.b}" stroke-width="3.5"/>`}
 s+=plane(cx,cy,rot?R*.95:R-3,b)+(o.norm?norm(cx,cy,R*.93,b):'')+ray(...pol(cx,cy,st(R),-a),cx,cy,{k:.36})+ray(cx,cy,...pol(cx,cy,R*.95,q.out),{k:.66})+laser(cx,cy,R,a);
 if(o.norm){const p=pol(cx,cy,R*.88,b+(big?5:9)+(q.r<(big?14:22)?q.r+(big?2:7):0));s+=tag(p[0],p[1]+6,'N',C.i)}
 const BIGF=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)>16;
 if(o.ang){s+=atag(cx,cy,rl,b,-a,hw,(rot||BIGF())&&!big?'i':`i = ${rot?Q(dg(q.i)):dg(q.i)}`,C.i,-1)+atag(cx,cy,rl,b,q.out,hw,(rot||BIGF())&&!big?'r':`r = ${Q(dg(q.r))}`,C.r,1)}
 if(rot&&o.two&&b){const w=big?42:8,r0=R*.86-22,da=deg(Math.asin((w+7)/(r0-w*.7))),t=2*Math.abs(b)>=2*da?a+b:b<0?a+da:q.out+da<=82+b?q.out+da:a-da,p=pol(cx,cy,2*Math.abs(b)>=2*da?r0-w*sin(t):r0,t);s+=tag(p[0],p[1]+6,big?`α = ${Q(dg(Math.abs(q.turn)))}`:'α',C.a)+tag(cx+R*.62,Math.min(H-9,cy+Math.max(0,R*.62*sin(b))+34),`β = ${dg(b)}`,C.b)}
 K.hs(...pol(cx,cy,R*.95-sl(R)/2,-a));K.hm(...(rot?pol(cx,cy,R*.95,90+b):[]));K.c=[cx,cy];
 return s+tag(cx-8,cy+(rot?Math.max(0,-R*.03*b/15):0)+33,'I',C.i,'end')+tag(10,24,big?'الشعاع الوارد':'الوارد',C.ray,'start')+tag(W-10,24,big?'الشعاع المنعكس':'المنعكس',C.ray,'end')}
function drawImage(W,H,Q,K){const big=W>560,o=L.on,x0=W/2,k=Math.min((W/2-(big?72:44))/40,(H-104)/22),yb=H-54,xo=x0-k*L.d,xi=x0+k*L.d,h=k*L.h,yt=yb-h,E=[big?30:24,34+L.ey*Math.max(20,yb-20*k-64)];let g='';for(let x=x0%(5*k);x<W;x+=5*k)g+=`M${x} 0V${yb}`;for(let y=yb;y>0;y-=5*k)g+=`M0 ${y}H${W}`;
 const cand=(x,c,ds)=>`<g ${ds?'stroke-dasharray="5 4"':''} stroke="${c}" stroke-width="2.5" stroke-linejoin="round"><rect x="${x-9}" y="${yt+24}" width="18" height="${h-24}" fill="${ds?'none':'var(--peach)'}"/><path d="M${x} ${yt}c10 13 7 20 0 20s-10 -7 0 -20z" fill="${ds?'none':C.ray}"/></g>`;
 let s=paper(W,H)+`<path d="${g}" stroke="var(--g1)"/><rect y="${yb}" width="${W}" height="${H-yb}" fill="var(--field)"/>`+ln(0,yb,W,yb,'var(--ink)',2),r='',v='';
 if(o.rays)for(const y of[yt,yb]){const q=y+(E[1]-y)*(xi-x0)/(xi-E[0]);r+=ray(xo,y,x0,q,{w:3.5})+ray(x0,q,E[0]+17,q+(E[1]-q)*(x0-E[0]-17)/(x0-E[0]),{w:3.5});v+=virt(x0,q,xi,y)}
 let ha='';for(let y=20;y<yb-2;y+=14)ha+=`M${x0+3} ${y}l9 -8`;s+=v+`<path d="${ha}" stroke="var(--soft)" stroke-width="2"/>`+ln(x0,12,x0,yb,'var(--ink)',5)+r+cand(xo,'var(--ink)')+(o.im?cand(xi,C.im,1):'');
 if(o.rays)s+=`<path d="M${E[0]+17} ${E[1]}q-17 -18 -36 -1q18 17 36 1z" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.5"/><circle cx="${E[0]+6}" cy="${E[1]}" r="5" fill="var(--ink)"/>`;
 s+=tag(xo-14,yt+4,'B',C.i,'end')+tag(xo-14,yb-6,'A',C.i,'end')+(o.im?tag(xi+14,yt+4,'B′',C.im,'start')+tag(xi+14,yb-6,'A′',C.im,'start'):'');
 if(o.dims){const y=yb+20,wide=k*L.d>(big?96:88),t=(x,a,b,c)=>MH.plate(x,yb+(wide?26:44),wide||big?`${a} = ${b}${big?' cm':''}`:a,c,'var(--field)'),off=wide?0:big?56:20;s+=MH.dim(xo,y,x0-3,y,'',C.i)+t((xo+x0)/2-off*.6,'d',nb(L.d),C.i);if(o.im)s+=MH.dim(x0+3,y,xi,y,'',C.im)+t((xi+x0)/2+off*.6,'d′',Q(nb(L.d)),C.im)}
 K.hs(xo,yt+h/2);K.hm(...(o.rays?E:[]));K.g={x0,k,top:34,span:Math.max(20,yb-20*k-64)};return s+tag(x0+20,26,'المرآة',C.i,'start')}
function lab(el,api){const M=L.mode,key={ref:'i',rot:'b',img:'d'}[M];
 const K=kit(el,api,{label:M==='img'?'شمعة أمام مرآة مستوية وصورتها الافتراضية':'شعاع ليزر ينعكس على مرآة مستوية أمام منقلة مدرجة',h:M==='img'?'clamp(260px,29vw,370px)':'clamp(236px,29vw,370px)',state:()=>L,
  keys:{get:()=>L[key],set:v=>L[key]=v,range:()=>({ref:[10,80],rot:[-15,15],img:[10,40]}[M]),step:.5},draw:(...a)=>(M==='img'?drawImage:drawMirror)(...a),
  laws:{ref:[[C.i,`<span style="color:${C.r}">r</span> = i`]],rot:[[C.a,`α = 2·<span style="color:${C.b}">β</span>`],[C.i,`<span style="color:${C.r}">r</span> = i`]],img:[[C.i,`<span style="color:${C.r}">d′</span> = d`],[C.i,`<span style="color:${C.r}">A′B′</span> = AB`]]}[M],
  out(Q){const q=M==='ref'?mirror(L.i):mirror(L.a,L.b);
   if(M==='img')return[[[C.i,'d',nb(L.d)+' cm'],[C.im,'d′',Q(nb(L.d))+' cm'],[C.i,'AB',nb(L.h)+' cm'],[C.im,'A′B′',Q(nb(L.h))+' cm']],L.hide?'اسحب الشمعة.':'الصورة افتراضية، تقع خلف المرآة على البعد نفسه.'];
   if(M==='ref')return[[[C.i,'i',dg(L.i)],[C.r,'r',Q(dg(q.r))]],L.hide?'اسحب المصدر الضوئي.':L.i===0?'الشعاع الوارد منطبق على الناظم، فيرجع على نفسه.':'زاوية الانعكاس تساوي زاوية الورود.'];
   return[[[C.b,'β',dg(L.b)],[C.a,'α',Q(dg(Math.abs(q.turn)))],[C.i,'i',Q(dg(q.i))],[C.r,'r',Q(dg(q.r))]],L.hide||!L.b?'اسحب طرف المرآة لتدور.':'يدور الشعاع المنعكس بضعف زاوية دوران المرآة.']}});
 const c=K.ctl;MH.seg(c,{label:'التجربة',value:M,options:[{v:'ref',label:'الانعكاس'},{v:'rot',label:'مرآة دوارة'},{v:'img',label:'الصورة'}],on:v=>{L.mode=v;api.refresh()}});
 const angle={unit:'°',dec:1,step:1,color:C.i};
 if(M==='ref')K.field('i',{...angle,own:1,label:'زاوية الورود',sym:'i',min:0,max:85});
 if(M==='rot'){K.field('a',{...angle,label:'زاوية الورود قبل الدوران',sym:sub('i','0'),min:30,max:60});K.field('b',{...angle,own:1,label:'زاوية دوران المرآة',sym:'β',min:-15,max:15,color:C.b})}
 if(M==='img'){K.field('d',{own:1,label:'بعد الجسم عن المرآة',sym:'d',unit:'cm',min:10,max:40,step:1,dec:1,lo:6,color:C.i});K.field('h',{label:'طول الجسم',sym:'AB',unit:'cm',min:10,max:20,step:1,dec:1,lo:6,color:C.i})}
 const src=(x,y)=>{const a=deg(Math.atan2(K.c[0]-x,K.c[1]-y));L[M==='ref'?'i':'a']=clamp(half(a),...(M==='ref'?[0,85]:[30,60]))};
 if(M==='img'){K.hs=K.handle(x=>L.d=clamp(half((K.g.x0-x)/K.g.k),6,40),'','<rect x="-24" y="-60" width="48" height="120" fill="transparent"/>');K.hm=K.handle((x,y)=>L.ey=clamp((y-K.g.top)/K.g.span,0,1),ring(24))}
 else{K.hs=K.handle(src,ring(25));K.hm=K.handle((x,y)=>L.b=clamp(half(deg(Math.atan2(y-K.c[1],x-K.c[0]))),-15,15),ring(14))}
 K.show(M==='img'?[['im','الصورة '+m('A′B′'),C.im],['rays','الأشعة',C.ray],['dims','البعدان '+m('d , d′'),C.i]]:[['norm','الناظم '+m('N'),C.i],['ang','الزاويتان '+m('i , r'),C.r],...(M==='rot'?[['two','الزاويتان '+m('β , α'),C.a]]:[])]);
 K.cases({ref:[['على الناظم',()=>L.i=0],['شعاعان متعامدان',()=>L.i=45]],rot:[['قبل الدوران',()=>L.b=0],['دوران بـ '+m('10°'),()=>L.b=10]],img:[['جسم قريب',()=>L.d=10],['جسم بعيد',()=>L.d=40]]}[M]);
 K.origin(()=>L={...fresh.lab(),mode:M});K.paint()}

// ---------- page 2: field of the mirror, seen from above. Metres: u along the wall (up on the screen), v away from it (to the right) ----------
function scene(){if(V.mode!=='car')return{k:1,M:[0,0],t:[1,0],w:V.w,E:[V.ex,V.ed],far:3,obj:[[1.7,.7],[-1.75,1.7],[-.9,3.4],[.75,1.75],[1.75,3.9]].map((p,j)=>({n:j+1,p,pts:[p]}))};
 const box=(n,x,y)=>{const pts=[];for(let i=-4;i<=4;i++)for(let j=-6;j<=6;j++)pts.push([x+i*6.7/30,y+j*10.3/30]);return{n,p:[x,y],pts}};
 return{k:1,M:[0,0],t:[cos(V.tilt),-sin(V.tilt)],w:V.cw,E:[.8,.8],far:8,obj:[box(1,1.2,266/30),box(2,-2.3,V.s)]}}
function fieldCalc(c){const e=image(c.E,c.M,c.t),P=[-1,1].map(s=>[c.M[0]+s*c.t[0]*c.w/2,c.M[1]+s*c.t[1]*c.w/2]),D=P.map(p=>{const l=Math.hypot(p[0]-e[0],p[1]-e[1]);return[(p[0]-e[0])/l,(p[1]-e[1])/l]}),X=P.map((p,j)=>D[j][1]>1e-6?p[0]+D[j][0]*(c.far-p[1])/D[j][1]:null);
 return{e,P,D,X,width:X[0]===null||X[1]===null?null:Math.abs(X[1]-X[0])/c.k,seen:c.obj.map(o=>o.pts.some(p=>sees(c.E,c.M,c.t,c.w,p)))}}
// distance at which the overtaking car leaves the field of the mirror (default settings)
function vanish(){const v=V;V={...fresh.field(),mode:'car'};let s=9.5;while(s>1&&fieldCalc(scene()).seen[1]){V.s=s-=.05}V=v;return s}
function drawField(W,H,Q,K){const car=V.mode==='car',big=W>560,o=V.on,c=scene(),f=fieldCalc(c),k=car?Math.min((W-10)/13.2,H/7.3):Math.min(W/6.6,H/4.2),x0=car?1.55*k+6:1.75*k+18,y0=H/2-(car?.49*k:0),P=([u,v])=>[x0+k*v,y0-k*u],hd=V.hide;let s=paper(W,H);
 const far=g=>g.P.map((p,j)=>[p[0]+30*g.D[j][0],p[1]+30*g.D[j][1]]),fr=far(f),poly=(a,b,g)=>`M${P(a.P[0])}L${P(b[0])}L${P(b[1])}L${P(a.P[1])}z`;
 if(car)s+=ln(0,P([-4.07,0])[1],W,P([-4.07,0])[1],'var(--ink)',3)+[-.57,2.93].map(u=>ln(0,P([u,0])[1],W,P([u,0])[1],C.soft,2.5,'20 16')).join('');
 else{let h='';for(let y=8;y<H+8;y+=16)h+=`M${x0-3} ${y}l-10 -9`;s+=`<rect width="${x0}" height="${H}" fill="var(--field)"/><path d="${h}" stroke="var(--soft)" stroke-width="2"/>`+ln(x0-1,0,x0-1,H,C.soft,3)}
 if(o.zone)s+=`<path d="${poly(f,fr)}" fill="var(--sky)" opacity=".8"/>`;
 if(V.keep){const v=V;V={...v,...V.keep};const g=fieldCalc(scene()),z=far(g);V=v;s+=[0,1].map(j=>ln(...P(g.P[j]),...P(z[j]),C.soft,2.6,'3 7')).join('')}
 const auto=(p,n,see,own)=>{const[x,y]=P(p),z=k/30,cl=own||see||hd?'var(--ink)':C.soft;return`<g transform="translate(${x} ${y}) rotate(-90) scale(${z})" stroke="${cl}" stroke-width="${2.5/z}" stroke-linejoin="round" ${see||own||hd?'':`stroke-dasharray="${6/z} ${5/z}"`} fill="${!own&&see&&!hd?'var(--peach)':'var(--bg)'}"><rect x="-27" y="-62" width="54" height="124" rx="13"/><path d="M-20 -22q20 -11 40 0l-4 14h-32zM-16 44h32l3 -13h-38z" fill="none"/></g>`+(own?'':`<text x="${x+8*z}" y="${y+6}" text-anchor="middle" style="font-weight:600;font-size:1.2rem;fill:${cl}">${n}</text>`)};
 if(car)s+=auto([1.2,4/3],0,0,1);
 let ob='';c.obj.forEach((b,j)=>{const see=f.seen[j],[x,y]=P(b.p),cl=see||hd?'var(--ink)':C.soft;ob+=car?auto(b.p,b.n,see):`<circle cx="${x}" cy="${y}" r="${big?18:14}" stroke-width="2.6" stroke="${cl}" ${see||hd?'':'stroke-dasharray="5 4"'} fill="${see&&!hd?'var(--peach)':'var(--bg)'}"/><text x="${x}" y="${y+6}" text-anchor="middle" style="font-weight:600;font-size:1.1rem;fill:${cl}">${b.n}</text>`});
 const e=P(f.e),E=P(c.E),head=(p,q,cl,ds)=>`<g transform="translate(${p}) rotate(${deg(Math.atan2(q[1]-p[1],q[0]-p[0]))+90})" fill="var(--bg)" stroke="${cl}" stroke-width="2.5" ${ds?'stroke-dasharray="4 3"':''}><path d="M-4 -9L0 -16L4 -9"/><circle r="10"/></g>`,mid=P(c.M);
 if(o.rays)f.P.forEach((p,j)=>{s+=(o.im?virt(...e,...P(p)):'')+ln(...P(p),...P(fr[j]),C.ray,2.8)+ln(...P(p),...E,C.ray,2.8)});s+=ob;
 if(!car&&o.dims){const w=k*V.ed,fz=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,full=w>84*fz&&k*V.w/2*(1-72*fz/w)>19*fz,yy=E[1],up=V.ex<=0?-8:20;if(w>34){s+=MH.dim(x0+4,yy,E[0]-12,yy,'',C.i)+tag(x0+w/2-(full?w/2-37*fz:3),yy+up,full?`d = ${nb(V.ed*100,0)}`:'d',C.i);if(o.im)s+=MH.dim(e[0]+12,yy,x0-6,yy,'',C.im)+tag(x0-w/2+(full?w/2-37*fz:0),yy+up,full?`d′ = ${Q(nb(V.ed*100,0))}`:'d′',C.im)}
  const a=P([f.X[0],3]),b=P([f.X[1],3]);if(o.zone&&b[1]>6&&a[1]<H-6)s+=MH.dim(a[0],a[1],b[0],b[1],'',C.a)+MH.plate(a[0],(a[1]+b[1])/2+6,`L = ${Q(fix(f.width,MH.dig(f.width,1)))} m`,C.a,'var(--sky)')}
 s+=ln(...P(f.P[0]),...P(f.P[1]),'var(--ink)',car?6:8)+(o.im?head(e,mid,C.im,1):'')+head(E,mid,'var(--ink)');
 s+=car?(o.im?tag(e[0],e[1]+29,'E′',C.im):'')+tag(E[0]+17,E[1]+6,'E',C.i,'start')+tag(W-10,P([-4.07,0])[1]-8,'جهة السير',C.soft,'end')+MH.arrow(W-92,P([-4.07,0])[1]-13,W-134,P([-4.07,0])[1]-13,{color:C.soft,width:3}):(o.im?tag(e[0],e[1]+(V.ex<0?30:-17),'E′',C.im):'')+(big?tag(E[0]+27,E[1]+6,'E',C.i,'start'):tag(E[0],E[1]+39,'E',C.i));
 K.he(...(car?[]:E));K.hc(...(car?P([-2.3,V.s]):[]));K.g={x0,y0,k};return s+(car||!big?'':tag(W-10,H-12,'منظر من الأعلى',C.soft,'end'))}
function field(el,api){const car=V.mode==='car',key=car?'s':'w',names=()=>{const c=scene(),f=fieldCalc(c);return{f,ok:c.obj.filter((o,j)=>f.seen[j]).map(o=>o.n)}};
 const K=kit(el,api,{cls:'fov',label:car?'منظر من الأعلى: سائق ومرآة جانبية وسيارتان خلفه':'منظر من الأعلى: عين أمام مرآة وخمسة أجسام',h:car?'clamp(200px,29vw,370px)':'clamp(260px,29vw,370px)',state:()=>V,
  keys:{get:()=>V[key],set:v=>V[key]=v,range:()=>car?[1,9.5]:[.4,2.4],step:.05},draw:drawField,keep:()=>({w:V.w,ed:V.ed,ex:V.ex,tilt:V.tilt}),steps:[['im','عيّن '+m('E′')],['rays','ارسم الشعاعين الحديين'],['zone','لوّن المجال']],
  laws:car?[[C.im,'d′ = d'],[C.i,'r = i']]:[[C.i,`<span style="color:${C.im}">d′</span> = d`],[C.a,`L = ℓ·(d + D)/d &nbsp;&nbsp; <span style="color:${C.i}">D = 3 m</span>`]],
  out(Q){const{f,ok}=names();if(car)return[[[C.i,'x',MH.giv(V.s,1)+' m'],[C.b,ar('السيارات المرئية'),V.hide?'؟':ok.join(', ')||'—']],V.hide?'اسحب السيارة 2.':f.seen[1]?'السيارة 2 داخل مجال المرآة.':V.s<5?'السيارة 2 في المنطقة الميتة: لا يراها السائق.':'السيارة 2 خارج مجال المرآة.'];
   return[[[C.i,'ℓ',nb(V.w*100,0)+' cm'],[C.i,'d',nb(V.ed*100,0)+' cm'],[C.a,'L',Q(fix(f.width,MH.dig(f.width,1)))+' m'],[C.b,ar('المرئية'),V.hide?'؟':ok.join(', ')||'—']],V.hide?'اسحب العين.':'الأجسام الملوّنة تراها العين في المرآة. اسحب العين.']}});
 const c=K.ctl;MH.seg(c,{label:'المشهد',value:V.mode,options:[{v:'room',label:'مرآة في غرفة'},{v:'car',label:'مرآة السائق'}],on:v=>{V.mode=v;V.keep=null;api.refresh()}});
 const cm=k=>({get:()=>V[k]*100,set:v=>V[k]=v/100});
 if(car){K.field('s',{own:1,label:'بعد السيارة 2 عن المرآة',sym:'x',unit:'m',min:1,max:9.5,step:.1,dec:1,color:C.i});K.field('tilt',{label:'ميل المرآة',sym:'',unit:'°',min:5,max:22,step:.5,dec:1,color:C.i});MH.node(c,'<p class="soft">نعتبر مرآة السيارة مستوية.</p>')}
 else{K.field('w',{...cm('w'),own:1,label:'عرض المرآة',sym:'ℓ',unit:'cm',min:40,max:240,step:10,dec:0,lo:10,color:C.i});K.field('ed',{...cm('ed'),label:'بعد العين عن المرآة',sym:'d',unit:'cm',min:30,max:170,step:5,dec:0,color:C.i})}
 K.he=K.handle((x,y)=>{const r=z=>Math.round(z*20)/20;V.ed=clamp(r((x-K.g.x0)/K.g.k),.3,1.7);V.ex=clamp(r((K.g.y0-y)/K.g.k),-1.7,1.7)},ring(23));
 K.hc=K.handle(x=>V.s=clamp(Math.round((x-K.g.x0)/K.g.k*10)/10,1,9.5),'','<rect x="-50" y="-26" width="100" height="52" fill="transparent"/>');
 K.show([['im','نظيرة العين '+m('E′'),C.im],['rays','الشعاعان الحديان',C.ray],['zone','المجال',C.im],...(car?[]:[['dims','الأبعاد',C.a]])]);
 K.cases(car?[['سيارة مرئية',()=>V.s=8],['المنطقة الميتة',()=>V.s=2]]:[['عين قريبة',()=>{V.ed=.5;V.w=1.2}],['عين بعيدة',()=>{V.ed=1.7;V.w=1.2}],['مرآة صغيرة',()=>{V.w=.5;V.ed=1.3}]]);
 K.origin(()=>V={...fresh.field(),mode:V.mode});K.paint()}

// ---------- page 3: refraction ----------
let note='';
function drawRefr(W,H,Q,K){const{n1,n2,i}=R,q=refract(n1,n2,i),il=limit(n1,n2),o=R.on,wide=W>480,cx=W/2,cy=H/2,Rd=Math.min(W/2-28,H/2-(wide?27:42)),hw=wide?39:12,rs=Rd*.34,rl=Rd*.62,P=(r,a)=>pol(cx,cy,Rd*r,a);
 const glass=(n,up)=>n<=1.0005?'':`<path d="M${cx-Rd} ${cy}A${Rd} ${Rd} 0 0 ${up?1:0} ${cx+Rd} ${cy}z" fill="var(--sky)" opacity="${clamp(.3+(n-1.3)*1.6,.2,1)}"/>`;let s=paper(W,H)+glass(n1,1)+glass(n2,0)+disc(cx,cy,Rd,1);
 if(o.ang)s+=wedge(cx,cy,rs,0,-i,'var(--peach)')+(q.i2===null?wedge(cx,cy,rs,0,i,'var(--peach)'):wedge(cx,cy,rs,180,180-q.i2,'var(--peach)'));
 s+=ln(cx-Rd,cy,cx+Rd,cy,'var(--ink)',3)+(o.norm?norm(cx,cy,Rd*.93,0,Rd*.93):'');
 if(o.ext&&i>0)s+=ln(cx,cy,...P(.93,180-i),C.ray,2.2,'4 8');
 if(R.keep){const z=refract(R.keep.n1,R.keep.n2,R.keep.i);s+=ln(...P(.93,-R.keep.i),cx,cy,C.soft,3,'3 7')+ln(cx,cy,...P(.93,z.i2===null?R.keep.i:180-z.i2),C.soft,3,'3 7');if(wide)s+=ln(W-112,cy+30,W-14,cy+30,C.soft,3,'3 7')+tag(W-12,cy+56,`${svgSym('n','2')} = ${R.ask==='n'?Q(fix(R.keep.n2)):MH.giv(R.keep.n2,2)}`,C.soft,'end')+tag(W-12,cy+82,`${i2} = ${z.i2===null?'—':Q(fix(z.i2,1)+'°')}`,C.soft,'end')}
 // limit angle: its mark stands outside the graduations, clear of the source
 if(il!==null&&o.lim){const a=P(1,-il),b=pol(cx,cy,Rd+36,-il),t=pol(cx,cy,Rd+(wide?42:32),-il);s+=ln(cx,cy,...a,C.lim,2.6,'5 6')+(wide?ln(...pol(cx,cy,Rd+25,-il),...b,C.lim,3.5):'')+tag(wide?t[0]:Math.max(13,t[0]),t[1]+4,svgSym('i','L')+(wide?` = ${Q(fix(il,1))}°`:''),C.lim,wide?'end':'middle')}
 if(o.refl&&i>0&&Math.abs(n1-n2)>5e-4||q.i2===null)s+=ray(cx,cy,...P(.93,i),{k:.68,o:.25+.75*q.R,w:q.i2===null?4.5:3});if(q.i2!==null)s+=ray(cx,cy,...P(.93,180-q.i2),{k:.66});
 s+=ray(...pol(cx,cy,st(Rd),-i),cx,cy,{k:.34})+laser(cx,cy,Rd,i);
 if(o.ang&&i>=3){s+=atag(cx,cy,rl,0,-i,hw,wide?`${i1} = ${dg(i)}`:i1,C.i,-1);if(q.i2===null)s+=atag(cx,cy,rl,0,i,hw,wide?`r = ${Q(dg(i))}`:'r',C.i,1);else{const j=q.i2,h2=R.ask==='n'?dg(j):Q(fix(j,1)+'°'),da=deg(Math.asin(Math.min(.95,(hw+7)/rl))),p=pol(cx,cy,rl,j>=2*da?180-j/2:o.ext&&Math.abs(j+da-i)<da?180+da:180-j-da);s+=tag(p[0],p[1]+6,wide?`${i2} = ${h2}`:i2,C.im)}}
 if(q.i2===null)s+=tag(cx+Rd*.44,cy+Rd*.42,'انعكاس كلي',C.lim);
 const n=(k,v)=>`${svgSym('n',k)} = ${v}`,v2=R.ask==='n'?Q(fix(n2)):MH.giv(n2,2);s+=wide?tag(12,cy-62,medium(n1),C.i,'start')+tag(12,cy-36,n('1',MH.giv(n1,2)),C.i,'start')+tag(12,cy+52,R.ask==='n'&&R.hide?'؟':medium(n2),C.i,'start')+tag(12,cy+78,n('2',v2),C.i,'start'):tag(6,20,medium(n1),C.i,'start')+tag(W-6,20,n('1',MH.giv(n1,2)),C.i,'end')+tag(6,H-9,R.ask==='n'&&R.hide?'؟':medium(n2),C.i,'start')+tag(W-6,H-9,n('2',v2),C.i,'end');
 K.hs(...pol(cx,cy,Rd*.95-sl(Rd)/2,-i));K.hj(...(R.ask==='n'?P(.93,180-(q.i2??0)):[]));K.c=[cx,cy];return s}
function refr(el,api){let pl=null;const F2=(k,v)=>{R[k]=v;R.rec=[]},cur=()=>refract(R.n1,R.n2,R.i).i2;
 const K=kit(el,api,{label:'شعاع ضوئي ينكسر عند السطح الفاصل بين وسطين شفافين، أمام قرص مدرج',h:'clamp(330px,29vw,370px)',state:()=>R,keep:()=>({n1:R.n1,n2:R.n2,i:R.i}),
  // while the ray moves by itself the media stay the same, also when n2 is the computed quantity
  keys:{get:()=>R.i,set:v=>{R.i=v;const j=cur();if(j!==null)R.j=j},range:()=>R.ask==='n'?[5,Math.min(80,(limit(R.n1,R.n2)||90)-2)]:[0,85],step:.5},
  solve(K){note='';if(R.ask==='n'){R.i=Math.max(R.i,2);const n=n2For(R.n1,R.i,R.j);if(n<1-1e-9||n>2.5+1e-9){R.n2=clamp(n,1,2.5);const j=cur();if(j===null){R.i=limit(R.n1,R.n2);R.j=89}else R.j=j;note=`قرينة الوسط الثاني بين ${m('1')} و ${m('2,5')}.`}else R.n2=n}else R.j=cur()??R.j;if(K.seg)K.seg()},
  draw:drawRefr,laws:[[C.i,`${sub('n','1')}·sin ${SI1} = ${sub('n','2')}·sin <span style="color:${C.im}">${SI2}</span>`],[C.lim,`sin ${IL} = ${sub('n','2')} / ${sub('n','1')} &nbsp; (${sub('n','1')} > ${sub('n','2')})`]],
  out(Q){const q=refract(R.n1,R.n2,R.i),il=limit(R.n1,R.n2),none='—',G=v=>R.ask==='n'?v:Q(v),d=R.n2-R.n1;return[[[C.i,'sin '+SI1,fix(sin(R.i),MH.dig(sin(R.i),3))],[C.im,SI2,q.i2===null?Q(none):G(fix(q.i2,1)+'°')],[C.im,'sin '+SI2,q.i2===null?Q(none):G(fix(sin(q.i2),MH.dig(sin(q.i2),3)))],R.ask==='n'?[C.i,sub('n','2'),Q(fix(R.n2))]:[C.lim,IL,il===null?none:Q(fix(il,1)+'°')]],
   note||(R.hide?'اسحب المصدر الضوئي.':Math.abs(d)<5e-4?'الوسطان متماثلان: الشعاع لا ينحرف.':R.i===0?'الورود عمودي على السطح الفاصل: الشعاع لا ينحرف.':q.i2===null?`انعكاس كلي: ${m(`${SI1} > ${IL}`)}، ولا يوجد شعاع منكسر.`:d>0?'الوسط 2 أشد كسرا للضوء: الشعاع المنكسر يقترب من الناظم.':'الوسط 2 أقل كسرا للضوء: الشعاع المنكسر يبتعد عن الناظم.')]},
  after(){if(!pl)return;const a=R.n2/R.n1,xm=Math.min(1,1/a),j=cur(),it=[];if(R.line)it.push({f:x=>a*x,to:xm,color:C.im,width:2.6},{text:'الميل '+(R.hide?'؟':fix(a)),x:xm*.6,y:a*xm*.6,dx:14,dy:24,color:C.im});it.push({dots:R.rec.map(([x,y])=>[x,y]),color:C.ray,r:6});if(j!==null)it.push({dots:[[sin(j),sin(R.i)]],color:'var(--ink)',r:4.5});pl.draw(it)}});
 const c=K.ctl,segs=[];for(const[k,t]of[['n1','الوسط 1'],['n2','الوسط 2']]){const n=MH.node(c,`<div class="med"><span>${t}</span></div>`),s=MH.seg(n,{label:t,value:R[k],options:MED.map(x=>({v:x[1],label:x[0]})),on:v=>{K.halt();if(k==='n2'&&R.ask==='n'){R.n2=v;setAsk('i');ask.set('i')}F2(k,v);K.paint()}});segs.push([k,s])}
 K.seg=()=>segs.forEach(([k,s])=>s.set(R.ask==='n'&&k==='n2'?null:(MED.find(x=>Math.abs(x[1]-R[k])<5e-4)||[])[1]));
 MH.line(c,'المقدار الذي يُحسب');const ask=MH.seg(c,{label:'المقدار المحسوب',value:R.ask,options:[{v:'i',label:'الزاوية '+m(SI2)},{v:'n',label:'القرينة '+m(sub('n','2'))}],on:v=>{K.halt();setAsk(v);K.paint()}});
 K.field('i',{own:1,label:'زاوية الورود',sym:SI1,unit:'°',min:0,max:89,step:1,dec:1,color:C.i});
 const nn=MH.node(c,'<div></div>');K.field('n2',{el:nn,label:'قرينة الوسط الثاني',sym:sub('n','2'),unit:'',min:1,max:2.5,step:.01,dec:2,color:C.i,set:v=>F2('n2',v)});
 const jj=MH.node(c,'<div></div>');K.field('j',{el:jj,label:'زاوية الانكسار',sym:SI2,unit:'°',min:1,max:89,step:1,dec:1,color:C.im,set:v=>{R.j=v;R.rec=[]}});
 function setAsk(v){if(v==='n'){R.i=Math.max(R.i,2);if(cur()===null)R.i=Math.floor(limit(R.n1,R.n2))-2;R.j=+cur().toFixed(1)}else if(R.ask==='n')R.n2=+R.n2.toFixed(2);R.ask=v;K.F.n2.lock(v==='n');jj.hidden=v!=='n'}
 K.hs=K.handle((x,y)=>R.i=clamp(half(deg(Math.atan2(K.c[0]-x,K.c[1]-y))),0,89),ring(25));K.hj=K.handle((x,y)=>{R.j=clamp(half(deg(Math.atan2(x-K.c[0],y-K.c[1]))),1,89);R.rec=[]},ring(14));
 K.show([['refl','الشعاع المنعكس',C.ray],['ang','الزوايا',C.im],['norm','الناظم',C.i],['ext','امتداد الوارد',C.ray],['lim','الزاوية الحدية '+m(IL),C.lim]]);
 const go=(a,b,i,o={})=>()=>{setAsk('i');ask.set('i');Object.assign(R,{n1:a,n2:b,i,rec:[]});Object.assign(R.on,o);K.sync()};K.cases([['هواء ← زجاج',go(1,1.5,45)],['زجاج ← هواء',go(1.5,1,30)],['انعكاس كلي',go(1.5,1,50,{lim:true})]]);
 K.origin(()=>R=fresh.refr());
 MH.button(K.tools,{label:'اعكس الوسطين',on(){K.halt();const n=R.n2;setAsk('i');ask.set('i');R.n2=R.n1;R.n1=+n.toFixed(2);R.rec=[];K.paint()}});MH.toggle(K.tools,{label:'المنحنى',value:R.graph,on:v=>{R.graph=v;curve();K.paint()}});
 const gb=MH.node(K.box,'<div class="col"></div>');
 function curve(){pl&&pl.destroy();pl=null;gb.innerHTML='';gb.hidden=!R.graph;K.box.className=R.graph?'pair':'';if(!R.graph)return;pl=MH.plot(gb,{label:'جيب زاوية الورود بدلالة جيب زاوية الانكسار'});pl.axes({x1:1,y1:1,xl:'sin '+i2,yl:'sin '+i1});
  const n=MH.node(gb,'<div class="seg"></div>'),add=a=>{const l=a.map(i=>[refract(R.n1,R.n2,i).i2,i]).filter(x=>x[0]!==null).map(x=>[sin(x[0]),sin(x[1])]);R.rec=[...R.rec.filter(p=>!l.some(z=>Math.abs(z[1]-p[1])<1e-6)),...l].slice(-12);K.paint()};
  MH.button(n,{label:'سجّل النقطة',on:()=>add([R.i])});MH.button(n,{label:'نقاط جاهزة',on:()=>add([15,30,45,60,75].map(x=>R.n1>R.n2?x*Math.floor(limit(R.n1,R.n2))/75:x))});MH.toggle(n,{label:'المستقيم',value:R.line,on:v=>{R.line=v;K.paint()}});MH.button(n,{label:'احذف النقاط',on(){R.rec=[];K.paint()}})}
 setAsk(R.ask);curve();K.paint();return()=>pl&&pl.destroy()}

// ---------- page 4: thin lens (same scale along both directions; half width of the drawing Z.r in cm, it only grows) ----------
const SPAN=[42,65,72,100,160,250],zf=()=>Z.kind*Z.f,shown=(q,r,k,cy)=>q.x2!==null&&Math.abs(q.x2)<r-1&&Math.abs(q.h2)*k<cy-8;
function drawLens(W,H,Q,K){const big=W>560,o=Z.on,{d,h}=Z,f=zf(),q=lens(-d,f,h),cx=W/2,cy=Math.round((H-24)/2)-(big?8:16);if(!Z.r)Z.r=big?65:42;Z.r=Math.max(Z.r,SPAN.find(r=>cx*(1-d/r)>=24)||250);
 const r=Z.r,k=cx/r,X=x=>cx+k*x,Y=y=>cy-k*y,st=MH.nice(48/k);let g1='',g2='',nu='';
 for(let j=-Math.floor(2*r/st);j<=2*r/st;j++){const x=j*st/2;if(j%2)g1+=`M${X(x)} 0V${H-24}`;else{g2+=`M${X(x)} 0V${H-24}`;if(Math.abs(x)<r-(x>0?30:15)/k)nu+=`<text x="${X(x)}" y="${H-7}" text-anchor="middle" style="fill:var(--soft)">${fix(x,0)}</text>`}if(Math.abs(Y(x)-cy)<cy||x<0&&Y(x)<H-24){if(j%2)g1+=`M0 ${Y(x)}H${W}`;else g2+=`M0 ${Y(x)}H${W}`}}
 let s=paper(W,H)+`<clipPath id="lc"><rect width="${W}" height="${H-24}"/></clipPath><path d="${g1}" stroke="var(--g1)"/><path d="${g2}" stroke="var(--g1)" stroke-width="1.8"/>`;
 const a=cy-10,b=Z.kind,w=clamp(260/Z.f,9,34)*(big?1:.7);s+=b>0?`<path d="M${cx} ${cy-a}Q${cx+w} ${cy} ${cx} ${cy+a}Q${cx-w} ${cy} ${cx} ${cy-a}z" fill="var(--sky)"/>`:`<path d="M${cx-w/2-3} ${cy-a}H${cx+w/2+3}Q${cx-w/3+3} ${cy} ${cx+w/2+3} ${cy+a}H${cx-w/2-3}Q${cx+w/3-3} ${cy} ${cx-w/2-3} ${cy-a}z" fill="var(--sky)"/>`;
 s+=ln(cx,cy-a,cx,cy+a,'var(--ink)',2.6)+[-1,1].map(v=>`<path d="M${cx-8} ${cy+v*(a-b*9)}L${cx} ${cy+v*a}L${cx+8} ${cy+v*(a-b*9)}" fill="none" stroke="var(--ink)" stroke-width="2.6"/>`).join('')+ln(0,cy,W,cy,'var(--ink)',1.8);
 const obj=(x,y,c,ds)=>`<g ${ds?`stroke-dasharray="${ds}"`:''}>${MH.arrow(X(x),cy,X(x),Y(y),{color:c,width:4.5})}</g>`;
 s+='<g clip-path="url(#lc)">';
 if(Z.keep){const z=Z.keep,p=lens(-z.d,z.kind*z.f,z.h);s+=obj(-z.d,z.h,C.soft,'3 6');if(shown(p,r,k,cy))s+=obj(p.x2,p.h2,C.soft,'3 6');s+=ln(12,18,44,18,C.soft,3,'3 6')+tag(52,24,'γ = '+(p.x2===null?'∞':Q(pm(p.g,2))),C.soft,'start')}
 // construction rays: [slope before the lens, height on the lens]; slope after = slope before − height/f
 const rays=[['p',0,h],['o',-h/d,0],Math.abs(d-f)<1e-9?null:['f',-h/(d-f),-h*f/(d-f)]];let vs='',rs='';const sg=K.segs=[[0,cy,W,cy],[cx,cy-a,cx,cy+a],[X(-d),cy,X(-d),Y(h)]],mv=MH.mv;
 for(const z of rays){if(!z||!o[z[0]])continue;const[n,p,y0]=z,p2=p-y0/f;if(Math.abs(y0)*k>cy-4)continue; // beyond the drawn lens; then the image is out of the drawing too
  if(q.x2!==null&&q.x2<0){if(n!=='o')vs+=virt(X(0),Y(y0),X(q.x2),Y(q.h2));else if(-q.x2>d)vs+=virt(X(-d),Y(h),X(q.x2),Y(q.h2))}
  if(n==='f')vs+=f<0?virt(X(0),Y(y0),X(-f),Y(0)):d<f?virt(X(-d),Y(h),X(-f),Y(0)):'';rs+=ray(X(-d),Y(h),X(0),Y(y0),{w:3})+ray(X(0),Y(y0),X(r),Y(y0+p2*r),{w:3,k:n==='p'?.12:.72});sg.push([X(-d),Y(h),X(0),Y(y0)],[X(0),Y(y0),X(r),Y(y0+p2*r)])}
 const im=o.im&&q.x2!==null,see=im&&shown(q,r,k,cy);s+=vs+rs+obj(-d,h,'var(--ink)');if(im)s+=obj(q.x2,q.h2,C.im,q.x2<0?'7 5':'');s+='</g>';
 // names of the points, each kept clear of its neighbours
 const near=(x,l,w=22)=>l.some(v=>Math.abs(v-x)*k<w),low=cy+20,mk=[0,f,-f],dot=x=>`<circle cx="${X(x)}" cy="${cy}" r="5" fill="${C.f}"/>`;s+=dot(f)+dot(-f)+(f>0?tag(cx+8,cy-8,'O',C.i,'start'):tag(cx-9,low,'O',C.i,'end'));
 // O, F, F′ never leave their points; only A′ and B′ look for a free place, clear of the handle under the object
 const hy=cy+(big?72:84);for(const v of[-12,-4,4,12])sg.push([X(-d)-15,hy+v,X(-d)+15,hy+v]);
 const inF=Math.abs(f)<r-2;if(inF)s+=f>0?tag(X(-f),low,'F',C.f)+tag(X(f)+7,cy-9,'F′',C.f,'start'):tag(X(-f),low,'F',C.f)+(-f*k<40?tag(Math.min(X(f)+4,cx-24*parseFloat(getComputedStyle(document.documentElement).fontSize)/16),low,'F′',C.f,'end'):tag(X(f),low,'F′',C.f)); // F′ beside O, not on it
 const al=near(-d,mk,f<0?32:22)?low+20:low;s+=tag(X(-d),al,'A',C.i)+tag(X(-d)-9,Y(h)+2,'B',C.i,'end');
 if(see){const up=q.h2>0;sg.push([X(q.x2),cy,X(q.x2),Y(q.h2)]);s+=up?mv(tag(X(q.x2),near(q.x2,mk)||f<0&&q.x2*k>-34||near(q.x2,[-d])?(near(q.x2,[-d])?al+20:low+20):low,'A′',C.im))+mv(q.x2<-d?tag(X(q.x2)-9,Y(q.h2)+2,'B′',C.im,'end'):(d+q.x2)*k>=34?tag(X(q.x2)-7,Math.min(Y(q.h2)+14,cy-7),'B′',C.im,'end'):tag(X(q.x2)+9,Y(q.h2)-8,'B′',C.im,'start')):mv(tag(Math.min(W-26,q.x2>f&&(q.x2-f)*k<34?X(f)+34:X(q.x2)+4),cy-9,'A′',C.im,'start'))+mv(tag(X(q.x2)-8,Math.min(Y(q.h2)+20,H-30),'B′',C.im,'end'))}
 // the farther point has the upper line, so its guide never crosses the text of the other one
 if(o.dims){const lo=H-42,up=H-70,far=see&&q.x2<-d,ya=far?lo:up,yb=far?up:lo,u=big?' cm':'',ext=(x,y,l)=>ln(X(x),cy+(l>low?l-cy+8:28),X(x),y,C.soft,1.3,'3 4');
  const D=(x,y,t,c,o={})=>{const n=t.replace(/<[^>]*>/g,'').length*4.7+8,a=cx+(o.near||0)*k,out=Math.abs(X(x)-a)<2*n+(o.near||!big?6:30),e=o.left||x<0;return MH.dim(X(x),y,cx,y,'',c)+(out?x<0&&X(x)-9-2*n<2?tag(cx+9,y+6,t,c,'start'):tag((o.left?cx:X(x))+(e?-9:9),y+6,t,c,e?'end':'start'):MH.plate((X(x)+a)/2,y+6,t,c))},v=see&&q.x2<0;
  s+=ext(-d,ya,al)+D(-d,ya,`${so('OA')} = −${nb(d)}${u}`,C.i,{near:v&&!far?q.x2:0});if(see)s+=ext(q.x2,yb,q.x2<0?low+20:low)+D(q.x2,yb,`${so('OA′')} = ${Q(pm(q.x2))}${u}`,C.im,{near:far?-d:0,left:q.x2>0})
  if(inF)s+=ln(X(f),28,X(f),cy-(f>0?26:6),C.soft,1.3,'3 4')+D(f,32,`${so('OF′')} = ${Z.ask==='f'?Q(pm(f)):(f>0?'+':'−')+nb(Math.abs(f))}${u}`,C.f)}
 K.ho(X(-d),cy+(big?72:84));K.hb(X(-d),Y(h));K.hf(...(Z.ask==='x'&&inF?[X(f),cy]:[]));K.hi(...(Z.ask==='f'&&see?[X(q.x2),cy+k*-q.h2/2]:[]));K.g={cx,cy,k,W};
 return s+nu+`<text x="${W-6}" y="${H-7}" text-anchor="end" style="fill:var(--soft)">cm</text>`}
function describe(q,far){if(q.x2===null)return'الجسم في المحرق: الأشعة تخرج متوازية، والخيال في اللانهاية.';const v=Math.abs(q.g);return`الخيال ${q.x2>0?'حقيقي، مقلوب':'وهمي، غير مقلوب'}، ${Math.abs(v-1)<1e-6?'طوله يساوي طول الجسم':v>1?'أكبر من الجسم':'أصغر من الجسم'}.`+(far?' يقع خارج حدود الرسم.':'')}
function lensPage(el,api){const cur=()=>lens(-Z.d,zf(),Z.h);let nt='';
 const K=kit(el,api,{cls:'laws3',label:'جسم أمام عدسة رقيقة والأشعة الخاصة وخياله',h:'clamp(330px,27.4vw,350px)',state:()=>Z,keep:()=>({kind:Z.kind,d:Z.d,f:Z.f,h:Z.h}),steps:[['o','ارسم الشعاع المار من '+m('O')],['p','ارسم الشعاع الموازي'],['f','ارسم الشعاع المار من '+m('F')],['im','ارسم الخيال']],
  // while the object moves by itself the lens stays the same, also when f is the computed quantity
  keys:{get:()=>Z.d,set:v=>{Z.d=v;const x=cur().x2;if(x!==null)Z.x=x},range:()=>Z.ask==='f'&&Z.kind>0?[Math.ceil(Z.f*1.3),Math.max(60,Z.f*2)]:[5,60],step:.5},
  solve(){nt='';if(Z.ask==='f'){if(Z.kind<0&&-Z.x>.9*Z.d){Z.x=-.9*Z.d;nt='خيال العدسة المفرقة يقع دائما بين الجسم والعدسة.'}Z.f=Math.abs(fFor(-Z.d,Z.x))}else Z.x=cur().x2??Z.x},
  draw:drawLens,after:K=>MH.tidy(K.svg,K.segs),laws:[[C.i,`${frac('1',`<span style="color:${C.im}">${OA2}</span>`)} − ${frac('1',OA)} = ${frac('1',`<span style="color:${C.f}">${OF2}</span>`)}`],[C.a,`γ = ${frac(AB2,AB)} = ${frac(OA2,OA)}`],[C.f,`C = ${frac('1',OF2)}`]],
  out(Q){const q=cur(),inf='∞',fr=K.g&&!shown(q,Z.r,K.g.k,K.g.cy);return[[[C.im,OA2,Q(q.x2===null?inf:pm(q.x2)+' cm')],[C.im,AB2,Q(q.x2===null?inf:pm(q.h2)+' cm')],[C.a,'γ',Q(q.x2===null?inf:pm(q.g,2))],[C.f,'C',Q(pm(q.C*100))+' δ']],nt||(Z.hide||!Z.on.im?'اسحب الجسم على المحور.':describe(q,fr))]}});
 const c=K.ctl;MH.seg(c,{label:'نوع العدسة',value:Z.kind,options:[{v:1,label:'عدسة مجمعة'},{v:-1,label:'عدسة مفرقة'}],on:v=>{Z.kind=v;Z.ask='x';api.refresh()}});
 MH.line(c,'المقدار الذي يُحسب');const ask=MH.seg(c,{label:'المقدار المحسوب',value:Z.ask,options:[{v:'x',label:'موضع الخيال'},{v:'f',label:'البعد المحرقي'}],on:v=>{K.halt();setAsk(v);K.paint()}});
 const cm={unit:'cm',dec:1};
 K.field('d',{...cm,own:1,label:'بعد الجسم عن العدسة',sym:'',min:5,max:60,step:.5,lo:1,hi:200,color:C.i});
 K.field('h',{...cm,label:'طول الجسم',sym:'AB',min:2,max:10,step:1,lo:1,hi:20,color:C.i});
 K.field('f',{...cm,label:'البعد المحرقي',sym:'f',min:5,max:20,step:1,lo:2,hi:200,color:C.f});
 const xx=MH.node(c,'<div></div>');K.field('x',{...cm,el:xx,label:'موضع الخيال',sym:OA2,...(Z.kind>0?{min:5,max:120,lo:1,hi:240}:{min:-55,max:-2,lo:-180,hi:-.5}),step:.5,color:C.im});
 function setAsk(v){if(v==='f'&&Z.kind>0&&Z.d<Z.f*1.05)Z.d=2*Z.f;if(v==='f')Z.x=cur().x2;else if(Z.ask==='f')Z.f=+Z.f.toFixed(1);Z.ask=v;K.F.f.lock(v==='f');xx.hidden=v!=='f'}
 K.ho=K.handle(x=>Z.d=clamp(half((K.g.cx-x)/K.g.k),5,60),GRIP,'<path d="M-20 -110H20V22H-20z" fill="transparent"/>');K.hb=K.handle((x,y)=>Z.h=clamp(half((K.g.cy-y)/K.g.k),2,10),'','<circle r="16" fill="transparent"/>');
 K.hf=K.handle(x=>Z.f=clamp(half(Math.abs(x-K.g.cx)/K.g.k),5,20),'','<circle r="18" fill="transparent"/>');K.hi=K.handle(x=>{const v=half((x-K.g.cx)/K.g.k);Z.x=Z.kind>0?clamp(v,5,120):clamp(v,-55,-2)},'','<path d="M-20 -60H20V60H-20z" fill="transparent"/>');
 K.show([['o','الشعاع المار من '+m('O'),C.ray],['p','الشعاع الموازي',C.ray],['f','الشعاع المار من '+m('F'),C.ray],['im','الخيال '+m('A′B′'),C.im],['dims','الأبعاد',C.i]]);
 const go=(d,f=10)=>()=>{setAsk('x');ask.set('x');Object.assign(Z,{d,f,h:Z.kind>0&&d<f?6:8})};K.cases(Z.kind>0?[['أبعد من '+m('2f'),go(30)],['في '+m('2f'),go(20)],['عدسة مكبّرة',go(6)]]:[['جسم بعيد',go(40)],['جسم قريب',go(10)]]);
 K.origin(()=>Z={...fresh.lens(),kind:Z.kind});
 MH.button(K.tools,{label:'ملاءمة السلّم',on(){const q=cur(),{cx,cy,W}=K.g,l=SPAN.filter(r=>r>=(W>560?65:42)&&cx*(1-Z.d/r)>=24);Z.r=l.find(r=>shown(q,r,cx/r,cy))||l[0]||250;K.paint()}});
 setAsk(Z.ask);K.paint()}

// ---------- equations: one version per level ----------
const LEV=[['m4','الرابعة','متوسط'],['s1','الأولى','ثانوي'],['s2','الثانية','ثانوي']];
function eqs(el,api){const h=MH.node(el,'<div style="max-width:26rem;margin-bottom:16px"></div>');MH.seg(h,{label:'المستوى',value:lev,options:LEV.map(([v,n,t])=>({v,label:`${n} ${t}`})),on:v=>{lev=v;api.refresh()}});
 const s=(n,i)=>`${sub('n',n)}·sin ${i}`,K=(c,x)=>`<span style="color:${c}">${x}</span>`;MH.equations(el,{m4:[
 {title:'قانونا الانعكاس',eq:`${K(C.r,'r')} = i`,note:'الشعاع الوارد والشعاع المنعكس والناظم في مستو واحد. وزاوية الانعكاس تساوي زاوية الورود. تقاس الزاويتان انطلاقا من الناظم.'},
 {title:'المرآة الدوارة',eq:`${K(C.a,'α')} = 2·${K(C.b,'β')}`,note:`إذا دارت المرآة بزاوية ${m('β')} والشعاع الوارد ثابت، دار الشعاع المنعكس بزاوية ${m('α')}.`},
 {title:'الصورة في المرآة المستوية',eq:`${K(C.im,'d′')} = d <br> ${K(C.im,'A′B′')} = AB`,note:'الصورة افتراضية، وهي نظيرة الجسم بالنسبة إلى المرآة.'},
 {title:'عرض مجال المرآة',eq:`${K(C.a,'L')} = ℓ·${frac('d + D','d')}`,note:`${m('ℓ')} عرض المرآة، و ${m('d')} بعد العين عنها، و ${m('L')} عرض المجال على البعد ${m('D')} من المرآة. المجال محدود بالمستقيمين المارين من ${m('E′')} ومن طرفي المرآة.`}],
 s1:[{title:'قانون الانكسار',eq:`${s(1,SI1)} = ${s(2,K(C.im,SI2))}`,note:`${m(SI1)} زاوية الورود و ${m(SI2)} زاوية الانكسار. الأشعة والناظم في مستو واحد.`},
 {title:'قرينة الانكسار',eq:`n = ${frac('c','v')}`,note:`${m('c = 3×10<sup>8</sup> m/s')} سرعة الضوء في الفراغ، و ${m('v')} سرعته في الوسط. القرينة ليست لها وحدة.`},
 {title:'الزاوية الحدية',eq:`sin ${K(C.lim,IL)} = ${frac(sub('n','2'),sub('n','1'))}`,note:`توجد فقط عندما ${m(`${sub('n','1')} > ${sub('n','2')}`)}. إذا كانت ${m(`${SI1} > ${IL}`)} حدث الانعكاس الكلي.`},
 {title:'منحنى القياسات',eq:`sin ${SI1} = ${frac(sub('n','2'),sub('n','1'))}·sin ${SI2}`,note:'خط مستقيم يمر من المبدأ. إذا كان الوسط الأول هواء، فميله هو قرينة الوسط الثاني.'}],
 s2:[{title:'علاقة التبديل',eq:`${frac('1',K(C.im,OA2))} − ${frac('1',OA)} = ${frac('1',K(C.f,OF2))}`,note:`المقادير جبرية: موجبة في جهة انتشار الضوء، وسالبة في الجهة المعاكسة. البعد المحرقي ${m('f')} هو طول ${m('OF′')}.`},
 {title:'التكبير',eq:`${K(C.a,'γ')} = ${frac(AB2,AB)} = ${frac(OA2,OA)}`,note:`${m('γ < 0')}: الخيال مقلوب. ${m('γ > 0')}: الخيال غير مقلوب.`},
 {title:'تقريب العدسة',eq:`${K(C.f,'C')} = ${frac('1',OF2)}`,note:`${m(OF2)} بالمتر، و ${m('C')} بالكسيرة ${m('δ')}. ${m('C > 0')} للعدسة المجمعة، و ${m('C < 0')} للمفرقة.`},
 {title:'الأشعة الخاصة',eq:'∥ → F′ <br> O → O <br> F → ∥',note:`شعاع مواز للمحور يخرج مارا من ${m('F′')}. شعاع مار من ${m('O')} لا ينحرف. شعاع مار من ${m('F')} يخرج موازيا للمحور.`}]}[lev])}

MH.add({id:'light',title:'المرايا والعدسات',physics:{mirror,refract,n2For,vanish,limit,lens,fFor,image,sees,scene,fieldCalc,setField:o=>Object.assign(V,o)},pages:[{id:'lab',label:'المرآة',render:lab},{id:'field',label:'مجال المرآة',render:field},{id:'refr',label:'الانكسار',render:refr},{id:'lens',label:'العدسات',render:lensPage},{id:'eq',label:'المعادلات',render:eqs}]});
