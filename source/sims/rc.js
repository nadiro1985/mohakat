// المكثفة والوشيعة: one-screen bench, same frame as orbit_lab.js
const {m,sub,frac,fix,svgSym}=MH;
// ---------- physics (SI) ----------
const tau=(k,p)=>k==='RC'?p.R*p.C:p.L/(p.R+p.r);
// pos 1 = generator, 2 = no generator; fr = initial value as a fraction of the final charged value
function calc(k,p,pos,fr,t){const e=Math.exp(-t/tau(k,p)),E=pos===1?p.E:0;
 if(k==='RC'){const uC=E+(fr*p.E-E)*e,uR=E-uC;return{uC,uR,i:uR/p.R,q:p.C*uC,W:.5*p.C*uC*uC}}
 const I=p.E/(p.R+p.r),J=pos===1?I:0,i=J+(fr*I-J)*e,uR=p.R*i;return{i,uR,ub:E-uR,W:.5*p.L*i*i}}
// the component that gives a chosen τ
const compFor=(k,T,p)=>k==='RC'?T/p.R:T*(p.R+p.r);

const C={u:'var(--pen)',i:'var(--red)',uR:'var(--brown)',tau:'var(--violet)',W:'var(--leaf)',q:'var(--amber)',k:'var(--ink)'};
// field: [key,label,min,max,step,factor to SI,unit,decimals,lowest and highest typed value]
const FE=['E','توتر المولد',1,12,.5,1,'V',1,.1,400];
const K={RC:{def:{E:6,R:1000,C:1e-4},x:'C',main:'uC',pos:['شحن','تفريغ'],q:{uC:['u','C','V',C.u],uR:['u','R','V',C.uR],i:['i','','A',C.i],q:['q','','C',C.q],W:['E','C','J',C.W]},
  f:[FE,['R','المقاومة',100,10000,100,1,'Ω',0,1,1e5],['C','السعة',1,1000,1,1e-6,'µF',0,.001,10000]],T:['τ','ثابت الزمن',.01,5,.01,1,'s',2,1e-6,1000]},
 RL:{def:{E:6,R:50,r:10,L:.6},x:'L',main:'i',pos:['تأسيس التيار','انقطاع التيار'],q:{i:['i','','A',C.i],uR:['u','R','V',C.uR],ub:['u','b','V',C.u],W:['E','b','J',C.W]},
  f:[FE,['R','المقاومة',10,200,5,1,'Ω',0,1,1e5],['r','مقاومة الوشيعة',0,30,1,1,'Ω',0,0,1000],['L','الذاتية',.05,2,.05,1,'H',2,.001,100]],T:['τ','ثابت الزمن',1,100,.5,1e-3,'ms',1,.001,10000]}};
const win=T=>{const k=10**Math.floor(Math.log10(5*T)+1e-9);return +([1,2,5,10].find(a=>a*k>=5*T*.999)*k).toPrecision(2)};
const ON={i:true,car:true,tan:false,asy:false,t63:false,u:false};
const fresh=k=>({k,p:{...K[k].def},T:tau(k,K[k].def),ask:'T',pos:1,fr:0,t:0,seen:0,q:K[k].main,win:0,ax:{},hold:null,hide:false,on:{...ON}});
let S=fresh('RC'),note='';
const val=(s,t)=>calc(s.k,s.p,s.pos,s.fr,t),name=(k,q,f)=>{const a=K[k].q[q];return a[1]?f(a[0],a[1]):a[0]};

