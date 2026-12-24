const {m,sub,frac,fix,sig}=MH;
// ---------- physics (SI) ----------
const YR=31557600,DAY=86400,MODE={a:{dA:-4,dZ:-2},bm:{dA:0,dZ:1},bp:{dA:0,dZ:-1}};
const lambda=T=>Math.LN2/T,tau=T=>T/Math.LN2,law=(N0,T,t)=>N0*Math.exp(-lambda(T)*t),activity=(T,N)=>lambda(T)*N;
const age=(T,A0,A)=>tau(T)*Math.log(A0/A),pDecay=(T,dt)=>1-Math.exp(-lambda(T)*dt);
const daughter=(A,Z,k)=>({A:A+MODE[k].dA,Z:Z+MODE[k].dZ});
// Monte Carlo: each living nucleus decays during dt with probability 1 − e^(−λ·dt); returns N after 0..n steps
function sample(N0,T,dt,n,rnd=Math.random){const p=pDecay(T,dt),h=[N0];let N=N0;for(let j=0;j<n;j++){let d=0;for(let i=0;i<N;i++)if(rnd()<p)d++;h.push(N-=d)}return h}
// A sample keeps the instant of decay of every nucleus. advance() draws, for each nucleus still alive at s.rec, how long it
// goes on living: P(life > x) = e^(−λ·x) whatever its past. So the result does not depend on the length of the steps.
const newSample=(N0,T)=>({N0,T,rec:0,die:new Float64Array(N0).fill(Infinity),d:[]});
function advance(s,t,rnd=Math.random){if(t<=s.rec)return s;const q=tau(s.T),b=[];for(let i=0;i<s.N0;i++)if(s.die[i]===Infinity){const x=s.rec-q*Math.log(1-rnd());if(x<=t)b.push(s.die[i]=x)}b.sort((x,y)=>x-y);for(const x of b)s.d.push(x);s.rec=t;return s}
const left=(s,t)=>{let a=0,b=s.d.length;while(a<b){const c=(a+b)>>1;s.d[c]<=t?a=c+1:b=c}return s.N0-a};

const SY={3:'Li',4:'Be',5:'B',6:'C',7:'N',8:'O',9:'F',10:'Ne',11:'Na',12:'Mg',24:'Cr',25:'Mn',26:'Fe',27:'Co',28:'Ni',50:'Sn',51:'Sb',52:'Te',53:'I',54:'Xe',81:'Tl',82:'Pb',83:'Bi',84:'Po',85:'At',86:'Rn',87:'Fr',88:'Ra',89:'Ac',90:'Th',91:'Pa',92:'U',93:'Np'};
// stable (or practically stable) mass numbers for the elements that the (N,Z) chart shows
const ST={3:[6,7],4:[9],5:[10,11],6:[12,13],7:[14,15],8:[16,17,18],9:[19],10:[20,21,22],11:[23],12:[24,25,26],24:[50,52,53,54],25:[55],26:[54,56,57,58],27:[59],28:[58,60,61,62,64],50:[112,114,115,116,117,118,119,120,122,124],51:[121,123],52:[120,122,123,124,125,126,128,130],53:[127],54:[124,126,128,129,130,131,132,134,136],81:[203,205],82:[204,206,207,208],83:[209]};
const isStable=(A,Z)=>(ST[Z]||[]).includes(A);
// T in unit u (us seconds); win = length of the experiment, rate = units per second on screen
const UN={s:1,min:60,h:3600,jours:DAY,ans:YR};
const J={u:'jours',us:DAY},Y={u:'ans',us:YR};
const NU={I131:{A:131,Z:53,k:'bm',T:8.02,...J,win:40,rate:2.5},C14:{A:14,Z:6,k:'bm',T:5730,...Y,win:28650,rate:2000},Co60:{A:60,Z:27,k:'bm',T:5.27,...Y,win:30,rate:2},Po210:{A:210,Z:84,k:'a',T:138.4,...J,win:700,rate:50}};

// ---------- notation, one colour per quantity ----------
const C={N:'var(--pen)',D:'var(--brown)',A:'var(--red)',q:'var(--violet)',t:'var(--ink)',old:'var(--soft)',Z:'var(--amber)',n:'var(--soft)'};
const sci=(x,d=2)=>{const[a,e]=x.toExponential(d).split('e');return fix(a,d)+'×10<sup>'+String(+e).replace('-','−')+'</sup>'},val=x=>x===0?'0':x>=.01&&x<1e4?sig(x,3):sci(x);
const plain=x=>{if(x>=1e-3&&x<1e5)return sig(x,4);const[a,e]=x.toExponential(2).split('e');return`${String(+a).replace('.',',')}×10^${String(+e).replace('-','−')}`}; // inside an input
const nz=v=>String(v).replace('-','−'),par=v=>v<0?`(${nz(v)})`:v;
const nu=(A,Z,X,c)=>`<span class="nu"${c?` style="color:${c}"`:''}><i><span>${nz(A)}</span><span>${nz(Z)}</span></i>${X}</span>`,nuc=(A,Z,c)=>nu(A,Z,SY[Z],c);
const PT={a:{s:'α',n:c=>nu(4,2,'He',c),A:4,Z:2},bm:{s:'β<sup>−</sup>',n:c=>nu(0,-1,'e',c),A:0,Z:-1},bp:{s:'β<sup>+</sup>',n:c=>nu(0,1,'e',c),A:0,Z:1}};
const sN=(A,Z)=>`<tspan font-size=".72em" dy="-7">${A}</tspan><tspan dy="7">${SY[Z]}</tspan>`,sv=MH.svgSym;
const T12=sub('t','1/2'),N0h=sub('N','0'),A0h=sub('A','0'),ex=s=>`e<sup>${s}</sup>`;
const sup=s=>s.replace(/<sup>(.*?)<\/sup>/g,'<tspan dy="-6" font-size=".75em">$1</tspan><tspan dy="6">&#8203;</tspan>'); // the same number for svg
const input=(F,v)=>{F.el.querySelector('input').value=v},vals=(b,h)=>{b.textContent=h?'أظهر القيم':'أخفِ القيم'};
const pair=a=>{const p=MH.node(a,'<div class="pair"></div>');return[MH.node(p,'<div class="sc"><svg class="scene" role="img"></svg><div class="eqn"></div></div>'),MH.node(p,'<div class="gr"></div>')]};

