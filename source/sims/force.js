const {m,sub,frac,fix,sig,svgSym,arrow,tag}=MH;
// one colour per quantity
const C={F:'var(--leaf)',f:'var(--brown)',P:'var(--red)',R:'var(--violet)',v:'var(--pen)',d:'var(--ink)',F2:'var(--amber)'};
// ---------- physics (SI) ----------
const G0=10,VMAX=20; // G0 = default g on Earth (tidy forces); VMAX = end of the speedometer
// s = static limit, k = sliding, both as a fraction of the normal reaction
const SURF={wood:{n:'خشب',s:.4,k:.3},ice:{n:'جليد',s:.2,k:.1},road:{n:'إسفلت',s:.7,k:.5},ideal:{n:'دون احتكاك',s:0,k:0}};
const PLACE={earth:{n:'الأرض',g:9.8},mars:{n:'المريخ',g:3.7},moon:{n:'القمر',g:1.6}};
const r6=x=>+x.toFixed(6),weight=(M,g)=>M*g;
const limits=(M,s,g=G0)=>({max:r6(SURF[s].s*M*g),slide:r6(SURF[s].k*M*g)});
// friction force: equals F at rest up to the limit, constant while sliding. F>=0, v>=0 (motion to the right)
const friction=(F,M,s,v,g=G0)=>{const l=limits(M,s,g);return v>0||F>l.max?l.slide:F};
const accel=(F,M,s,v,g=G0)=>(F-friction(F,M,s,v,g))/M;
// exact motion during dt (forces constant). stop = instant when v reaches 0: static friction then holds the crate.
function step(q,F,M,s,dt,g=G0){const a=accel(F,M,s,q.v,g),e=a<0&&q.v>0?q.v/-a:Infinity,stop=e<=dt,t=stop?e:dt;
 return{v:stop?0:q.v+a*t,x:q.x+q.v*t+a*t*t/2,stop:stop?e:null}}
// two forces on a light disc of radius RD (10 units = 1 cm), screen axes (y down). Slow motion with strong damping: velocity ~ resultant, rotation ~ moment.
const RD=44,rot=(x,y,a)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
function pair(b,th=0){const a=b.al*Math.PI/180,A=rot(-RD,0,th),B=rot(Math.sqrt(RD*RD-b.d*b.d),-b.d,th),f1=[-b.F1,0],f2=[b.F2*Math.cos(a),-b.F2*Math.sin(a)];
 return{A,B,f1,f2,sum:[f1[0]+f2[0],f1[1]+f2[1]],mom:A[0]*f1[1]-A[1]*f1[0]+B[0]*f2[1]-B[1]*f2[0]}}
const conditions=b=>({line:b.al===0&&b.d===0,opposite:b.al===0,equal:b.F1===b.F2});

let gE=G0; // g on Earth, one choice for the whole simulator
const num=x=>MH.giv(x); // as given: 20 ; 12,25 ; 0,04
const chooseG=(el,on)=>MH.seg(el,{label:'قيمة g على الأرض',value:gE,options:[10,9.8].map(v=>({v,label:m('g = '+num(v)+' N/kg')})),on:v=>{gE=v;on()}});

// ---------- lab: the run is a list of intervals H with constant forces, so any instant is computed exactly ----------
const TMAX=100,base=()=>({F:20,m:10,s:'wood',v0:0,t:0,T:0,H:[],X:20,Y:150,keep:null,hide:false,slow:false,graph:false,gq:'v',on:{F:true,f:false,P:false,R:false,d:true,v:true}});
const part=(S,t,q,F,s)=>({t,v:q.v,x:q.x,F,s,f:friction(F,S.m,s,q.v,gE),a:accel(F,S.m,s,q.v,gE)});
const restart=S=>{S.t=S.T=0;S.X=20;S.H=[part(S,0,{v:S.v0,x:0},S.F,S.s)];return S};
let S=restart(base());
const inside=(h,t)=>{const u=t-h.t,v=h.v+h.a*u;return{...h,t,v:Math.abs(v-VMAX)<1e-9?VMAX:Math.max(0,v),x:h.x+h.v*u+h.a*u*u/2}};
const now=t=>inside(S.H.findLast(h=>h.t<=t)||S.H[0],t);
const full=()=>{const q=now(S.T);return q.v>=VMAX&&q.a>0||S.T>=TMAX};
// play dt seconds: first what is already recorded, then new motion
function advance(dt){S.t+=dt;while(S.t>S.T){const h=S.H.at(-1),q=now(S.T),n=step(q,h.F,S.m,h.s,S.t-S.T,gE);
  if(n.stop!=null){S.T+=n.stop;S.H.push(part(S,S.T,{v:0,x:n.x},h.F,h.s))}
  else{const c=h.a>0?h.t+(VMAX-h.v)/h.a:Infinity;S.T=Math.min(S.t,c,TMAX);if(S.T<S.t){S.t=S.T;break}}}
 while(S.T>S.X)S.X+=20}