// ---------- numbers ----------
// enough decimals to show a typed value exactly, at most 4 significant digits
const need=(v,d)=>{const cap=v?Math.max(d,Math.min(7,3-Math.floor(Math.log10(Math.abs(v))+1e-9))):d;while(d<cap&&Math.abs(+v.toFixed(d)-v)>1e-9*Math.abs(v))d++;return d};
const def=(k,x)=>x==='T'?K[k].T:K[k].f.find(a=>a[0]===x);
const given=(s,x)=>{const a=def(s.k,x),v=s.p[x]/a[5];return fix(v,need(v,v<100?a[7]:0))+' '+a[6]};
const unitT=w=>w<=2e-4?['µs',1e6]:w<=.2?['ms',1e3]:['s',1];
const PRE=[['',1],['m',1e3],['µ',1e6],['n',1e9]];
// one unit per quantity, chosen from its axis, so graph, scene and results agree
const unitQ=q=>{const u=K[S.k].q[q][2];if(u==='V')return['V',1];const M=Math.max(...S.ax[q].map(Math.abs)),a=PRE.find(a=>M*a[1]>=(a[1]===1?1:.1))||PRE[3];return[a[0]+u,a[1]]};
const show=(q,v)=>{const[u,c]=unitQ(q),f=Math.max(Math.abs(val({...S,pos:1,fr:0},0)[q]),Math.abs(val({...S,pos:1},1e12)[q]))*c;return fix(v*c,u==='V'?(f<.1?4:f<100?2:1):Math.max(1,Math.min(5,2-Math.floor(Math.log10(f||1)+1e-9))))+' '+u};
const showTau=T=>{const[u,c]=unitT(S.win);return fix(T*c,Math.max(0,Math.min(6,2-Math.floor(Math.log10(T*c)+1e-9))))+' '+u};
const Q=v=>S.hide?'؟':v;

function solve(){note='';const d=K[S.k],a=def(S.k,d.x);
 if(S.ask!=='T'){const v=compFor(S.k,S.T,S.p)/a[5],w=Math.max(a[8],Math.min(a[9],v));S.p[d.x]=w*a[5];if(w!==v)note=`${d.x==='C'?'السعة':'الذاتية'} خارج المجال: ${m(`${fix(a[8],3)} – ${fix(a[9],0)} ${a[6]}`)}`}
 S.T=tau(S.k,S.p)}
// axes only grow while the teacher works
function grow(){const all=[S];if(S.hold)all.push({...S,...S.hold});S.win=Math.max(S.win,...all.map(s=>win(tau(s.k,s.p))));
 for(const q in K[S.k].q){const v=all.flatMap(s=>[val(s,0)[q],val(s,1e12)[q]]).concat(S.ax[q]||[0]);S.ax[q]=[Math.min(...v),Math.max(...v)]}}