// ---------- lab ----------
const base=()=>({k:'I131',N0:400,x:{T:8,u:'jours',ask:'l'},t:0,runs:[],rx:0,ry:0,hide:false,on:{exp:true,law:false,half:false,tan:false,dau:true}});
let S=base();
const cur=()=>{if(S.k!=='X')return NU[S.k];const T=S.x.T;return{k:'',T,u:S.x.u,us:UN[S.x.u],win:5*T,rate:MH.nice(T/4)}};
const tm=(n,v)=>`${fix(v,Math.max(0,1-Math.floor(Math.log10(n.T)+1e-9)))} ${n.u}`;
const renew=()=>{S.s=newSample(S.N0,cur().T)};renew();
// a finished sample, reduced to 160 points for the graph
const frozen=(s,win)=>{advance(s,win);const pts=[];for(let i=0;i<=160;i++)pts.push([win*i/160,left(s,win*i/160)]);return{pts,N0:s.N0,T:s.T}};

function lab(el,api){const{ctl:c,main:a}=MH.bench(el),[sc,gr]=pair(a),svg=sc.firstElementChild,eq=sc.lastElementChild;svg.setAttribute('aria-label','عينة من الأنوية: الأزرق أنوية مشعة باقية، والبني أنوية بنت');
 const pl=MH.plot(gr,{label:'منحنى عدد الأنوية المشعة الباقية بدلالة الزمن'});let K=1; // power of ten of the time axis
 const loop=api.loop(dt=>{const n=cur();S.t=Math.min(n.win,S.t+dt*n.rate);paint();if(S.t>=n.win){loop.stop();paint();return false}});
 const at=f=>{loop.stop();S.t=cur().win*Math.max(0,Math.min(1,f));paint()};
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(S.t>=cur().win)S.t=0;loop.start()}paint()},reset(){loop.stop();S.t=0;renew();paint()},scrub:at});
 // the same instant can be dragged on the graph itself
 const pt=e=>{const r=pl.svg.querySelector('clipPath rect');if(r)at((e.clientX-pl.svg.getBoundingClientRect().left-r.x.baseVal.value-7)/(r.width.baseVal.value-14)*S.rx/cur().win)};
 pl.svg.style.cursor='ew-resize';pl.svg.onpointerdown=e=>{pl.svg.setPointerCapture(e.pointerId);pt(e)};pl.svg.onpointermove=e=>{if(e.buttons)pt(e)};
 const out=MH.strip(a);MH.laws(a,[[C.N,`N = ${N0h}·${ex('−λ·t')}`],[C.A,'A = λ·N'],[C.q,`λ = ln2 / ${T12}`],[C.q,'τ = 1 / λ']]);
 const tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;sync();paint()}}),keep=MH.button(tools,{label:'',on(){S.runs=S.runs.length?[]:[frozen(S.s,cur().win)];paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){S.rx=S.ry=0;paint()}});
 // controls
 MH.line(c,'النواة المشعة');
 MH.seg(c,{label:'النواة المشعة',value:S.k,options:[...Object.entries(NU).map(([k,n])=>({v:k,label:m(nuc(n.A,n.Z))})),{v:'X',label:'نواة أخرى'}],on:k=>{S.k=k;other();change(1)}}).el.className='g3';
 const own=MH.node(c,'<div class="col"></div>');
 MH.seg(own,{label:'وحدة الزمن',value:S.x.u,options:Object.keys(UN).map(u=>({v:u,label:m(u)})),on:u=>{S.x.u=u;change(1)}});
 MH.line(own,'المقدار الذي يُحسب');MH.seg(own,{label:'المقدار المحسوب',value:S.x.ask,options:[{v:'l',label:m('λ')},{v:'T',label:m(T12)}],on:v=>{S.x.ask=v;sync();paint()}});
 const FT=MH.field(own,{label:'زمن نصف العمر',sym:T12,unit:'',min:1,max:60,step:1,dec:3,lo:1e-3,hi:1e7,value:S.x.T,color:C.t,on:v=>{S.x.T=v;change()}});
 const FL=MH.field(own,{label:'ثابت النشاط الإشعاعي',sym:'λ',unit:'',min:.01,max:.7,step:.01,dec:9,lo:Math.LN2/1e7,hi:Math.LN2*1e3,value:lambda(S.x.T),color:C.q,on:v=>{S.x.T=Math.LN2/v;change()}});
 const FN=MH.field(c,{label:'عدد الأنوية الابتدائي',sym:N0h,unit:'',min:50,max:1000,step:50,dec:0,lo:1,hi:1000,value:S.N0,color:C.N,on:v=>{S.N0=Math.round(v);FN.set(S.N0);change()}});
 MH.show(c,[['exp','المنحنى التجريبي',C.N],['law','المنحنى النظري',C.t],['half','أنصاف العمر',C.t],['tan','المماس و '+m('τ'),C.q],['dau','النواة البنت',C.D]],S.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>'),same=()=>S.runs.filter(r=>r.N0===S.N0&&r.T===cur().T);
 MH.button(cs,{label:'عينة ثانية',on(){loop.stop();S.runs=[...same().slice(-9),frozen(S.s,cur().win)];S.t=0;renew();loop.start();paint()}});
 MH.button(cs,{label:m('10')+' عينات',on(){const n=cur();S.runs=Array.from({length:10},()=>frozen(newSample(S.N0,n.T),n.win));paint()}});
 MH.button(cs,{label:m('20')+' نواة فقط',on(){loop.stop();S.N0=20;S.runs=[];S.rx=S.ry=S.t=0;S.on.law=true;renew();api.refresh()}});
 MH.button(c,{label:'القيم الأصلية',on(){S=base();renew();api.refresh()}});
 function other(){own.hidden=S.k!=='X'}
 function sync(){const{u,ask,T}=S.x,H=S.hide?'؟':0;FT.el.querySelector('.val bdi').textContent=u;FL.el.querySelector('.val bdi').innerHTML=`${{jours:'jour',ans:'an'}[u]||u}<sup>−1</sup>`;
  FT.lock(ask==='T');FL.lock(ask==='l');FT.set(T);FL.set(lambda(T));input(FT,ask==='T'&&H||plain(T));input(FL,ask==='l'&&H||plain(lambda(T)))}
 // a new value means a new sample; it is shown at once at the same stage of the experiment
 function change(unit){const w=S.s.T*5,f=S.t?S.t/(S.w||w):0;if(unit){S.runs=[];S.rx=S.ry=0;paint.key='';loop.stop()}renew();S.t=unit?0:f*cur().win;if(!S.runs.length){if(cur().win<S.rx/12)S.rx=0;if(S.N0<S.ry/12)S.ry=0}sync();paint()}
 function grid(n,N){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const z=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,top=52*z,G=Math.min(H-top-30*z,W-106*z),x0=Math.max(8,(W-G-106*z)/2),g=Math.ceil(Math.sqrt(S.N0)),w=G/g,D=S.s.die,xy=i=>[x0+w*(i%g+.5),top+w*(Math.floor(i/g)+.5)],dw=Math.min(w*.78,46);let l='',e='';const fl=[];
  for(let i=0;i<S.N0;i++){const[x,y]=xy(i),s=`M${x.toFixed(1)} ${y.toFixed(1)}h.01`;if(D[i]>S.t)l+=s;else{e+=s;const q=(S.t-D[i])/(n.rate*.6);if(q<1)fl.push([q,i])}}
  fl.sort((p,q)=>p[0]-q[0]);const r=n.k==='a'?6:4;
  const F=fl.slice(0,60).map(([q,i])=>{const[x,y]=xy(i),b=i*2.39996+D[i]*1e3/n.T,k=8+q*44;return`<circle cx="${x}" cy="${y}" r="${dw*.55}" fill="none" stroke="var(--red)" stroke-width="2.4" opacity="${1-q}"/><circle cx="${Math.max(r,Math.min(x0+G+4,x+Math.cos(b)*k))}" cy="${Math.max(top-6,Math.min(top+G+4,y+Math.sin(b)*k))}" r="${r}" fill="var(--red)" opacity="${Math.min(1,2-2*q)}"/>`}).join('');
  const X=x0+G+20*z,Q=v=>S.hide?'؟':v,big=(y,v,k)=>`<text x="${X-6}" y="${top+y*z}" style="fill:${k};font-size:1.95rem;font-weight:600">${Q(v)}</text>`,lb=(y,t,k)=>`<text x="${X+13}" y="${top+y*z}" style="fill:${k};font-size:1.1rem;font-weight:600">${t}</text>`;
  svg.innerHTML=`<rect width="${W}" height="${H}" fill="var(--paper)"/><g fill="none" stroke-linecap="round">${S.on.dau?`<path d="${e}" stroke="${C.D}" stroke-width="${dw}"/><path d="${e}" stroke="var(--peach)" stroke-width="${dw*.68}"/>`:`<path d="${e}" stroke="var(--g1)" stroke-width="${dw*.5}"/>`}<path d="${l}" stroke="${C.N}" stroke-width="${dw}"/></g>${F}
  <circle cx="${X}" cy="${top+10*z}" r="7" fill="${C.N}"/>${lb(16,'N',C.N)}${big(48,N,C.N)}${S.on.dau?`<circle cx="${X}" cy="${top+82*z}" r="6" fill="var(--peach)" stroke="${C.D}" stroke-width="2"/>${lb(88,sv('N','0')+' − N',C.D)}${big(120,S.N0-N,C.D)}`:''}
  <circle cx="${X}" cy="${top+155*z}" r="${r}" fill="var(--red)"/>${lb(161,n.k==='a'?'α':n.k?'β<tspan dy="-6" font-size=".8em">−</tspan>':'P',C.A)}
  <text x="${W/2}" y="${H-9*z}" text-anchor="middle" direction="rtl" style="fill:var(--soft)">كل \u20661 s\u2069 على الشاشة تمثل \u2066${sup(sig(n.rate,3))} ${n.u}\u2069</text>`}
 function paint(){const n=cur(),t=S.t;S.w=n.win;advance(S.s,t);const N=left(S.s,t),Q=v=>S.hide?'؟':v,f=x=>law(S.N0,n.T,x),it=[],q=tau(n.T),l=lambda(n.T*n.us);
  eq.innerHTML=n.k?`${nuc(n.A,n.Z,C.N)} → ${S.on.dau?(d=>nuc(d.A,d.Z,C.D))(daughter(n.A,n.Z,n.k)):'…'} + ${PT[n.k].n(C.A)}`:`<span style="color:${C.N}">X</span> → <span style="color:${C.D}">${S.on.dau?'Y':'…'}</span> + <span style="color:${C.A}">P</span>`;grid(n,N);
  const rx=Math.max(S.rx,n.win,...S.runs.map(r=>r.pts[160][0])),ry=Math.max(S.ry,S.N0,...S.runs.map(r=>r.N0)),key=rx+' '+ry+n.u;
  S.rx=rx;S.ry=ry;if(key!==paint.key){paint.key=key;K=rx>=1e5?10**Math.floor(Math.log10(rx)):1;pl.axes({x1:rx/K,y1:ry,sy:Math.max(1,MH.nice(ry/5)),xl:K>1?`t (${sup(`10<sup>${Math.log10(K)}</sup>`)} ${n.u})`:`t (${n.u})`,yl:'N'})}
  for(const r of S.runs)it.push({pts:r.pts,color:C.old,width:S.runs.length>3?1.3:2.2,dash:S.runs.length>3?'':'3 5'});
  if(t>0)it.push({v:t,top:S.on.exp?N:f(t),color:C.old,width:1.2});
  if(S.on.half)for(let k=1;k<=3;k++){const y=S.N0/2**k;it.push({pts:[[0,y],[k*n.T,y],[k*n.T,0]],dash:'5 4',color:C.t,width:1.7})}
  if(S.on.tan)it.push({pts:[[0,S.N0],[q,0]],color:C.q,width:2.4},{pts:[[0,S.N0/Math.E],[q,S.N0/Math.E],[q,0]],dash:'3 4',color:C.q,width:1.7});
  if(S.on.law)it.push({f,to:n.win,color:C.t,dash:'9 6',width:2.6});
  if(S.on.exp){const p=[[0,S.N0]];let v=S.N0;for(const x of S.s.d){if(x>t)break;p.push([x,v],[x,--v])}p.push([t,v]);it.push({pts:p,width:3},{dots:[[t,N]],r:6.5})}
  const room=n.T>S.rx*.1&&S.N0>S.ry*.4; // labels only where they do not pile up
  if(S.on.half)for(let k=1;k<=3;k++){const y=S.N0/2**k;it.push({dots:[[k*n.T,y]],color:C.t});if(room||k<2)it.push({x:k*n.T,y,dx:7,dy:-8,text:sv((k>1?k:'')+'t','1/2'),color:C.t});if(room)it.push({x:0,y,dx:5,dy:-8,text:sv('N','0')+'/'+2**k,color:C.t})}
  if(S.on.tan)it.push({dots:[[q,0],[q,S.N0/Math.E]],color:C.q,r:5},{x:q,y:0,dx:8,dy:-9,text:'τ',color:C.q},...(S.on.half||!room?[]:[{x:0,y:S.N0/Math.E,dx:5,dy:-8,text:'0,37·'+sv('N','0'),color:C.q}]));
  // legend with the two numbers to compare, in the corner that the curve never reaches
  let y=0;const leg=(text,color)=>it.push({x:S.rx,y:S.ry,anchor:'end',dx:-6,dy:18+21*y++,text,color}),r0=S.runs[0];
  if(S.on.exp)leg(`N = ${Q(N)}`,C.N);if(S.on.law)leg(`${sv('N','th')} = ${Q(fix(f(t),0))}`,C.t);
  if(r0)leg(same().length===S.runs.length?S.runs.length===1?'العينة السابقة':`عينات سابقة: ${S.runs.length}`:S.runs.length===1?`${sv('N','0')} = ${r0.N0}`+(r0.T===n.T?'':` ; ${sv('t','1/2')} = ${sup(sig(r0.T,3))}`):'عينات سابقة',C.old);
  if(K>1)for(const i of it){const g=i.f;if(i.pts)i.pts=i.pts.map(p=>[p[0]/K,p[1]]);if(i.dots)i.dots=i.dots.map(p=>[p[0]/K,p[1]]);if(g){i.f=x=>g(x*K);i.to/=K}if(i.v!=null)i.v/=K;if(i.x)i.x/=K}
  pl.draw(it);const giv=S.k==='X'&&S.x.ask,su=' s<sup>−1</sup>';
  out.set([[C.N,'N',Q(N)],[C.D,`${N0h} − N`,Q(S.N0-N)],[C.A,'A',Q(val(l*N))+' Bq'],[C.t,T12,(giv==='l'?sig(n.T,4):Q(sig(n.T,4)))+' '+n.u],[C.q,'λ',(giv==='T'?val(l):Q(val(l)))+su],[C.q,'τ',Q(sig(q,4))+' '+n.u]]);
  tr.set({on:loop.on,end:t>=n.win,frac:t/n.win,text:'t = '+tm(n,t)});vals(hide,S.hide);keep.textContent=S.runs.length?'احذف المقارنة':'ثبّت للمقارنة'}
 other();sync();const ro=new ResizeObserver(()=>paint());ro.observe(svg);paint();return()=>{ro.disconnect();pl.destroy()}}