// a new force or surface from the instant shown on screen; what came after is forgotten
function alter(o){const q=now(S.t);Object.assign(S,o);S.H=S.H.filter(h=>h.t<S.t);S.H.push(part(S,S.t,q,S.F,S.s));S.T=S.t;if(S.t===0)S.H.length=1}

const GRID={ideal:'var(--bg)',ice:'var(--sky)',wood:'var(--peach)',road:'var(--g2)'};
function scene(svg){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const big=W>560&&H>290,q=now(S.t),P=weight(S.m,gE),on=S.on,Q=v=>S.hide?'؟':v;
 const z0=Math.max(1,P/200,q.F/150),z=z0<=1?1:MH.nice(z0),B=big?.7:.42,k=B/z,mm=Math.min(20,S.m),h=big?42+1.6*mm:30+1.1*mm,hw=big?58:34,MP=big?40:28,GY=H-(big?126:82),yc=GY-h/2,gap=150*B+14,dl=big?100:56,cx0=big?208:118;
 const free=Math.max(0,W-cx0-hw-gap-dl-34),run=q.x*MP,off=Math.max(0,run-free),cx=cx0+run-off,xb=cx-hw,xr=cx+hw,x0=cx0-hw-off;
 let g='',s=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`;
 for(let i=Math.floor((off-cx0)/MP)-1;i*MP-off<W;i++){const x=(cx0-hw+i*MP-off),X=x.toFixed(1);if(x<-MP)continue;
  g+=q.s==='wood'?`<path d="M${X} ${GY}v16"/>`:q.s==='ice'?`<path d="M${X} ${GY+12}l9-7M${x+15} ${GY+12}l5-4" stroke="var(--pen)"/>`:q.s==='road'?`<path d="M${X} ${GY+6}h.1M${x+10} ${GY+12}h.1M${x+19} ${GY+5}h.1M${x+30} ${GY+11}h.1" stroke-width="4" stroke-linecap="round"/>`:`<path d="M${X} ${GY+8}h12" stroke="var(--soft)"/>`}
 s+=`<rect y="${GY}" width="${W}" height="16" fill="${GRID[q.s]}"/><g stroke="var(--ink)" stroke-width="1.8" fill="none">${g}</g><path d="M0 ${GY}H${W}" stroke="var(--ink)" stroke-width="3"/>`;
 // rope and dynamometer
 const dx=xr+gap;
 s+=q.F?`<path d="M${xr+4} ${yc}H${dx}M${dx+dl} ${yc}h8" stroke="var(--ink)" stroke-width="2"/><g fill="none" stroke="var(--ink)" stroke-width="2.4"><rect x="${dx}" y="${yc-11}" width="${dl}" height="22" rx="5" fill="var(--bg)"/><path d="${Array.from({length:7},(_,i)=>`M${dx+8+i*(dl-16)/6} ${yc-11}v${i%2?5:8}`).join('')}" stroke-width="1.6"/><path d="M${dx+8+Math.min(1,q.F/150/z)*(dl-16)} ${yc-9}v18" stroke="${C.F}" stroke-width="4"/><circle cx="${dx+dl+15}" cy="${yc}" r="7" stroke-width="3"/></g>`
  :`<path d="M${xr+4} ${yc}q11 1 13 14" fill="none" stroke="var(--ink)" stroke-width="2"/>`;
 s+=`<g fill="var(--peach)" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round"><rect x="${xb}" y="${GY-h}" width="${2*hw}" height="${h}"/><path d="M${xb} ${GY-h+9}H${xr}M${xb} ${GY-9}H${xr}" stroke-width="1.4"/><circle cx="${xr+3}" cy="${yc}" r="4" fill="var(--bg)"/></g>`;
 if(big)s+=`<text x="${cx-9}" y="${yc+6}" text-anchor="end">${num(S.m)} kg</text>`;
 // distance travelled by the back edge of the crate
 if(on.d&&run>16){const y=GY+36;s+=`<path d="M${x0} ${GY+16}V${y+8}M${xb} ${GY+16}V${y+8}" stroke="var(--soft)"/>`+MH.dim(Math.max(-20,x0),y,xb,y,'',C.d)+tag(Math.max(big?56:50,(Math.max(0,x0)+xb)/2),y+23,`d = ${Q(fix(q.x,1))} m`,C.d)}
 // vectors: P from the centre, R_N and f from the contact surface; R_N is moved aside so that both can be seen
 const tip=yc+P*k,rt=GY-P*k,xR=cx+(big?18:14);
 s+=`<circle cx="${cx}" cy="${yc}" r="4" fill="var(--ink)"/>`;
 if(on.R)s+=arrow(xR,GY,xR,rt,{color:C.R,width:5});
 if(on.P)s+=arrow(cx,yc,cx,tip,{color:C.P,width:5});
 if(on.f)s+=arrow(xb,GY-9,xb-q.f*k,GY-9,{color:C.f,width:5})+tag(xb-8,GY-24,`f = ${Q(num(q.f))}${big||num(q.f).length<5?' N':''}`,C.f,'end');
 if(on.F)s+=arrow(xr+7,yc,xr+7+q.F*k,yc,{color:C.F,width:5})+tag(xr+12,yc-17,`F = ${num(q.F)} N`,C.F,'start');
 if(on.R)s+=tag(big||rt<GY-h-26?xR:xr+3,Math.min(rt,GY-h)-9,`${svgSym('R','N')} = ${Q(num(P))} N`,C.R,big||rt<GY-h-26?'middle':'end');
 if(on.P)s+=tag(cx+13,Math.max(tip+3,GY+37),`P = ${Q(num(P))} N`,C.P,'start');
 // scale of the vectors, g
 s+=`<text x="12" y="24" style="font-weight:600">g = ${num(gE)} N/kg</text><path d="M12 42h${50*B}M13 37v10M${12+50*B} 37v10" stroke="var(--ink)" stroke-width="2.2"/><text x="${20+50*B}" y="48">${50*z} N</text>`;
 if(on.v){const r=big?42:32,a=W-r-20,b=r+12,p=Math.PI*(1-q.v/VMAX),ln=(i,l)=>{const w=Math.PI*(1-i/10),c=Math.cos(w),n=Math.sin(w);return`M${a+r*c} ${b-r*n}L${a+(r-l)*c} ${b-(r-l)*n}`};
  s+=`<g fill="none" stroke="var(--ink)" stroke-width="2.4"><path d="M${a-r} ${b}a${r} ${r} 0 0 1 ${2*r} 0z" fill="var(--bg)"/><path d="${Array.from({length:11},(_,i)=>ln(i,i%5?5:9)).join('')}" stroke-width="1.7"/><path d="M${a} ${b}L${a+(r-9)*Math.cos(p)} ${b-(r-9)*Math.sin(p)}" stroke="${C.v}" stroke-width="4" stroke-linecap="round"/><circle cx="${a}" cy="${b}" r="4" fill="var(--ink)"/></g><text x="${a-r}" y="${b+17}" text-anchor="middle">0</text><text x="${a+r}" y="${b+17}" text-anchor="middle">${VMAX}</text>`
   +tag(W-10,b+39,`v = ${S.t===0?fix(q.v,1):Q(fix(q.v,1))} m/s`,C.v,'end');
  if(q.v>=VMAX&&q.a>0)s+=tag(W-10,b+(big?64:59),'بلغ العداد نهايته',C.d,'end')}
 svg.innerHTML=s}