// ---------- circuit ----------
function circuit(svg,dash){const s=S,rc=s.k==='RC',v=val(s,s.t),full=calc(s.k,s.p,1,0,1e12),i0=rc?s.p.E/s.p.R:full.i,k=Math.min(1,Math.abs(rc?v.uC/s.p.E:v.i/full.i)),on=s.pos===1,dir=Math.abs(v.i)<i0*.004?0:Math.sign(v.i),gap=rc?'V146M290 164V222':'V222';let c='',l='';
 const T=(x,y,t,col,a)=>{l+=MH.tag(x,y,t,col,a)},A=(x1,y1,x2,y2,col)=>{l+=MH.arrow(x1,y1,x2,y2,{color:col,width:2.6})};
 if(rc){c='<path d="M260 146H320M260 164H320" stroke-width="5"/>';if(s.on.car)for(let j=0,n=Math.round(k*5);j<n;j++){const x=266+j*12;c+=`<path stroke="var(--red)" stroke-width="2.2" d="M${x-4} 135h8M${x} 131v8"/><path stroke="var(--pen)" stroke-width="2.2" d="M${x-4} 175h8"/>`}}
 else{c=`<path stroke="var(--paper)" stroke-width="7" d="M290 104V174"/><path d="M290 104${'c24 0 24 14 0 14'.repeat(5)}"/>`;if(s.on.car)for(let j=1;j<=3;j++)c+=`<path stroke="var(--violet)" stroke-width="2" opacity="${Math.max(0,k*(1.15-j*.2)).toFixed(2)}" d="M${304+3*j} ${100-5*j}C${316+10*j} 112 ${316+10*j} 166 ${304+3*j} ${178+5*j}"/>`}
 const flow=`${on?'M44 222V62H106L178 70H290':'M140 222V104L178 70H290'}${gap}${on?'H44':'H140'}`;
 let h=`<rect width="350" height="258" fill="var(--paper)"/><g fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round"><path d="M44 222V62H106M140 104V222M178 70H290${gap}M290 222H44"/>${c}<circle cx="44" cy="146" r="21" fill="var(--sky)"/><path d="M44 167V125M24 117h9M28.5 112.5v9M24 176h9"/><rect x="196" y="58" width="56" height="24" fill="var(--peach)"/></g>`;
 if(s.on.i&&dir)h+=`<path d="${flow}" fill="none" stroke="var(--red)" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 22" stroke-dashoffset="${dash.toFixed(1)}"/><path fill="var(--red)" d="${dir>0?'M204 222l17-9v18z':'M221 222l-17-9v18z'}"/>`;
 h+=`<path d="M178 70L${on?'106 62':'140 104'}" stroke="var(--ink)" stroke-width="5" stroke-linecap="round"/><g fill="var(--ink)"><circle cx="106" cy="62" r="5"/><circle cx="140" cy="104" r="5"/><circle cx="178" cy="70" r="5"/></g><rect data-k="1" x="92" y="30" width="96" height="88" fill="transparent"/>`;
 T(106,48,'1',C.k);T(149,121,'2',C.k,'start');T(158,48,'K',C.k);T(232,46,`R = ${given(s,'R')}`,C.k);
 T(54,113,`E = ${given(s,'E')}`,C.k,'start');
 const x=(q)=>s.ask!=='T'?Q(q):q;
 if(s.on.i&&dir)T(212,250,rc?(dir>0?'i':'i &lt; 0'):`i = ${Q(show('i',v.i))}`,C.i);
 if(rc)T(278,204,`C = ${x(given(s,'C'))}`,C.k,'end');else{T(280,190,`L = ${x(given(s,'L'))}`,C.k,'end');T(280,209,`r = ${given(s,'r')}`,C.k,'end')}
 if(rc)T(242,161,`${svgSym('u','C')} = ${Q(show('uC',v.uC))}`,C.u,'end');
 if(s.on.u){A(78,170,78,124,C.k);A(256,94,192,94,C.uR);T(222,117,`${svgSym('u','R')} = ${Q(show('uR',v.uR))}`,C.uR);
  if(rc)A(251,182,251,129,C.u);else{A(262,172,262,127,C.u);T(254,154,`${svgSym('u','b')} = ${Q(show('ub',v.ub))}`,C.u,'end')}}
 svg.innerHTML=h+l}

// ---------- graph ----------
// pixel geometry of MH.plot, to place labels off the curves and to read a click
function geo(pl,a){const fs=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,W=pl.svg.clientWidth,H=pl.svg.clientHeight,L=54*fs,R=18,T=30*fs,B=46*fs,sy=MH.nice((a.y1-a.y0)/5),y0=Math.floor(a.y0/sy+1e-9)*sy,y1=Math.ceil(a.y1/sy-1e-9)*sy;
 return{fs,L,T,W,H,R,B,y1,X:x=>L+(W-L-R)*x/a.x1,Y:y=>T+(H-T-B)*(y1-y)/(y1-y0)}}