// ---------- carbon dating ----------
const REF=226,CT=5730; // mBq for 1 g of carbon of a living organism; half-life in years
const OB={wood:{n:'قطعة خشب',lo:110,hi:185,d:'<path d="M-46 -20H30V24H-46z" fill="var(--peach)"/><path d="M-46 -20C-60 -14 -60 18 -46 24" fill="var(--peach)"/><ellipse cx="32" cy="2" rx="15" ry="22" fill="var(--paper)"/><ellipse cx="32" cy="2" rx="9" ry="13"/><ellipse cx="32" cy="2" rx="3" ry="5"/><path d="M-36 -8H-6M-22 10H8"/>'},
 bone:{n:'عظم',lo:60,hi:140,d:'<path transform="rotate(-14)" d="M-34 -7C-36 -24 -58 -20 -54 -6C-66 0 -58 20 -44 14C-38 16 -34 12 -34 8H34C36 24 58 20 54 6C66 0 58 -20 44 -14C38 -16 34 -12 34 -7z" fill="var(--paper)"/>'},
 coal:{n:'فحم خشب',lo:25,hi:90,d:'<path d="M-52 24L-44 -2L-20 -10L-4 6L-8 24z" fill="var(--soft)"/><path d="M-6 24L2 0L26 -8L50 8L46 24z" fill="var(--soft)"/><path d="M-26 -10L-14 -28L12 -30L22 -10L0 2z" fill="var(--soft)"/><path d="M-14 -28L-2 -14L22 -10M-44 -2L-24 8L-8 24M26 -8L24 10"/>'}};