function lab(el,api){const{ctl:c,main:a}=MH.bench(el);let pl=null;
 const svg=MH.node(a,'<svg class="scene" role="img" aria-label="صندوق على سطح أفقي يسحبه حبل بواسطة ربيعة، مع أشعة القوى وعداد السرعة"></svg>');
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(full()&&S.t>=S.T)S.t=0;loop.start()}paint()},reset(){loop.stop();restart(S);paint()},scrub(f){loop.stop();S.t=Math.min(f*S.X,S.T);paint()}});
 const out=MH.strip(a);out.el.classList.add('five');
 const col=(k,s)=>`<span style="color:${C[k]}">${s}</span>`,ff=(o,t)=>`<bdi>${col('F','F')} ${o} ${col('f','f')}</bdi><span dir="rtl">${t}</span>`;
 const eq=MH.laws(a,[[C.P,'P = m·g'],[C.R,`${sub('R','N')} = P`],[C.d,ff('&gt;','السرعة تتزايد')],[C.d,ff('=','السرعة ثابتة أو معدومة')],[C.d,ff('&lt;','السرعة تتناقص')]]);eq.classList.add('laws3');
 const gbox=MH.node(a,'<div></div>'),tools=MH.tools(a);
 const hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;paint()}}),keep=MH.button(tools,{label:'',on(){S.keep=S.keep?null:{v:line('v'),T:S.t,n:`${num(S.m)} kg · ${SURF[S.s].n}`};if(S.keep)S.gq='v';if(S.keep&&!S.graph){S.graph=true;gt.set(true);curve()}gs&&gs.set('v');paint()}});
 MH.toggle(tools,{label:'بطيء',value:S.slow,on:v=>{S.slow=v}});let gs=null;const gt=MH.toggle(tools,{label:'المنحنى',value:S.graph,on:v=>{S.graph=v;curve();paint()}});const gsel=MH.node(tools,'<div></div>');
 const sf=MH.seg(c,{label:'نوع السطح',value:S.s,options:Object.keys(SURF).map(k=>({v:k,label:SURF[k].n})),on:s=>live({s})});sf.el.style.gridAutoColumns='auto';
 const F={};
 F.F=MH.exactField(c,{label:'قوة السحب',sym:'F',unit:'N',min:0,max:150,step:5,dec:1,hi:1000,value:S.F,color:C.F,on:v=>live({F:v})});
 F.m=MH.exactField(c,{label:'كتلة الصندوق',sym:'m',unit:'kg',min:5,max:20,step:1,dec:1,lo:1,hi:100,value:S.m,color:C.d,on:v=>{S.m=v;again()}});
 F.v=MH.exactField(c,{label:'السرعة الابتدائية',sym:sub('v','0'),unit:'m/s',min:0,max:15,step:1,dec:1,hi:VMAX,value:S.v0,color:C.v,on:v=>{S.v0=v;again()}});
 MH.show(c,[['F','قوة السحب '+m('F'),C.F],['f','الاحتكاك '+m('f'),C.f],['P','الثقل '+m('P'),C.P],['R','فعل السطح '+m(sub('R','N')),C.R],['v','عداد السرعة',C.v],['d','المسافة '+m('d'),C.d]],S.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>'),moving=()=>now(S.t).v>0,slide=()=>limits(S.m,S.s,gE).slide;
 MH.button(cs,{label:'سرعة ثابتة',on(){if(moving())live({F:slide()});else{loop.stop();S.F=slide();S.v0=5;restart(S);paint()}}});
 MH.button(cs,{label:'قطع الحبل',on:()=>live({F:0})});
 MH.button(cs,{label:'دون احتكاك',on(){loop.stop();Object.assign(S,{s:'ideal',F:0,v0:5});restart(S);paint()}});
 chooseG(c,()=>again());
 MH.button(c,{label:'القيم الأصلية',on(){S=restart(base());gE=G0;api.refresh()}});
 // F and the surface can be changed during the motion; mass, v0 and g start the motion again
 let wait=false;
 function live(o){alter(o);if(wait&&!full()){loop.start()}paint()}
 function again(){const r=loop.on;loop.stop();restart(S);if(r)loop.start();paint()}
 const loop=api.loop(dt=>{wait=false;advance(dt*(S.slow?.25:1));const e=full()&&S.t>=S.T;if(e){loop.stop();wait=true}paint();return!e});
 function line(k){const o=[];S.H.forEach((h,i)=>{if(h.t>S.t)return;const e=Math.min(S.t,S.H[i+1]?.t??S.T);o.push([h.t,h[k]],[e,k==='v'?inside(h,e).v:h[k]])});return o}
 function curve(){gbox.innerHTML=gsel.innerHTML='';pl&&pl.destroy();pl=gs=null;eq.hidden=S.graph;svg.style.height=S.graph?'234px':'clamp(290px,27vw,326px)';if(!S.graph)return;
  gs=MH.seg(gsel,{label:'المنحنى',value:S.gq,options:[{v:'v',label:m('v(t)')},{v:'F',label:m('F , f')}],on:q=>{S.gq=q;paint()}});pl=MH.plot(gbox,{label:'منحنى السرعة أو القوتين بدلالة الزمن'});pl.svg.style.height='190px'}
 let ax='';
 function paint(){const q=now(S.t),P=weight(S.m,gE),on=S.on,Q=(v,o=true)=>S.hide||!o?'؟':v;S.F=q.F;S.s=q.s;F.F.set(S.F);F.m.set(S.m);F.v.set(S.v0);sf.set(S.s);scene(svg);
  out.set([[C.P,'P',Q(num(P),on.P)+' N'],[C.R,sub('R','N'),Q(num(P),on.R)+' N'],[C.F,'F',num(q.F)+' N'],[C.f,'f',Q(num(q.f),on.f)+' N'],[C.v,'v',Q(fix(q.v,1),on.v)+' m/s']]);
  const c=on.f&&!S.hide?q.F>q.f?2:q.F===q.f?3:4:-1;[...eq.children].forEach((e,i)=>e.classList.toggle('now',i===c));
  if(pl){const v=S.gq==='v';while(S.Y<Math.max(S.F,q.f))S.Y*=2;const X=Math.max(S.X,S.keep?.T||0),k=[X,S.gq,S.Y].join();if(k!==ax){ax=k;pl.axes({x1:X,y1:v?VMAX:S.Y,xl:'t (s)',yl:v?'v (m/s)':`<tspan style="fill:${C.F}">F</tspan> , <tspan style="fill:${C.f}">f</tspan> (N)`})}
   const it=[];if(v){if(S.keep){const e=S.keep.v.at(-1);it.push({pts:S.keep.v,color:'var(--soft)',dash:'3 6',width:2.6},{text:S.keep.n,x:e[0],y:e[1],dx:8,dy:e[1]>15?16:-8,color:'var(--soft)'})}it.push({pts:line('v'),color:C.v},{dots:[[S.t,q.v]],color:C.v,r:5.5})}
   else it.push({pts:line('F'),color:C.F,width:5},{pts:line('f'),color:C.f,dash:'9 5'},{dots:[[S.t,q.F]],color:C.F,r:6},{dots:[[S.t,q.f]],color:C.f,r:5});pl.draw(it)}
  tr.set({on:loop.on,end:full()&&S.t>=S.T,frac:S.t/S.X,text:'t = '+fix(S.t,1)+' s'});hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.keep?'احذف المقارنة':'ثبّت للمقارنة'}
 curve();const ro=new ResizeObserver(()=>scene(svg));ro.observe(svg);paint();return()=>{ro.disconnect();pl&&pl.destroy()}}