function graph(pl,run){const s=S,[ut,ct]=unitT(s.win),[uq,cq]=unitQ(s.q),[lo,hi]=s.ax[s.q],d=K[s.k].q[s.q],T=tau(s.k,s.p),f=x=>val(s,x/ct)[s.q]*cq;
 const ax={x1:s.win*ct,y0:lo*cq*1.04,y1:hi*cq*1.04,xl:`t (${ut})`,yl:`${name(s.k,s.q,svgSym)} (${uq})`};if(ax.y1-ax.y0<1e-12)ax.y1=1;pl.axes(ax);
 const g=geo(pl,ax);if(!g.W)return;const it=[],pts=[],used=[],y0=f(0),yi=f(1e15),Tx=T*ct,exp=s.q!=='W',samp=F=>{for(let i=0;i<=160;i++){const x=ax.x1*i/160;pts.push([g.X(x),g.Y(F(x))])}},seg=(x1,y1,x2,y2)=>{for(let i=0;i<=40;i++)pts.push([g.X(x1+(x2-x1)*i/40),g.Y(y1+(y2-y1)*i/40)])};
 const label=(text,color,cands)=>{const w=text.replace(/<[^>]*>|&#8203;/g,'').length*8.3*g.fs+4,h=17*g.fs;let best=null;cands.forEach(([x,y,a],n)=>{const l=a==='end'?x-w:a==='middle'?x-w/2:x,t=y-13*g.fs,out=l<g.L+3||l+w>g.W-g.R-2||t<g.T||t+h>g.H-g.B;let c=n*.2+(out?500:0);for(const[u,v]of pts)if(u>l-3&&u<l+w+3&&v>t-3&&v<t+h+2)c+=6;for(const r of used)if(l<r[0]+r[2]&&l+w>r[0]&&t<r[1]+h&&t+h>r[1])c+=200;if(!best||c<best.c)best={c,x,y,a,l,t}});
  used.push([best.l,best.t,w]);it.push({text,color,x:0,y:g.y1,dx:best.x-g.L,dy:best.y-g.T,anchor:best.a||'start'})};
 samp(f);let F2=null;if(s.hold){const o={...s,...s.hold};F2=x=>val(o,x/ct)[s.q]*cq;samp(F2);it.push({f:F2,color:'var(--soft)',dash:'3 6',width:2.8});
  if(s.on.t63&&exp){const t2=tau(o.k,o.p)*ct;it.push({pts:[[0,F2(t2)],[t2,F2(t2)],[t2,0]],color:'var(--soft)',dash:'5 5',width:1.8},{dots:[[t2,F2(t2)]],color:'var(--soft)'})}}
 if(s.on.asy&&yi!==y0){seg(0,yi,ax.x1,yi);it.push({h:yi,color:C.k,dash:'10 6',width:2})}
 if(s.on.tan&&exp&&yi!==y0){const e=1.14;seg(0,y0,Tx*e,y0+(yi-y0)*e);it.push({pts:[[0,y0],[Tx*e,y0+(yi-y0)*e]],color:C.tau,width:2.4});if(s.on.asy||s.on.t63)it.push({dots:[[Tx,yi]],color:C.tau})}
 const y6=f(Tx);if(s.on.t63&&exp&&yi!==y0){const top=s.on.tan?yi:y6;seg(Tx,top,Tx,0);seg(0,y6,Tx,y6);it.push({pts:[[0,y6],[Tx,y6]],color:C.tau,dash:'5 5',width:2},{pts:[[Tx,top],[Tx,0]],color:C.tau,dash:'5 5',width:2})}
 it.push({f,to:s.seen*ct,color:d[3]});
 if(!run&&s.t>0&&s.t<s.win){const x=s.t*ct;seg(0,f(x),x,f(x));seg(x,f(x),x,0);it.push({pts:[[0,f(x)],[x,f(x)],[x,0]],color:C.k,width:1.2})}
 if(s.on.t63&&exp&&yi!==y0){it.push({dots:[[Tx,y6]],color:C.tau});const x=g.X(Tx),z=g.Y(0),y=g.Y(y6),up=yi>y0||y0<0,amp=yi||y0,am={uC:'E',uR:s.k==='RC'?'E':`R·${svgSym('I','0')}`,i:s.k==='RC'?'E/R':svgSym('I','0'),q:'C·E'}[s.q],std=am&&(s.fr===0||s.fr===1)&&s.on.t63;
  label(`τ = ${s.ask==='T'?Q(showTau(T)):showTau(T)}`,C.tau,[[x+7,z-8],[x+7,z+17],[x-7,z-8,'end'],[x+7,z-26],[x-7,z+17,'end'],[x+7,(z+y)/2]]);
  label(`${std?(amp<0?'−':'')+(yi===0?'0,37·':'0,63·')+am+' = ':''}${Q((Math.sign(amp)<0?'−':'')+show(s.q,Math.abs(y6)/cq))}`,C.tau,[[x+12,y+6],[x+12,y+22],[x+12,y-12],[x+26,y+36],[x+26,y-26],[x+12,y+44]])}
 if(s.on.asy&&yi!==0){const a={RC:{uC:'E',q:'C·E'},RL:{i:svgSym('I','0'),uR:`R·${svgSym('I','0')}`,ub:`r·${svgSym('I','0')}`}}[s.k][s.q];if(a)label(a,C.k,[[g.X(0)+10,g.Y(yi)-7],[g.X(0)+10,g.Y(yi)+18],[g.W-g.R-8,g.Y(yi)-7,'end'],[g.W-g.R-8,g.Y(yi)+20,'end']])}
 if(F2){const o={...s,...s.hold},df=Object.keys(o.p).filter(k=>Math.abs(o.p[k]/s.p[k]-1)>1e-6),t=df.length===1?`${df[0]} = ${given(o,df[0])}`:df.length?`τ = ${Q(showTau(tau(o.k,o.p)))}`:o.pos!==s.pos?K[s.k].pos[o.pos-1]:'';
  if(t){const c=[];for(const x of[.9,.7,.5,.35,.22,.12]){const u=g.X(ax.x1*x),v=g.Y(F2(ax.x1*x));c.push([u,v-10,x>.6?'end':'start'],[u,v+20,x>.6?'end':'start'])}label(t,'var(--soft)',c)}}
 it.push({dots:[[s.t*ct,f(s.t*ct)]],r:6.5,color:d[3]});pl.draw(it);return g}

// ---------- equations beside the scene ----------
function lawList(){const rc=S.k==='RC',on=S.pos===1,std=S.fr===(on?0:1),c=(k,s)=>`<span style="color:${k}">${s}</span>`,uR=c(C.uR,sub('u','R')),e='e<sup>−t/τ</sup>',I0=sub('I','0'),U0=sub('U','0'),I1=sub('I','1'),uC=sub('u','C'),L0=`${on?'E':'0'} = ${uR} + ${c(C.u,sub('u',rc?'C':'b'))}`;
 return rc?[[C.k,L0],[C.tau,'τ = R·C'],[C.u,on?std?`${uC} = E·(1 − ${e})`:`${uC} = E + (${U0} − E)·${e}`:`${uC} = ${std?'E':U0}·${e}`],[C.i,on?`i = ${std?'(E/R)':`((E − ${U0})/R)`}·${e}`:`i = −(${std?'E':U0}/R)·${e}`]]
 :[[C.k,L0],[C.tau,'τ = L/(R + r)'],[C.i,on?std?`i = ${I0}·(1 − ${e})`:`i = ${I0} + (${I1} − ${I0})·${e}`:`i = ${std?I0:I1}·${e}`],[C.i,`${I0} = E/(R + r)`]]}

function modes(el,api){MH.seg(el,{label:'نوع الدارة',value:S.k,options:[{v:'RC',label:'مكثفة '+m('RC')},{v:'RL',label:'وشيعة '+m('RL')}],on:k=>{S=fresh(k);api.refresh()}})}

// ---------- pages ----------
function lab(el,api){
 const{ctl:c,main:a}=MH.bench(el),d=K[S.k],rc=S.k==='RC',F={};let dash=0,g=null;solve();grow();
 const pair=MH.node(a,'<div class="pair"><div></div><div></div></div>'),[l,r]=pair.children;
 const flip=n=>{if(n===S.pos)return;const x=val(S,S.t)[d.main]/calc(S.k,S.p,1,0,1e12)[d.main];
  // from t = 0 there is nothing to discharge (or to charge): start from the complete state
  S.fr=S.t===0?(n===1?0:1):x>.99?1:x<.01?0:x;S.pos=n;S.t=S.seen=0;ps.set(n);laws();change()};
 const ps=MH.seg(l,{label:'وضع البادلة',value:S.pos,options:[1,2].map(n=>({v:n,label:`${m(n)}: ${d.pos[n-1]}`})),on:n=>{flip(n)}});
 const svg=MH.node(l,`<svg class="scene" viewBox="0 0 350 258" role="img" aria-label="دارة كهربائية: مولد وبادلة وناقل أومي و${rc?'مكثفة':'وشيعة'}"></svg>`),cap=MH.node(l,'<p class="cap" role="status"></p>');svg.onclick=e=>{if(e.target.closest('[data-k]'))flip(3-S.pos)};
 const qs=MH.seg(r,{label:'المقدار المرسوم',value:S.q,options:Object.keys(d.q).map(q=>({v:q,label:m(name(S.k,q,sub))})),on:q=>{S.q=q;paint()}});qs.el.classList.add('qs');
 const gb=MH.node(r,'<div class="graph"></div>'),pl=MH.plot(gb,{label:'منحنى المقدار المختار بدلالة الزمن'}),sp=MH.node(gb,'<p class="soft"></p>');
 const seek=t=>{loop.stop();S.t=Math.max(0,Math.min(S.win,t));S.seen=Math.max(S.seen,S.t);S.ran=true;paint()};
 const pt=e=>{if(!g)return;const x=(e.clientX-pl.svg.getBoundingClientRect().left-g.L)/(g.W-g.L-g.R);seek(x*S.win)};pl.svg.onpointerdown=e=>{pl.svg.setPointerCapture(e.pointerId);pt(e)};pl.svg.onpointermove=e=>{if(e.buttons)pt(e)};
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(S.t>=S.win)S.t=S.seen=0;loop.start()}paint()},reset(){loop.stop();S.t=S.seen=0;S.fr=S.pos===1?0:1;laws();grow();paint()},scrub:x=>seek(x*S.win)});
 const out=MH.strip(a),lb=MH.node(a,'<div></div>'),tools=MH.tools(a);
 const laws=()=>{lb.innerHTML='';MH.laws(lb,lawList())};laws();
 const hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;sync();paint()}}),keep=MH.button(tools,{label:'',on(){S.hold=S.hold?null:{p:{...S.p},pos:S.pos,fr:S.fr};grow();paint()}});
 MH.button(tools,{label:'ملاءمة السلّم',on(){const end=S.t>=S.win,all=S.seen>=S.win;S.win=0;S.ax={};S.ran=S.t>0;grow();S.t=end?S.win:Math.min(S.t,S.win);S.seen=all?S.win:Math.min(S.seen,S.win);paint()}});
 // right column
 modes(c,api);MH.line(c,'المقدار الذي يُحسب');
 MH.seg(c,{label:'المقدار المحسوب',value:S.ask,options:[{v:'T',label:'ثابت الزمن '+m('τ')},{v:'x',label:(rc?'السعة ':'الذاتية ')+m(d.x)}],on:k=>{S.ask=k;locks();change()}});
 const nt=document.createElement('p');nt.className='no';nt.setAttribute('role','status');
 const field=(box,k,[s,label,min,max,step,mul,unit,dec,lo,hi],get,put)=>{const o={label,sym:s,unit,min,max,step,dec,lo,hi,color:k==='T'?C.tau:C.k,value:get()/mul};let raw=null;o.dec=need(o.value,dec);
  // Enter is followed by a second change event with the same value: ignore it, so that a note stays readable
  o.on=v=>{if(raw===null&&Math.abs(v*mul-get())<=1e-9*Math.abs(get()))return;const cut=raw!==null&&(raw<lo||raw>hi);raw=null;put(v*mul);change();write();if(cut){nt.innerHTML=`المجال: ${m(`${fix(lo,need(lo,0))} – ${fix(hi,0)} ${unit}`)}`;nt.hidden=false}};
  const f=MH.field(box,o),t=f.el.querySelector('input');t.addEventListener('input',()=>{raw=MH.num(t.value)});f.el.querySelector('[type=range]').addEventListener('input',()=>{raw=null});
  const write=()=>{const v=get()/mul;o.dec=need(v,dec);f.set(v);t.value=t.readOnly&&S.hide?'؟':fix(v,o.dec)};F[k]={...f,write,typing:()=>document.activeElement===t&&!t.readOnly}};
 for(const x of d.f)field(c,x[0],x,()=>S.p[x[0]],v=>{S.p[x[0]]=v});
 const tb=MH.node(c,'<div></div>');field(tb,'T',d.T,()=>S.T,v=>{S.T=v});c.append(nt);
 const sh=MH.show(c,[['i','التيار '+m('i'),C.i],['car',rc?'الشحنات':'الحقل المغناطيسي',rc?C.k:C.tau],['tan','المماس عند '+m('t = 0'),C.tau],['asy','الخط المقارب',C.k],['t63','',C.tau],['u','التوترات',C.u]],S.on,()=>paint()),lab63=sh.children[5].lastElementChild;
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>');
 // always compared with the same reference: the fixed case if there is one, otherwise the present values
 const twice=k=>()=>{const p={...(S.hold?S.hold.p:S.p)},fr=S.pos===1?0:1,x=def(S.k,k);S.hold={p,pos:S.pos,fr};S.p={...p,[k]:Math.min(x[9]*x[5],2*p[k])};S.ask='T';S.fr=fr;S.t=S.seen=0;api.refresh()};
 for(const k of['R',d.x,'E'])MH.button(cs,{label:`${m(k)} ${k==='E'?'مضاعف':'مضاعفة'}`,on:twice(k)});
 MH.button(c,{label:'القيم الأصلية',on(){const on=S.on;S={...fresh(S.k),on};api.refresh()}});
 function locks(){F[d.x].lock(S.ask!=='T');tb.hidden=S.ask==='T'}
 function sync(){for(const k in F)if(!F[k].typing())F[k].write()}
 function change(){const w=S.win,end=S.t>=w&&S.t>0,all=S.seen>=w&&S.seen>0;solve();
  // nothing traced yet, nothing to compare: the axes may still follow the typed values
  if(!S.ran&&!S.hold){S.win=0;S.ax={}}grow();if(end)S.t=S.win;if(all)S.seen=S.win;sync();nt.hidden=!note;nt.innerHTML=note;paint()}
 // one window lasts 8 s on screen, or its real duration when that is comfortable
 const rate=()=>S.win>=5&&S.win<=10?1:S.win/8;
 const loop=api.loop(dt=>{S.t=Math.min(S.win,S.t+dt*rate());S.seen=Math.max(S.seen,S.t);S.ran=true;const i0=S.p.E/(S.p.R+(S.p.r||0));dash-=95*dt*Math.max(-1,Math.min(1,val(S,S.t).i/i0));const end=S.t>=S.win;if(end)loop.stop();paint();return!end});
 function caption(){const on=S.pos===1,late=S.t>4.5*tau(S.k,S.p);
  if(S.t===0){if(S.fr>0&&S.fr<1)return`انطلقنا من ${m(rc?`${sub('U','0')} = ${Q(show('uC',val(S,0).uC))}`:`${sub('I','1')} = ${Q(show('i',val(S,0).i))}`)}`;return on?rc?'المكثفة فارغة، والبادلة في الوضع '+m(1):'لا يوجد تيار، والبادلة في الوضع '+m(1):rc?'انطلقنا من مكثفة مشحونة':'انطلقنا من النظام الدائم'}
  return rc?on?late?'انتهى الشحن عمليا':'يزداد التوتر وتتناقص شدة التيار':late?'انتهى التفريغ عمليا':`تتفرغ المكثفة: التيار عكس جهة الشحن، لذلك ${m('i &lt; 0')}`:on?late?'بلغنا النظام الدائم: شدة التيار ثابتة':'الوشيعة تؤخر تأسيس التيار':late?'انعدم التيار عمليا':'الوشيعة تؤخر انقطاع التيار'}
 function paint(){circuit(svg,dash);g=graph(pl,loop.on);const v=val(S,S.t),[ut,ct]=unitT(S.win),R=k=>[d.q[k][3],name(S.k,k,sub),Q(show(k,v[k]))],three=rc?['uC','uR','i']:['i','uR','ub'];if(!three.includes(S.q))three[rc?1:2]=S.q;
  out.set([...three.map(R),[C.tau,'τ',S.ask==='T'?Q(showTau(S.T)):showTau(S.T)]]);
  tr.set({on:loop.on,end:S.t>=S.win,frac:S.t/S.win,text:`t = ${fix(S.t*ct,Math.max(0,2-Math.floor(Math.log10(S.win*ct)+1e-9)))} ${ut}`});
  const x=rate();sp.innerHTML=x===1?'بالزمن الحقيقي':x<1?`عرض بطيء ${m('×'+MH.sig(1/x,3))}`:`عرض سريع ${m('×'+MH.sig(x,3))}`;
  const t=caption();if(cap.innerHTML!==t)cap.innerHTML=t;const w=S.q==='W',dn=val(S,1e12)[S.q]===0;lab63.innerHTML=`${m('τ')} و ${m(dn?'37 %':'63 %')}`;
  // the energy is not a simple exponential: no τ to read on its curve
  for(const j of[3,5]){sh.children[j].classList.toggle('off',w);sh.children[j].firstElementChild.disabled=w}
  hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.hold?'احذف المقارنة':'ثبّت للمقارنة'}
 locks();change();const ro=new ResizeObserver(()=>{g=graph(pl,loop.on)});ro.observe(pl.svg);return()=>{ro.disconnect();pl.destroy()}}