const EXA={wood:150,bone:92,coal:40},dbase=()=>({k:'wood',ask:'t',A:150,t:age(CT,REF,150),rx:0,hide:false,on:{cur:true,line:false,age:false,half:false}});
let D=dbase();
function dating(el,api){const{ctl:c,main:a}=MH.bench(el),[sc,gr]=pair(a);let fly=[];sc.innerHTML='';sc.className='sc';
 const st=MH.stage(sc,{w:330,h:330,maxw:400,label:'قياس نشاط عينة قديمة ونشاط مرجع حي'}),pl=MH.plot(gr,{label:'منحنى نشاط الكربون 14 بدلالة الزمن'}),f=x=>law(REF,CT,x),Q=(v,k)=>S0(k)?'؟':v,S0=k=>D.hide&&D.ask===k;
 const yr=t=>fix(D.ask==='t'?Math.round(t/10)*10:t,0);
 const out=MH.strip(a);MH.laws(a,[[C.A,`A = ${A0h}·${ex('−λ·t')}`],[C.t,`t = (${T12} / ln2)·ln(${A0h} / A)`],[C.t,`${T12} = 5730 ans`],[C.A,`${A0h} = 226 mBq ≈ 13,6 min<sup>−1</sup>`]]);
 const tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){D.hide=!D.hide;change()}});MH.button(tools,{label:'ملاءمة السلّم',on(){D.rx=0;change()}});
 MH.line(c,'العينة القديمة');MH.seg(c,{label:'العينة',value:D.k,options:Object.entries(OB).map(([v,x])=>({v,label:x.n})),on:k=>{D.k=k;D.A=EXA[k];D.t=age(CT,REF,D.A);change()}});
 MH.line(c,'المقدار الذي يُحسب');MH.seg(c,{label:'المقدار المحسوب',value:D.ask,options:[{v:'t',label:'عمر العينة'},{v:'A',label:'النشاط'}],on:v=>{D.ask=v;change()}});
 const FA=MH.field(c,{label:'نشاط العينة',sym:'A',unit:'mBq',min:10,max:REF,step:1,dec:1,lo:1,hi:REF,value:D.A,color:C.A,on:v=>{D.A=v;D.t=age(CT,REF,v);change()}});
 const Ft=MH.field(c,{label:'عمر العينة',sym:'t',unit:'ans',min:0,max:25000,step:10,dec:0,lo:0,hi:44800,value:D.t,color:C.t,on:v=>{D.t=v;D.A=law(REF,CT,v);change()}});
 MH.show(c,[['cur','المنحنى '+m('A(t)'),C.A],['line','خط القياس',C.A],['age','عمر العينة',C.t],['half','أنصاف العمر',C.t]],D.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>');for(const k of[2,4,8])MH.button(cs,{label:m(`${A0h}/${k}`),on(){D.A=REF/k;D.t=age(CT,REF,D.A);change()}});
 MH.button(c,{label:'القيم الأصلية',on(){D=dbase();api.refresh()}});
 MH.node(c,`<p class="soft">في كل عينة ${m('1 g')} من الكربون. الوحدة ${m('min<sup>−1</sup>')}: تفكك واحد في الدقيقة.${api.calm?'':` العد مسرّع ${m('10')} مرات.`} العينات أمثلة غير حقيقية.</p>`);
 const draw=()=>{const box=(x,v,k)=>`<rect x="${x-68}" y="184" width="136" height="50" rx="9" fill="var(--bg)"/><path d="M${x-27} 184V171H${x+27}V184" fill="var(--sky)"/>`,tx=(x,y,t,s='')=>`<text x="${x}" y="${y}" text-anchor="middle" style="font-weight:600;${s}">${t}</text>`,o=OB[D.k],A=Q(sig(D.A,3),'A'),pm=Q(D.A<16?sig(D.A*.06,2):fix(D.A*.06,1),'A');
  st.innerHTML=`<rect width="330" height="330" rx="10" fill="var(--paper)"/><g transform="translate(0 14)"><g fill="none" stroke="var(--ink)" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${box(84)}${box(246)}<g transform="translate(84 134) scale(1.3) translate(-92 -100)"><path d="M85 100V72H99V100" fill="var(--peach)"/><path d="M92 28C112 22 126 40 118 54C124 72 104 82 92 76C80 82 60 72 66 54C58 40 72 22 92 28z" fill="var(--sky)"/><path d="M60 100H124"/></g><g transform="translate(246 100) scale(1.25)">${o.d}</g></g>${fly.map(p=>`<circle cx="${p.x}" cy="${138+p.s*30}" r="4.5" fill="var(--red)"/>`).join('')}
  ${tx(84,217,REF+' mBq','font-size:22px;fill:var(--red)')}${tx(246,217,A+' mBq','font-size:22px;fill:var(--red)')}${tx(84,258,'13,6 min<tspan dy="-6" font-size=".72em">−1</tspan>','fill:var(--red)')}${tx(246,258,pm+' min<tspan dy="-6" font-size=".72em">−1</tspan>','fill:var(--red)')}${tx(84,290,'شجرة حية','font-size:18px')}${tx(246,290,o.n+(D.k==='bone'?' قديم':D.k==='coal'?' قديم':' قديمة'),'font-size:18px')}</g>`};
 // particles arrive at random (Poisson), ten times faster than reality
 const loop=api.loop(dt=>{for(const[x,r]of[[84,REF],[246,D.A]])if(Math.random()<1-Math.exp(-r/100*dt))fly.push({x:x-20+Math.random()*40,s:0});const had=fly.length;for(const p of fly)p.s+=dt*2;fly=fly.filter(p=>p.s<1);if(had)draw()});
 function change(){FA.lock(D.ask==='A');Ft.lock(D.ask==='t');FA.set(D.A);Ft.set(D.t);input(FA,Q(sig(D.A,D.ask==='A'?3:4),'A'));input(Ft,Q(yr(D.t),'t'));paint()}
 function paint(){draw();const x1=Math.max(D.rx,21000,D.t*1.04),it=[],{A,t}=D;if(x1!==D.rx||!paint.on){paint.on=1;D.rx=x1;pl.axes({x1,y1:250,sy:50,xl:'t (ans)',yl:'A (mBq)'})}
  if(D.on.half)for(let k=1;k<=3;k++)it.push({pts:[[0,REF/2**k],[k*CT,REF/2**k],[k*CT,0]],dash:'5 4',color:C.t,width:1.6});
  if(D.on.line)it.push({h:A,color:C.A,dash:'9 5',width:2.4});if(D.on.age)it.push({pts:[[t,A],[t,0]],color:C.t,width:2.6});
  if(D.on.cur)it.push({f,color:C.A});it.push({dots:[[0,REF]],color:C.A,r:6});if(D.on.cur||D.on.line)it.push({dots:[[t,A]],color:C.t,r:6});
  const far=t>x1*.55,left=t>x1*.36&&!D.on.half,top=A>170;
  if(D.on.half)for(let k=1;k<=3;k++){const y=REF/2**k;it.push({dots:[[k*CT,y]],color:C.t},{x:k*CT,y,dx:7,dy:-8,text:sv((k>1?k:'')+'t','1/2'),color:C.t})}
  // with the half-lives shown, both values go to the corner that the curve never reaches
  if(D.on.half){let y=0;for(const[on,text,color]of[[D.on.line,`A = ${Q(sig(A,3),'A')} mBq`,C.A],[D.on.age,`t = ${Q(yr(t),'t')} ans`,C.t]])if(on)it.push({x:x1,y:250,anchor:'end',dx:-6,dy:18+21*y++,text,color})}
  else if(D.on.line)it.push({x:left?0:x1,y:A,anchor:left?'start':'end',dx:left?7:-4,dy:t>x1*.36&&!left?-26:-8,text:`A = ${Q(sig(A,3),'A')} mBq`,color:C.A});
  if(D.on.age&&!D.on.half)it.push({x:t,y:A,anchor:far?'end':'start',dx:far?2:top?34:9,dy:far?-46:top?22:-28,text:`t = ${Q(yr(t),'t')} ans`,color:C.t});
  pl.draw(it);out.set([[C.A,A0h,REF+' mBq'],[C.A,'A',Q(sig(A,3),'A')+' mBq'],[C.A,`A / ${A0h}`,Q(sig(100*A/REF,2+(A===REF)),'A')+' %'],[C.t,'t',Q(yr(t),'t')+' ans']]);vals(hide,D.hide)}
 change();if(!api.calm)loop.start();return pl.destroy}