// ---------- weight and mass ----------
const wb=()=>({k:'earth',m:.5,pts:{earth:[],mars:[],moon:[]},hide:false,on:{P:true,ratio:false,line:false,slope:false}}),NMAX=9;
let W=wb();const gOf=k=>k==='earth'?gE:PLACE[k].g;
const PLANET={earth:'<circle cx="54" cy="52" r="34" fill="var(--sky)"/><path d="M30 38c10-10 18 2 26-6s14-4 18-2M28 64c14-6 20 8 34 2" stroke="var(--pen)" stroke-width="4"/>',mars:'<circle cx="54" cy="52" r="34" fill="var(--peach)"/><path d="M26 44c16 6 34-6 54 2M28 64c16 4 28-4 46 2" stroke="var(--red)"/>',moon:'<circle cx="54" cy="52" r="34" fill="var(--soft)" fill-opacity=".3"/><circle cx="44" cy="40" r="7"/><circle cx="66" cy="58" r="9"/><circle cx="42" cy="68" r="4"/>'};
function weigh(el,api){const{ctl:c,main:a}=MH.bench(el),box=MH.node(a,'<div class="pair"></div>');
 const st=MH.stage(box,{w:330,h:320,label:'ربيعة علقت بها كتلة، مع شعاع الثقل'});st.style.height='300px';st.classList.add('scene');
 const pl=MH.plot(box,{label:'منحنى الثقل بدلالة الكتلة'});pl.svg.style.height='300px';pl.axes({x1:1,y1:10,xl:'m (kg)',yl:'P (N)'});
 const bar=MH.tools(a),rec=MH.button(bar,{label:'سجّل القياس',main:1,on(){add(W.k,[W.m]);paint()}});
 MH.button(bar,{label:'احذف القياسات',on(){W.pts[W.k]=[];paint()}});const hide=MH.button(bar,{label:'',on(){W.hide=!W.hide;paint()}});
 const tb=MH.node(a,'<div class="tbl" tabindex="0" role="region" aria-label="جدول القياسات"></div>');
 MH.laws(a,[[C.P,'P = m·g'],[C.d,'g = P / m']]);
 const add=(k,l)=>{const p=W.pts[k];for(const x of l){const v=r6(x);if(p.length<NMAX&&!p.includes(v))p.push(v)}p.sort((x,y)=>x-y)};
 MH.seg(c,{label:'المكان',value:W.k,options:Object.keys(PLACE).map(k=>({v:k,label:PLACE[k].n})),on:k=>{W.k=k;paint()}});
 const fm=MH.exactField(c,{label:'الكتلة المعلقة',sym:'m',unit:'kg',min:0,max:1,step:.1,dec:2,value:W.m,color:C.d,on:v=>{W.m=r6(v);paint()}});
 MH.show(c,[['P','الثقل '+m('P'),C.P],['ratio','النسبة '+m('P / m'),C.d],['line','المستقيم',C.P],['slope','ميل المستقيم',C.d]],W.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>'),five=[.2,.4,.6,.8,1];
 MH.button(cs,{label:'5 قياسات',on(){W.pts[W.k]=[];add(W.k,five);paint()}});MH.button(cs,{label:'الأماكن الثلاثة',on(){for(const k in PLACE){W.pts[k]=[];add(k,five)}W.on.line=true;api.refresh()}});
 MH.line(c,'على الأرض');chooseG(c,()=>paint());
 MH.button(c,{label:'القيم الأصلية',on(){W=wb();gE=G0;api.refresh()}});
 function paint(){const k=W.k,g=gOf(k),P=weight(W.m,g),e=P*9,s=W.m?20+22*W.m:0,top=158+e,y=i=>40+i*9,cy=top+s/2,Q=v=>W.hide||!W.on.P?'؟':v;let gr='',zig='M170 24';
  for(let i=0;i<=10;i++)gr+=`<path d="M${i%2?186:180} ${y(i)}H194" stroke="var(--ink)" stroke-width="2"/>`+(i%2?'':`<text x="201" y="${y(i)+5.5}">${i}</text>`);
  for(let i=1;i<=9;i++)zig+=`L${i%2?163:177} ${24+(12+e)*i/10}`;zig+=`L170 ${36+e}`;
  st.innerHTML=`<rect width="330" height="320" rx="10" fill="var(--paper)"/><g fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round">${PLANET[k]}<path d="M118 5H234" stroke-width="5"/><path d="M170 5V14"/><rect x="154" y="14" width="74" height="130" rx="6" fill="var(--bg)"/><path d="${zig}" stroke="var(--soft)" stroke-width="2"/><path d="M170 ${40+e}V${top}"/><path d="M158 ${40+e}H184" stroke="var(--red)" stroke-width="4"/>${W.m?`<rect x="${170-s*.75}" y="${top}" width="${s*1.5}" height="${s}" fill="var(--sky)"/>`:`<path d="M170 ${top}a6 6 0 1 1-6 6"/>`}</g>${gr}<text x="211" y="29" text-anchor="middle" style="font-weight:600">N</text>
  <text x="54" y="108" text-anchor="middle" style="font-weight:600">${PLACE[k].n}</text>
  ${W.m?tag(160-s*.75,cy+6,`m = ${MH.giv(W.m,2)} kg`,C.d,'end'):''}${W.m&&W.on.P?arrow(170,cy,170,cy+P*4,{color:C.P,width:5})+tag(180+s*.75,cy+6,`P = ${Q(MH.giv(P,2))} N`,C.P,'start'):''}
  ${W.on.P?'<path d="M280 30h20M280 25v10M300 25v10" stroke="var(--ink)" stroke-width="2.2" fill="none"/><text x="290" y="54" text-anchor="middle">5 N</text>':''}`;
  const it=[],ln=W.on.line||W.on.slope,ok=W.pts[k].length>1;
  for(const j in PLACE){const p=W.pts[j],G=gOf(j),me=j===k,cl=me?C.P:'var(--soft)',L=ln&&p.length>1;if(!p.length)continue;if(L)it.push({f:x=>G*x,color:cl,width:me?3:2,dash:me?'':'6 5'});it.push({dots:p.map(M=>[M,G*M]),color:cl,r:me?6:4.5});const x=L?1:p.at(-1);it.push({text:PLACE[j].n,x,y:G*x,dx:L?-1:-9,dy:L&&j==='earth'?40:-11,anchor:'end',color:cl})}
  if(ln&&!ok)it.push({text:'سجّل قياسين على الأقل',x:.36,y:9,anchor:'middle',color:C.d});
  if(W.on.slope&&ok)it.push({pts:[[.45,g*.45],[.85,g*.45],[.85,g*.85]],color:C.d,dash:'5 4',width:2},{text:'Δm',x:.53,y:g*.45,dy:15,anchor:'middle',color:C.d},{text:'ΔP',x:.85,y:g*.62,dx:5,dy:6,color:C.P},{text:`g = ΔP/Δm = ${W.hide?'؟':(document.documentElement.classList.contains('big')?'':fix(g*.4,2)+'/0,4 = ')+num(g)} N/kg`,x:.03,y:9.1,color:C.d});
  it.push({dots:W.on.P&&!W.hide?[[W.m,P]]:[],color:C.P,r:3.5});pl.draw(it);
  const all=[W.m,...W.pts[k]],row=(h,cl,f)=>`<tr style="color:${cl}"><th scope="row">${h}</th>${all.map(x=>`<td>${f(x)}</td>`).join('')}</tr>`;
  tb.innerHTML=`<table>${row('m (kg)',C.d,x=>MH.giv(x,2))}${row('P (N)',C.P,x=>Q(MH.giv(weight(x,g),2)))}${row('P/m (N/kg)',C.d,x=>!x?'…':W.on.ratio?Q(num(g)):'؟')}</table>`;
  rec.disabled=W.pts[k].length>=NMAX||W.pts[k].includes(W.m);hide.textContent=W.hide?'أظهر القيم':'أخفِ القيم';fm.set(W.m)}
 paint();return pl.destroy}

// ---------- equilibrium of two forces: the whole slow motion is computed when a value changes ----------
const bb=()=>({F1:3,F2:3,al:0,d:0,i:0,played:false,on:{F1:true,F2:true,lines:true,cond:false}});let B=bb();
function path(b){const p=[[0,0,0]];let x=0,y=0,th=0;for(let i=0;i<1500;i++){const q=pair(b,th),w=q.mom*.012;if(Math.hypot(...q.sum)<1e-9&&Math.abs(w)<.004)return{p,end:'rest'};x+=q.sum[0]*.14;y+=q.sum[1]*.14;th+=w*.01;p.push([x,y,th]);if(Math.hypot(x,y)>=26)return{p,end:'go'}}return{p,end:'rest'}}
function balance(el,api){const{ctl:c,main:a}=MH.bench(el);let M=path(B);
 const svg=MH.node(a,'<svg class="scene" style="height:clamp(290px,28vw,350px)" role="img" aria-label="قرص خفيف تؤثر عليه قوتان بواسطة ربيعتين"></svg>'),n=()=>Math.max(120,M.p.length-1);
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(B.i>=n())B.i=0;loop.start()}paint()},reset(){loop.stop();B.i=0;paint()},scrub(f){loop.stop();B.i=f*n();paint()}}),out=MH.strip(a);out.el.classList.add('state');
 const con=MH.node(a,'<section class="card" aria-label="شروط التوازن"></section>');
 const F={},add=(k,o)=>{F[k]=MH.exactField(c,{...o,value:B[k]/(o.u||1),on:v=>{B[k]=r6(v*(o.u||1));change()}})};
 add('F1',{label:'القوة الأولى',sym:sub('F','1'),unit:'N',min:1,max:5,step:.5,dec:1,color:C.F});add('F2',{label:'القوة الثانية',sym:sub('F','2'),unit:'N',min:1,max:5,step:.5,dec:1,color:C.F2});
 add('al',{label:'ميل الحامل الثاني',sym:'α',unit:'°',min:-45,max:45,step:5,dec:0,color:C.d});add('d',{label:'إزاحة الحامل الثاني',sym:'d',unit:'cm',min:-3,max:3,step:.5,dec:1,color:C.d,u:10});
 MH.show(c,[['F1','القوة '+m(sub('F','1')),C.F],['F2','القوة '+m(sub('F','2')),C.F2],['lines','الحاملان',C.d],['cond','شروط التوازن',C.d]],B.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="row cases"></div>');
 for(const[t,o]of[['شدتان مختلفتان',{F1:2,F2:4,al:0,d:0}],['حاملان متوازيان',{F1:3,F2:3,al:0,d:30}],['حاملان متقاطعان',{F1:3,F2:3,al:45,d:0}]])MH.button(cs,{label:t,on(){Object.assign(B,o);change()}});
 MH.button(c,{label:'القيم الأصلية',on(){B=bb();api.refresh()}});
 const loop=api.loop(dt=>{B.i=Math.min(n(),B.i+dt*100);const e=B.i>=n();if(e)loop.stop();paint();return!e});
 function change(){loop.stop();B.i=0;M=path(B);for(const k in F)F[k].set(k==='d'?B.d/10:B[k]);paint()}
 function draw(){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const big=W>560,K=big?1.25:.75,q=M.p[Math.min(M.p.length-1,Math.floor(B.i))],p=pair(B,q[2]),cx=W/2+q[0]*K,cy=H/2+q[1]*K,al=-B.al;let s=`<rect width="${W}" height="${H}" fill="var(--paper)"/><circle cx="${cx}" cy="${cy}" r="${(RD+4)*K}" fill="var(--peach)" stroke="var(--ink)" stroke-width="2.6"/><path d="M${cx-8} ${cy}h16M${cx} ${cy-8}v16" transform="rotate(${q[2]*57.2958} ${cx} ${cy})" stroke="var(--ink)" stroke-width="2"/>`;
  const xy=v=>[cx+v[0]*K,cy+v[1]*K],[ax,ay]=xy(p.A),[bx,by]=xy(p.B),at=(x,y,g,h)=>`<g transform="translate(${x} ${y}) rotate(${g})">${h}</g>`;
  if(B.on.lines)for(const[x,y,g]of[[ax,ay,0],[bx,by,al]])s+=at(x,y,g,`<path d="M-900 0H900" stroke="var(--soft)" stroke-width="1.8" stroke-dasharray="8 6"/>`);
  const o=(big?104:96)*K,l=(big?62:46)*K,dyn=(x,y,g,f,c,on)=>at(x,y,g,`<g fill="none" stroke="var(--ink)" stroke-width="2.4"><path d="M0 0H${o}" stroke-width="2"/><rect x="${o}" y="-11" width="${l}" height="22" rx="4" fill="var(--bg)"/><path d="${[0,1,2,3,4,5].map(i=>`M${o+l-6-i*(l-12)/5} 11v-6`).join('')}" stroke-width="1.6"/><path d="M${o+l-6-f*(l-12)/5} -11V11" stroke="${c}" stroke-width="4"/><circle cx="${o+l+6}" cy="0" r="6"/></g>`+(on?`<circle r="4" fill="${c}"/>`+arrow(0,0,f*18*K,0,{color:c,width:6}):''));
  s+=dyn(ax,ay,180,B.F1,C.F,B.on.F1)+dyn(bx,by,al,B.F2,C.F2,B.on.F2);
  // labels: F1 on the side away from the other line of action, F2 above its arrow or below when it points down
  const t=al*Math.PI/180,dn=B.al<0||B.al===0&&B.d<0,L=B.al?Math.max(big?88:50,B.F2*18*K*.95):Math.max(big?70:52,B.F2*18*K*.6),w=22+30*Math.abs(Math.sin(t)),sg=dn?1:-1;
  if(B.on.F1)s+=tag(ax-(big?14:8),ay+(B.al<0||!B.al&&B.d>0?28:-17),`${svgSym('F','1')} = ${num(B.F1)} N`,C.F,'end');
  if(B.on.F2)s+=tag(bx+L*Math.cos(t)-sg*w*Math.sin(t),by+L*Math.sin(t)+sg*w*Math.cos(t)+6,`${svgSym('F','2')} = ${num(B.F2)} N`,C.F2);
  if(B.on.lines&&B.al){const r=big?150:70,h=t/2,low=Math.abs(B.al)<30,v=(big?'α = ':'')+fix(Math.abs(B.al),0)+'°';s+=`<path d="M${bx} ${by}H${W}" stroke="var(--soft)" stroke-width="1.4"/><path d="M${bx+r} ${by}A${r} ${r} 0 0 ${t>0?1:0} ${bx+r*Math.cos(t)} ${by+r*Math.sin(t)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`+(low?tag(bx+r,by+(t>0?-10:23),v,C.d):tag(bx+r*Math.cos(h)+8,by+r*Math.sin(h)+6,v,C.d,'start'))}
  if(B.on.lines&&!B.al&&B.d&&Math.abs(ay-by)>2){const x=big?60:cx-9;s+=MH.dim(x,ay,x,by,'',C.d)+tag(big?60:cx-8,big?Math.min(ay,by)-12:cy-RD*K-16,`d = ${num(+(Math.abs(ay-by)/K/10).toFixed(2))} cm`,C.d)}
  s+=`<path d="M12 ${H-16}h${36*K}M13 ${H-21}v10M${12+36*K} ${H-21}v10" stroke="var(--ink)" stroke-width="2.2"/>${tag(20+36*K,H-10,'2 N',C.d,'start')}<text x="${W-12}" y="${H-10}" text-anchor="end">عرض بطيء</text>`;
  svg.innerHTML=s}
 function paint(){draw();const c=conditions(B),end=B.i>=n(),still=c.line&&c.equal;if(end&&M.end==='rest')c.line=true;
  out.set([[C.F,sub('F','1'),num(B.F1)+' N'],[C.F2,sub('F','2'),num(B.F2)+' N'],[C.d,'القرص',!end?'؟':still?'متوازن':M.end==='rest'?'دار ثم توازن':'غير متوازن']]);
  con.hidden=!B.on.cond;const li=(ok,t)=>`<div><span>${t}</span><span style="color:${ok?C.v:C.P}">${ok?'محقق':'غير محقق'}</span></div>`;con.innerHTML=`<div class="cond">${li(c.line,'الحامل نفسه')}${li(c.opposite,'جهتان متعاكستان')}${li(c.equal,m(`${sub('F','1')} = ${sub('F','2')}`))}</div>`;
  tr.set({on:loop.on,end,frac:B.i/n(),text:''})}
 const ro=new ResizeObserver(draw);ro.observe(svg);paint();return()=>ro.disconnect()}