function eqs(el,api){const h=MH.node(el,'<div style="max-width:22rem;margin-bottom:18px"></div>');modes(h,api);const c=(k,s)=>`<span style="color:${k}">${s}</span>`,e=c(C.u,sub('u','C')),uR=c(C.uR,sub('u','R')),ub=c(C.u,sub('u','b')),i=c(C.i,'i'),t=c(C.tau,'τ'),I0=sub('I','0'),x='e<sup>−t/τ</sup>';
 if(S.k==='RC')MH.equations(el,[{title:'المعادلة التفاضلية أثناء الشحن',eq:`${frac('d'+e,'dt')} + ${frac('1','R·C')}·${e} = ${frac('E','R·C')}`,note:`من قانون جمع التوترات ${m(`E = ${uR} + ${e}`)} مع ${m(`${i} = C·${frac('d'+e,'dt')}`)}`},{title:'حلها',eq:`${e} = E·(1 − ${x})`,note:`القيمة النهائية تساوي ${m('E')}.`},{title:'أثناء التفريغ',eq:`${frac('d'+e,'dt')} + ${frac('1','R·C')}·${e} = 0 <br> ${e} = E·${x}`,note:'التيار يعكس جهته.'},{title:'ثابت الزمن',eq:`${t} = R·C`,note:`وحدته الثانية. بعد ${m('5τ')} ينتهي الشحن عمليا.`},{title:'الطاقة المخزنة',eq:`${c(C.W,sub('E','C'))} = ${frac('1','2')}·C·${e}<sup>2</sup>`}]);
 else MH.equations(el,[{title:'المعادلة التفاضلية عند تأسيس التيار',eq:`${frac('d'+i,'dt')} + ${frac('R + r','L')}·${i} = ${frac('E','L')}`,note:`من قانون جمع التوترات ${m(`E = ${uR} + ${ub}`)} مع ${m(`${ub} = L·${frac('d'+i,'dt')} + r·${i}`)}`},{title:'حلها',eq:`${i} = ${I0}·(1 − ${x})`,note:`مع ${m(`${I0} = E/(R + r)`)}.`},{title:'عند انقطاع التيار',eq:`${frac('d'+i,'dt')} + ${frac('R + r','L')}·${i} = 0 <br> ${i} = ${I0}·${x}`,note:'التيار يحافظ على جهته.'},{title:'ثابت الزمن',eq:`${t} = ${frac('L','R + r')}`,note:'وحدته الثانية.'},{title:'الطاقة المخزنة',eq:`${c(C.W,sub('E','b'))} = ${frac('1','2')}·L·${i}<sup>2</sup>`}])}

MH.add({id:'rc',title:'المكثفة والوشيعة',physics:{tau,calc,compFor},pages:[{id:'lab',label:'التجربة',render:lab},{id:'eq',label:'المعادلات',render:eqs}]});