// ---------- (N,Z) chart ----------
const EX={a:[[210,84],[226,88],[238,92]],bm:[[14,6],[60,27],[131,53]],bp:[[13,7],[18,9],[22,11]]};
const WHY={a:'تفقد النواة بروتونين ونوترونين معا.',bm:'يتحول نوترون داخل النواة إلى بروتون، وينبعث إلكترون.',bp:'يتحول بروتون داخل النواة إلى نوترون، وينبعث بوزيترون.'};
// nucleons packed on a spiral; the ones that leave or change are the nearest to the right-hand edge
function nucleons(A,Z,k){const R=50+9*Math.cbrt(A),c=R/Math.sqrt(A),L=[];for(let i=0;i<A;i++){const r=c*Math.sqrt(i+.5),b=i*2.399963;L.push({x:r*Math.cos(b),y:r*Math.sin(b),h:(i*.7548777)%1})}
 [...L].sort((p,q)=>p.h-q.h).forEach((q,i)=>{q.p=i<Z});const near=[...L].sort((p,q)=>Math.hypot(p.x-R,p.y)-Math.hypot(q.x-R,q.y)),P=near.filter(q=>q.p),N=near.filter(q=>!q.p);return{R,r:c*.93,L,out:k==='a'?[P[0],P[1],N[0],N[1]]:[k==='bm'?N[0]:P[0]]}}