const vec=(s,n='')=>`<span style="position:relative"><span aria-hidden="true" style="position:absolute;top:-.45em;left:-.05em;font-size:.75em;line-height:1">→</span>${s}</span>${n?`<sub>${n}</sub>`:''}`;
function eqs(el){const c=(k,s)=>`<span style="color:${C[k]}">${s}</span>`,F=c('F','F'),f=c('f','f'),t=s=>`<span dir="rtl" style="font-size:1.05rem;color:${C.v}">${s}</span>`;MH.equations(el,[
 {title:'الثقل والكتلة',eq:`${c('P','P')} = m·g`,note:`${m('P')} بالنيوتن ${m('(N)')}، و ${m('m')} بالكيلوغرام ${m('(kg)')}، و ${m('g')} بوحدة ${m('N/kg')}. الكتلة لا تتغير بتغير المكان، أما الثقل فيتغير. على الأرض ${m('g = 9,8 N/kg')}، ونقرّبها إلى ${m('10 N/kg')} لتسهيل الحساب.`},
 {title:'توازن جسم خاضع لقوتين',eq:`${c('F',sub('F','1'))} = ${c('F2',sub('F','2'))}`,note:'للقوتين الحامل نفسه، وجهتاهما متعاكستان، وشدتاهما متساويتان.'},
 {title:'القوة وتغير السرعة',eq:`<div style="display:grid;grid-template-columns:auto 1fr;gap:0 26px;align-items:center"><span>${F} &gt; ${f}</span>${t('السرعة تتزايد')}<span>${F} = ${f}</span>${t('السرعة ثابتة أو معدومة')}<span>${F} &lt; ${f}</span>${t('السرعة تتناقص')}</div>`,note:`على سطح أفقي ${m(`${sub('R','N')} = P`)}. في الرسم أزحنا ${m(sub('R','N'))} قليلا عن ${m('P')} ليظهر الشعاعان معا.`},
 {title:'للثانوي: مبدأ العطالة',eq:`Σ${vec('F')} = ${vec('0')} ⇔ ${vec('v')} = ${vec('Cte')}`,note:`إذا كانت القوى متوازنة، يبقى الجسم الساكن ساكنا، ويواصل الجسم المتحرك حركته في خط مستقيم وبسرعة ثابتة.`}])}

MH.add({id:'force',title:'القوى والاحتكاك',physics:{G0,SURF,PLACE,weight,limits,friction,accel,step,pair,conditions,path},pages:[{id:'lab',label:'التجربة',render:lab},{id:'weight',label:'الثقل والكتلة',render:weigh},{id:'balance',label:'توازن قوتين',render:balance},{id:'eq',label:'المعادلات',render:eqs}]});