let Q={k:'bm',i:0,p:0,hide:false,on:{num:true,stable:true,cons:false}};
function chart(el,api){const{ctl:c,main:a}=MH.bench(el),[A,Z]=EX[Q.k][Q.i],N=A-Z,d=daughter(A,Z,Q.k),P=PT[Q.k],[sc,gr]=pair(a),svg=sc.firstElementChild,eq=sc.lastElementChild,B=nucleons(A,Z,Q.k);svg.setAttribute('aria-label','النواة قبل التفكك وبعده');
 const st=MH.stage(gr,{w:372,h:318,maxw:480,label:'النواة الأم والنواة البنت على المخطط (N,Z)'});
 const loop=api.loop(dt=>{Q.p=Math.min(1,Q.p+dt/3);paint();if(Q.p>=1){loop.stop();paint();return false}});
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(Q.p>=1)Q.p=0;loop.start()}paint()},reset(){loop.stop();Q.p=0;paint()},scrub(f){loop.stop();Q.p=f;paint()}});
 const out=MH.strip(a),lw=MH.laws(a,[['var(--ink)',''],[C.Z,'']]),tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){Q.hide=!Q.hide;paint()}});
 MH.line(c,'نوع التفكك');MH.seg(c,{label:'نوع التفكك',value:Q.k,options:Object.keys(MODE).map(k=>({v:k,label:m(PT[k].s)})),on:k=>{Q={...Q,k,i:0,p:0};api.refresh()}});
 MH.line(c,'النواة الأم');MH.seg(c,{label:'النواة الأم',value:Q.i,options:EX[Q.k].map(([x,z],i)=>({v:i,label:m(nuc(x,z))})),on:i=>{Q={...Q,i,p:0};api.refresh()}});
 MH.node(c,`<p style="font-weight:600;margin-block:6px">${WHY[Q.k]}</p>`);
 MH.show(c,[['num','عدد النوكليونات','var(--ink)'],['stable','الأنوية المستقرة','var(--ink)'],['cons','قانونا الانحفاظ','var(--ink)']],Q.on,()=>paint());
 MH.node(c,`<div class="key"><span><i style="background:${C.N}"></i>النواة الأم</span><span><i style="background:var(--peach);border-color:${C.D}"></i>النواة البنت</span><span><i style="background:var(--sky)"></i>نواة مستقرة</span><span><i class="o" style="background:${C.Z}"></i>بروتون</span><span><i class="o" style="background:${C.n}"></i>نوترون</span></div>`);
 const x=z=>60+(z-Z+3)*60,y=n=>8+(N+1-n)*48,cl=v=>Math.max(0,Math.min(1,v)),H=v=>Q.hide?'؟':v;
 function scene(){const W=svg.clientWidth,Ht=svg.clientHeight;if(!W)return;const z=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,done=Q.p>=.3,cx=Math.max(B.R+10,W/2-46),cy=52*z+(Ht-88*z)/2,go=cl((Q.p-.3)/.55),e=B.out,ex0=e.reduce((s,q)=>s+q.x/e.length,0),ey0=e.reduce((s,q)=>s+q.y/e.length,0),far=W-34-cx,dx=(far-ex0)*go,dy=-ey0*go;
  const ball=(X,Y,p,r=B.r)=>`<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${r}" fill="${p?C.Z:C.n}" stroke="var(--paper)" stroke-width="${r>8?2:1}"/>`+(p&&r>8?`<path d="M${X-r*.4} ${Y}h${r*.8}M${X} ${Y-r*.4}v${r*.8}" stroke="var(--paper)" stroke-width="2.2"/>`:'');
  let s=`<rect width="${W}" height="${Ht}" fill="var(--paper)"/>`;for(const q of B.L)if(!(Q.k==='a'&&e.includes(q)))s+=ball(cx+q.x,cy+q.y,e.includes(q)&&done?!q.p:q.p);
  if(Q.k==='a'){const r=Math.max(B.r,7);for(const[j,q]of e.entries()){const u=[[-1,-1],[1,1],[1,-1],[-1,1]][j];s+=ball(cx+q.x+(ex0+dx+u[0]*r*.72-q.x)*Math.min(1,go*3),cy+q.y+(ey0+dy+u[1]*r*.72-q.y)*Math.min(1,go*3),q.p,B.r+(r-B.r)*Math.min(1,go*3))}if(done)s+=`<circle cx="${cx+ex0+dx}" cy="${cy+ey0+dy}" r="${r*2+3}" fill="none" stroke="var(--red)" stroke-width="2.5"/>`}
  else{const q=e[0];s+=`<circle cx="${cx+q.x}" cy="${cy+q.y}" r="${B.r+3}" fill="none" stroke="var(--red)" stroke-width="2.8"/>`;if(done){const X=cx+ex0+dx,Y=cy+ey0+dy;s+=`<circle cx="${X}" cy="${Y}" r="8" fill="var(--red)" stroke="var(--paper)" stroke-width="1.5"/><path d="M${X-4} ${Y}h8${Q.k==='bp'?`M${X} ${Y-4}v8`:''}" stroke="var(--paper)" stroke-width="2"/>`}}
  if(go>=1)s+=`<text x="${W-34}" y="${cy-30}" text-anchor="middle" style="fill:var(--red);font-size:1.3rem;font-weight:600">${Q.k==='a'?'α':`β<tspan dy="-7" font-size=".75em">${Q.k==='bm'?'−':'+'}</tspan>`}</text>`;
  if(Q.on.num){const t=(X,p,k,v)=>`<circle cx="${X}" cy="${Ht-18*z}" r="8" fill="${k}"/><text x="${X+15}" y="${Ht-12*z}" style="fill:${k};font-size:1.15rem;font-weight:600">${p} = ${v}</text>`;s+=t(W/2-96*z,'Z',C.Z,done?H(d.Z):Z)+t(W/2+22*z,'N',C.n,done?H(d.A-d.Z):N)}svg.innerHTML=s}
 function paint(){scene();const done=Q.p>=.3,seen=Q.p>=.85,go=cl((Q.p-.3)/.55),dN=d.A-d.Z,ar=(u,v)=>`${u} → ${done?H(v):'…'}`;
  eq.innerHTML=`${nuc(A,Z,C.N)} → ${!done?'…':`${Q.hide?nu('؟','؟','؟',C.D):nuc(d.A,d.Z,C.D)} + ${P.n(C.A)}`}`;
  out.set([[C.Z,'Z',ar(Z,d.Z)],[C.n,'N',ar(N,dN)],['var(--ink)','A = Z + N',ar(A,d.A)]]);
  const u=Q.on.cons,v=(s,w)=>done?m(H(w)):s;lw.children[0].innerHTML='A = A′ + a'+(u?` <b>: ${A} = ${v('A′',d.A)} + ${P.A}</b>`:'');lw.children[1].innerHTML='Z = Z′ + z'+(u?` <b>: ${Z} = ${v('Z′',d.Z)} + ${par(P.Z)}</b>`:'');
  let g='';for(let z=Z-3;z<=Z+1;z++)for(let n=N-3;n<=N+1;n++){const pa=z===Z&&n===N,da=seen&&z===d.Z&&n===dN,s=Q.on.stable&&isStable(z+n,z);
   g+=`<rect x="${x(z)+2}" y="${y(n)+2}" width="56" height="44" rx="5" fill="var(--${pa?'pen':da?'peach':s?'sky':'paper'})" stroke="var(--${pa?'ink':da?'brown':'g2'})" stroke-width="${pa||da?3:1.5}"/>${pa||da||s?`<text x="${x(z)+30}" y="${y(n)+32}" text-anchor="middle" style="font-size:18px;font-weight:600${pa?';fill:var(--btnt)':''}">${da&&Q.hide?'؟':sN(z+n,z)}</text>`:''}`}
  for(let j=0;j<5;j++)g+=`<text x="${x(Z-3+j)+30}" y="270" text-anchor="middle">${Z-3+j}</text><text x="${x(Z-3+j)+30}" y="289" text-anchor="middle" style="fill:var(--soft)">${SY[Z-3+j]}</text><text x="50" y="${y(N-3+j)+33}" text-anchor="end">${N-3+j}</text>`;
  g+=`<path d="M56 252V8M56 252H364" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round" fill="none"/><text x="22" y="20" style="font-weight:600;font-size:18px;fill:${C.n}">N</text><text x="362" y="311" text-anchor="end" style="font-weight:600;font-size:18px;fill:${C.Z}">Z</text>`;
  if(go>0){const X1=x(Z)+30,Y1=y(N)+24,X2=x(d.Z)+30,Y2=y(dN)+24,L=Math.hypot(X2-X1,Y2-Y1),ux=(X2-X1)/L,uy=(Y2-Y1)/L,e=Q.k==='a'?30:26,l=e+(L-2*e-4)*go;g+=MH.arrow(X1+ux*e,Y1+uy*e,X1+ux*l,Y1+uy*l,{width:5})}
  st.innerHTML=g;tr.set({on:loop.on,end:Q.p>=1,frac:Q.p,text:done?'بعد التفكك':'قبل التفكك'});vals(hide,Q.hide)}
 const ro=new ResizeObserver(()=>scene());ro.observe(svg);paint();return()=>ro.disconnect()}

// ---------- theory ----------
function eqs(el){const k=(c,s)=>`<span style="color:${c}">${s}</span>`;MH.equations(el,[
 {title:'قانونا الانحفاظ',eq:`${nu('A','Z','X',C.N)} → ${nu('A′','Z′','Y',C.D)} + ${nu('a','z','P',C.A)}`,note:`ينحفظ العدد الكتلي: ${m('A = A′ + a')}، وينحفظ العدد الشحني: ${m('Z = Z′ + z')}. الجسيم المنبعث هو ${m('P')}.`},
 {title:'أنواع التفكك',eq:`${k(C.A,`α = ${PT.a.n()} , <bdi>${PT.bm.s} = ${PT.bm.n()}</bdi> , <bdi>${PT.bp.s} = ${PT.bp.n()}</bdi>`)}`,note:`يرافق ${m(PT.bm.s)} نوترينو مضاد، ويرافق ${m(PT.bp.s)} نوترينو. وقد تصدر النواة البنت المثارة إشعاع ${m('γ')}.`},
 {title:'قانون التناقص الإشعاعي',eq:k(C.N,`N = ${N0h}·${ex('−λ·t')}`),note:`${m('N')}: عدد الأنوية المشعة الباقية عند اللحظة ${m('t')}. و ${m('λ')}: ثابت النشاط الإشعاعي ${m('(s<sup>−1</sup>)')}.`},
 {title:'زمن نصف العمر وثابت الزمن',eq:`${T12} = ${frac('ln2','λ')} , ${k(C.q,`τ = ${frac('1','λ')}`)}`,note:`عند ${m('t = '+T12)} يبقى نصف الأنوية، وعند ${m('t = τ')} يبقى ${m('37 %')} منها. لا يتعلقان بعدد الأنوية ولا بدرجة الحرارة.`},
 {title:'النشاط',eq:k(C.A,`A = −${frac('dN','dt')} = λ·N = ${A0h}·${ex('−λ·t')}`),note:`عدد التفككات في الثانية. وحدته البيكرال ${m('Bq')}: تفكك واحد في الثانية.`},
 {title:'التأريخ بالكربون 14',eq:`t = ${frac(T12,'ln2')}·ln${frac(A0h,'A')}`,note:`${m(A0h)}: نشاط مرجع حي. و ${m('A')}: نشاط العينة القديمة اليوم. نفترض أن نشاط الأحياء لم يتغير عبر الزمن.`}])}

MH.add({id:'decay',title:'النشاط الإشعاعي',physics:{lambda,tau,law,activity,age,pDecay,daughter,sample,newSample,advance,left,nuclides:NU,isStable},pages:[{id:'lab',label:'التجربة',render:lab},{id:'date',label:'التأريخ',render:dating},{id:'nz',label:'المخطط '+m('(N,Z)'),render:chart},{id:'eq',label:'المعادلات',render:eqs}]});
