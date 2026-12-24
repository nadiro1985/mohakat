// السقوط في مائع: one-screen bench (lab), Newton tube (free), laws (eq). Structure of sims/orbit_lab.js.
const {m,sub,frac,fix,sig,svgSym}=MH;
// ---------- physics (SI, axis Oz pointing down, ball released from rest) ----------
// c = [k/r for f = k·v, k/r² for f = k·v²] ; cap = greatest depth shown. In air f = k·v would give a limit speed of 1000 m/s: not offered.
const g=9.8,FL={gly:{n:'غليسيرين',rho:1260,cap:5,law:1,c:[26,2600]},wat:{n:'ماء',rho:1000,cap:10,law:2,c:[14,700]},air:{n:'هواء',rho:1.2,cap:50,law:2,c:[.032,.85]}};
const MT={st:{n:'فولاذ',rho:7800,c:'var(--soft)'},gl:{n:'زجاج',rho:2500,c:'var(--bg)'},ps:{n:'بوليستيرين',rho:30,c:'var(--paper)'}};
// motion of a body {M mass, Pi buoyancy, k, law 1|2}: exact solutions
function body({M,Pi=0,k,law}){const P=M*g,F=P-Pi,a0=F/M,vl=k?(law===1?F/k:Math.sqrt(F/k)):Infinity;return{M,P,Pi,F,k,law,a0,vl,tau:k?vl/a0:Infinity}}
function at(b,t){let v,z;if(!b.k){v=b.a0*t;z=b.a0*t*t/2}else{const x=t/b.tau;if(b.law===1){v=-b.vl*Math.expm1(-x);z=b.vl*(t+b.tau*Math.expm1(-x))}else{v=b.vl*Math.tanh(x);z=b.vl*b.tau*(x+Math.log1p(Math.exp(-2*x))-Math.LN2)}}
 const f=b.k?(b.law===1?b.k*v:b.k*v*v):0;return{t,v,z:Math.max(0,z),f,a:(b.F-f)/b.M}}
function hit(b,H){let lo=0,hi=1;while(at(b,hi).z<H)hi*=2;for(let i=0;i<60;i++){const c=(lo+hi)/2;at(b,c).z<H?lo=c:hi=c}return hi}
// model value of k: grows with the radius; x = factor set when the teacher types his own k
const kOf=p=>+(FL[p.fl].c[p.law-1]*(p.law===1?p.r:p.r*p.r)*(p.x??1)).toPrecision(4);
const ball=p=>{const V=4/3*Math.PI*p.r**3;return body({M:MT[p.mt].rho*V,Pi:FL[p.fl].rho*V*g,k:p.k??kOf(p),law:p.law})};
const floats=p=>MT[p.mt].rho<=FL[p.fl].rho;
const up=x=>{const k=10**Math.floor(Math.log10(x)+1e-9);return+([1,1.5,2,3,4,5,6,8,10].find(q=>q*k>=x*.9999)*k).toPrecision(3)};
// time window and depth that show the whole motion of the given balls; never smaller than the ones already on screen
function frame(ps,win=0,H=0){const bs=ps.map(ball),cap=Math.max(...ps.map(p=>FL[p.fl].cap)),depth=w=>Math.min(cap,Math.max(.1,up(Math.max(...bs.map(b=>at(b,w).z)))));
 let w=up(Math.max(...bs.map(b=>Math.max(6*b.tau,hit(b,.1)))));const last=Math.max(...bs.map(b=>hit(b,depth(w))));if(last<w)w=up(last);win=Math.max(win,w);H=Math.max(H,depth(win));
 return{win,H,ends:bs.map(b=>Math.min(win,hit(b,H)))}}

const C={P:'var(--red)',Pi:'var(--violet)',f:'var(--brown)',v:'var(--pen)',a:'var(--leaf)',z:'var(--ink)',t:'var(--ink)',old:'var(--soft)',air:'var(--amber)'};
const col=(c,s)=>`<span style="color:${c}">${s}</span>`,vl=sub('v','lim'),a0=sub('a','0'),rf=sub('ρ','f'),rs=sub('ρ','s'),TT=l=>l===1?'τ':'τ′';
const root=s=>`<span style="white-space:nowrap;display:inline-block;position:relative;vertical-align:middle;padding-left:.8em"><svg viewBox="0 0 10 40" preserveAspectRatio="none" style="position:absolute;left:0;top:0;width:.8em;height:100%" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M0 25L2.5 22L5.5 39L10 .7"/></svg><span style="display:inline-block;border-top:1.5px solid;padding:0 2px">${s}</span></span>`;
const em=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)/16;
const vn=MH.vname;
// screen seconds are longer (or shorter) than real ones so that a run lasts about 6 s
const rate=(w,slow)=>(w>12?Math.round(w/8):1/Math.max(1,Math.round(6/w)))/(slow?4:1);
const rateTxt=r=>r===1?'بالزمن الحقيقي':r<1?`عرض بطيء ${m('×'+fix(1/r,0))}`:`عرض سريع ${m('×'+sig(r,3))}`;

// ---------- lab ----------
// k is typed in kg/s or kg/m; in air it is so small that the field counts in 10⁻⁵ kg/m
const KF=p=>p.fl==='air'?{u:1e-5,unit:'10<sup>−5</sup> kg/m',min:1,max:50,step:.1,dec:1,lo:.1,hi:1000}:{u:1,unit:p.law===1?'kg/s':'kg/m',min:.05,max:1,step:.01,dec:3,lo:.005,hi:10,...(p.law===2?{min:.01,max:1.1}:{})};
const VF={gly:{min:.05,max:5,step:.01,lo:.01,hi:10},wat:{min:.1,max:10,step:.05,lo:.02,hi:20},air:{min:1,max:100,step:.5,lo:.5,hi:200}};
const base=()=>({fl:'gly',mt:'st',r:.01,law:1,x:1,k:.26,vl:1,ask:'v',t:0,keep:null,last:'',q:'v',win:0,H:0,y:{v:0,a:0,z:0},hide:false,slow:false,dots:false,on:{P:true,Pi:false,f:false,v:true,lim:false,tan:false}});
let S=base();
const QT={v:'v (m/s)',a:'a (m/s²)',z:'z (m)'},vd=v=>v>=20?1:v>=.2?2:MH.dig(v,3);
function solve(){const u=KF(S);if(S.ask==='v')S.k=+(+(kOf(S)/u.u).toFixed(u.dec)*u.u).toPrecision(6)||kOf(S);else{S.k=1;S.k=ball(S).F/S.vl**S.law}return ball(S)}
const refit=()=>{S.win=S.H=0;S.y={v:0,a:0,z:0}};

function draw(svg,F,B,s){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const fz=em(),big=W>375*fz,Qm=v=>S.hide?'؟':v,liq=S.fl!=='air';
 const ax=44*fz,tx=ax+9,tw=Math.max(90,Math.min(138,W*.335)),zx=tx+tw+(big?18:12),zw=W-zx-2,Y0=46,YB=H-72,Y=z=>Y0+(YB-Y0)*z/S.H,cm=S.H<1,st=MH.nice(S.H/5),R=9+Math.min(5,S.r*250),bx=tx+tw-26,y=Y(s.z),same=S.keep&&S.keep.fl===S.fl,mat=MT[S.mt].c;
 let o=`<rect width="${W}" height="${H}" fill="var(--paper)"/><path d="M${tx} ${Y0-20}h${tw}V${H-10}a6 6 0 0 1-6 6h${12-tw}a6 6 0 0 1-6-6z" fill="${liq&&S.fl==='gly'?'var(--peach)':'var(--sky)'}" opacity="${{gly:.45,wat:.75,air:.3}[S.fl]}"/>`+(liq?`<path d="M${tx} ${Y0-20}h${tw}" stroke="var(--pen)" stroke-width="2.5"/>`:'')
 +`<path d="M${tx} 8V${H-10}a6 6 0 0 0 6 6h${tw-12}a6 6 0 0 0 6-6V8" fill="none" stroke="var(--ink)" stroke-width="3"/>`+MH.arrow(ax,Y0,ax,H-26,{color:'var(--ink)',width:2})+`<text x="${ax+2}" y="${H-8}" text-anchor="end" style="font-weight:600">z (${cm?'cm':'m'})</text>`;
 for(let i=0;i*st<=S.H*1.001;i++)o+=`<path d="M${ax-5} ${Y(i*st)}h10" stroke="var(--ink)" stroke-width="2"/><text x="${ax-9}" y="${Y(i*st)+5}" text-anchor="end">${sig(i*st*(cm?100:1))}</text>`;
 if(S.dots){const dt=MH.nice(S.win/10);for(let i=0;i*dt<=s.t+1e-9;i++)o+=`<circle cx="${bx}" cy="${Y(at(B,i*dt).z)}" r="${R}" fill="var(--paper)" fill-opacity=".5" stroke="var(--ink)" stroke-width="1.5"/>`}
 if(same){const b=ball(S.keep),kr=9+Math.min(5,S.keep.r*250);o+=`<circle cx="${tx+26}" cy="${Y(at(b,Math.min(s.t,F.ends[1])).z)}" r="${kr}" fill="var(--paper)" stroke="var(--soft)" stroke-width="2.5" stroke-dasharray="3 3"/>`}
 else if(y-Y0>16){const w=tw>125*fz,dx=tx+(w?42:22),len=y-Y0,txt=w?Qm(cm?fix(s.z*100,1)+' cm':fix(s.z,2)+' m'):'z';o+=`<path d="M${dx-8} ${Y0}H${bx}" stroke="var(--ink)" stroke-dasharray="3 4"/>`+MH.dim(dx,Y0,dx,y,'',C.z)+(len>60?MH.plate(dx,(Y0+y)/2+6,txt,C.z):'')}
 // the same ball, magnified, with its forces: every arrow to the scale of the small bar (on a phone only the bar carries the unit)
 const cx=zx+zw/2,cy=H*.47,Rz=19+Math.min(11,S.r*450),kf=H*.27/B.P,mN=B.P<.05,un=mN?1e3:1,dc=zw<118*fz||mN&&B.P>=1e-3?2:3,val=x=>`${Qm(x>0&&x*un<.5*10**-dc?'≈ 0':fix(x*un,dc))}${zw<178*fz?'':mN?' mN':' N'}`;
 o+=`<path d="M${bx+7} ${y-R}L${zx} 6M${bx+7} ${y+R}L${zx} ${H-5}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="4 5"/><rect x="${zx}" y="2" width="${zw}" height="${H-4}" rx="8" fill="var(--paper)" stroke="var(--soft)" stroke-width="2"/>`;
 o+=`<circle cx="${bx}" cy="${y}" r="${R}" fill="${mat}" stroke="var(--ink)" stroke-width="2.5"/>`;
 if(S.on.v&&s.v>0){const L=42*s.v/S.vm;o+=MH.arrow(bx,y,bx,y+L,{color:C.v,width:4});if(L>9)o+=MH.tag(tx+tw-7,y+Math.max(L,R)+19,`v = ${Qm(fix(s.v,vd(B.vl)))}`,C.v,'end')}
 o+=`<circle cx="${cx}" cy="${cy}" r="${Rz}" fill="${mat}" fill-opacity=".22" stroke="var(--ink)" stroke-width="3"/>`;
 const two=(x,yy,n,v,c,an)=>vn(x,yy,n,c,an)+MH.tag(x,yy+20*fz,v,c,an),top=cy-Rz-26*fz;
 if(S.on.P)o+=MH.arrow(cx,cy,cx,cy+kf*B.P,{color:C.P,width:5})+two(cx+15,cy+kf*B.P-12,'P',val(B.P),C.P,'start');
 if(S.on.Pi)o+=MH.arrow(cx-9,cy,cx-9,cy-kf*B.Pi,{color:C.Pi,width:5})+two(cx-19,Math.min(top,cy-kf*B.Pi+12),'Π',val(B.Pi),C.Pi,'end');
 if(S.on.f)o+=MH.arrow(cx+9,cy,cx+9,cy-kf*s.f,{color:C.f,width:5})+two(cx+19,Math.min(top,cy-kf*s.f+12),'f',val(s.f),C.f,'start');
 o+=`<circle cx="${cx}" cy="${cy}" r="3.5" fill="var(--ink)"/>`;
 const e=s.v/B.vl,msg=s.t<=0?'':e>.99?'النظام الدائم':s.t>=F.ends[0]-1e-9?'لم تبلغ سرعتها الحدية':'النظام الانتقالي';o+=`<text x="${cx}" y="26" text-anchor="middle" style="font-weight:600">${msg}</text>`;
 const L=MH.nice(B.P/4);o+=`<path d="M${zx+12} ${H-22}v8m0-4h${kf*L}m0-4v8" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="${zx+19+kf*L}" y="${H-13}">${sig(L*un)} ${mN?'mN':'N'}</text><text x="${zx+11}" y="${H-32}">m = ${sig(B.M*1e3)} g</text>`;
 svg.innerHTML=o}

function lab(el,api){const{ctl:c,main:a}=MH.bench(el);let B,F,h=null;
 const duo=MH.node(a,'<div class="duo"></div>'),svg=MH.node(duo,'<svg class="scene" role="img" aria-label="كرية تسقط في أنبوب مدرّج، وبجانبها الكرية مكبّرة مع أشعة القوى"></svg>'),gb=MH.node(duo,'<div class="graph"></div>');
 const gt=MH.node(gb,'<div class="row"></div>'),gq=MH.seg(gt,{label:'المقدار المرسوم',wrap:1,value:S.q,options:['v','a','z'].map(q=>({v:q,label:m(q+'(t)')})),on:q=>{S.q=q;paint()}}),sp=MH.node(gt,'<span class="soft"></span>'),pl=MH.plot(gb,{label:'منحنى المقدار المختار بدلالة الزمن'});
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(S.t>=F.ends[0])S.t=0;loop.start()}paint()},reset(){loop.stop();S.t=0;paint()},scrub(x){loop.stop();S.t=F.ends[0]*x;paint()}});
 const out=MH.strip(a);out.el.classList.add('five');const eq=MH.node(a,'<div></div>'),tools=MH.tools(a);
 const hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;sync();paint()}}),keep=MH.button(tools,{label:'',on(){S.keep=S.keep?null:snap();S.last='';fit();paint()}});
 MH.toggle(tools,{label:'بطيء',value:S.slow,on:v=>{S.slow=v;paint()}});const dots=MH.toggle(tools,{label:'',value:S.dots,on:v=>{S.dots=v;paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){refit();fit();S.t=Math.min(S.t,F.ends[0]);paint()}});
 const snap=()=>({fl:S.fl,mt:S.mt,r:S.r,law:S.law,x:S.x,k:S.k});
 // ---- controls
 const opt=o=>Object.keys(o).map(v=>({v,label:o[v].n}));
 MH.seg(c,{label:'المائع',value:S.fl,options:opt(FL),on:v=>{S.fl=v;S.law=FL[v].law;if(floats(S))S.mt='st';model()}});
 const mt=MH.seg(c,{label:'مادة الكرية',value:S.mt,options:opt(MT),on:v=>{if(!S.keep&&(v==='ps'||S.mt==='ps'))refit();S.mt=v;change()}}),lw=MH.seg(c,{label:'عبارة قوة الاحتكاك',value:S.law,options:[{v:1,label:m('f = k·v')},{v:2,label:m('f = k·v<sup>2</sup>')}],on:v=>{S.law=v;model()}});
 MH.line(c,'المقدار الذي يُحسب');MH.seg(c,{label:'المقدار المحسوب',value:S.ask,options:[{v:'v',label:'السرعة الحدية'},{v:'k',label:'معامل الاحتكاك'}],on:k=>{if(k==='k')S.vl=+B.vl.toFixed(2)||.01;else S.x=S.k/kOf({...S,x:1});S.ask=k;fields();change()}});
 const Fr=MH.exactField(c,{label:'نصف القطر',sym:'r',unit:'cm',min:.5,max:2,step:.1,dec:1,lo:.2,hi:3,value:S.r*100,color:'var(--ink)',on:v=>{S.r=+(v/100).toFixed(5);change()}}),fb=MH.node(c,'<div class="col"></div>');let Fk,Fv;
 MH.show(c,[['P','الثقل '+m('P'),C.P],['Pi','دافعة أرخميدس '+m('Π'),C.Pi],['f','الاحتكاك '+m('f'),C.f],['v','السرعة '+m('v'),C.v],['lim','الخط المقارب '+m(vl),C.v],['tan','المماس و '+m('τ'),C.t]],S.on,k=>{if((k==='lim'||k==='tan')&&S.on[k]){S.q='v';gq.set('v')}paint()});
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>');
 // one parameter changed, the previous case stays in grey; pressing twice does not double twice
 const go=(id,f)=>()=>{loop.stop();if(S.last!==id){S.keep=snap();if(S.ask==='k'){S.x=S.k/kOf({...S,x:1});S.ask='v'}f();S.last=id}S.t=0;S.q='v';api.refresh()};
 MH.button(cs,{label:m('k')+' مضاعف',on:go('k',()=>{S.x*=2})});MH.button(cs,{label:'كرية أكبر '+m('×1,5'),on:go('r',()=>{S.r=+Math.min(.03,S.r*1.5).toFixed(5)})});
 MH.button(c,{label:'القيم الأصلية',on(){S=base();api.refresh()}});
 function fields(){fb.innerHTML='';const u=KF(S),kv=S.ask==='k';Fk=MH.exactField(fb,{...u,label:'معامل الاحتكاك',sym:'k',value:S.k/u.u,color:C.f,on:v=>{S.x=v*u.u/kOf({...S,x:1});change()}});Fk.lock(kv);
  Fv=kv?MH.exactField(fb,{...VF[S.fl],dec:2,label:'السرعة الحدية',sym:vl,unit:'m/s',value:S.vl,color:C.v,on:v=>{S.vl=v;change()}}):null}
 function sync(){const u=KF(S);Fr.set(S.r*100);Fk.set(S.k/u.u);if(S.hide&&S.ask==='k')Fk.el.querySelector('input').value='؟';Fv&&Fv.set(S.vl);mt.set(S.mt);lw.set(S.law);[...mt.el.children].forEach((b,i)=>{b.disabled=floats({fl:S.fl,mt:Object.keys(MT)[i]});b.title=b.disabled?'تطفو في هذا المائع':''});const b=lw.el.firstElementChild;b.disabled=S.fl==='air';b.title=b.disabled?'لا تناسب السقوط في الهواء':''}
 // new fluid or new law: k takes its model value and the scales start afresh
 function model(){S.x=1;S.ask==='k'&&(S.k=kOf(S),S.vl=+ball(S).vl.toFixed(2)||.01);refit();fields();change()}
 function fit(){const ps=[S,...(S.keep?[S.keep]:[])];h=S.keep&&ball(S.keep);F=frame(ps,S.win,S.H);S.win=F.win;S.H=F.H;const bs=[B,...(h?[h]:[])];S.vm=0;bs.forEach((b,i)=>{const e=at(b,F.ends[i]);S.y.v=Math.max(S.y.v,e.v);S.y.z=Math.max(S.y.z,e.z);S.y.a=Math.max(S.y.a,b.a0)});S.vm=S.y.v}
 function change(){const ready=S.t===0,run=loop.on;S.last='';B=solve();fit();S.t=run?Math.min(S.t,F.ends[0]):ready?0:F.ends[0];laws();sync();paint()}
 function laws(){eq.innerHTML='';const one=S.law===1;MH.laws(eq,[['var(--ink)',`${col(C.P,'P')} − ${col(C.Pi,'Π')} − ${col(C.f,'f')} = ${col(C.a,'m·a')}`],[C.Pi,`Π = ${rf}·V·g`],[C.f,`f = k·v${one?'':'<sup>2</sup>'}`],[C.v,one?`${vl} = (P − Π)/k`:`${vl} = ${root('(P − Π)/k')}`],[C.t,one?'τ = m/k':`τ′ = ${vl}/${a0}`]])}
 const loop=api.loop(dt=>{S.t=Math.min(F.ends[0],S.t+dt*rate(S.win,S.slow));const end=S.t>=F.ends[0];if(end)loop.stop();paint();return!end});
 function curve(){const q=S.q,v=q==='v',it=[],f=t=>at(B,t)[q],T=TT(S.law),lim=v&&S.on.lim,tan=v&&S.on.tan,Qm=x=>S.hide?'؟':x,d=vd(B.vl);
  const x1=Math.max(S.win,tan?B.tau*1.15:0),y1=Math.max(S.y[q]*(v?1.15:1.02),lim||tan?B.vl*1.15:0);pl.axes({x1,y1,xl:'t (s)',yl:QT[q]});
  if(h){const e=F.ends[1],old=h,y=at(old,e)[q];it.push({f:t=>at(old,t)[q],to:e,color:C.old,dash:'3 6',width:2.6});if(v&&!S.hide)it.push({text:fix(y,vd(y)),x:e,y,dx:-4,dy:y<at(B,Math.min(e,F.ends[0])).v?20:-9,anchor:'end',color:C.old})}
  if(lim)it.push({h:B.vl,color:C.v,dash:'9 5'},{text:`${svgSym('v','lim')} = ${S.ask==='k'?MH.giv(B.vl,d):Qm(fix(B.vl,d))}`,x:tan&&B.tau>x1*.6?0:x1,y:B.vl,dx:tan&&B.tau>x1*.6?6:-4,dy:h&&S.q==='v'&&(z=>z>0&&z<.13)((at(h,F.ends[1]).v-B.vl)/y1)?19:-9,anchor:tan&&B.tau>x1*.6?'start':'end',color:C.v});
  if(tan)it.push({pts:[[0,0],[B.tau*1.12,B.vl*1.12]],color:C.t,width:2},{v:B.tau,top:B.vl,color:C.t,dash:'4 4'},{dots:[[B.tau,B.vl]],color:C.t},{text:`${T} = ${Qm(sig(B.tau).replace(/<sup>(.*)<\/sup>/,'<tspan dy="-6" font-size=".75em">$1</tspan><tspan dy="6">&#8203;</tspan>'))} s`,x:B.tau,y:0,dx:B.tau>x1*.6?-8:8,dy:-10,anchor:B.tau>x1*.6?'end':'start',color:C.t});
  it.push({f,to:S.t,color:C[q]},{dots:[[S.t,f(S.t)]],color:C[q],r:6});pl.draw(it)}
 function paint(){const s=at(B,S.t),Qm=v=>S.hide?'؟':v,end=S.t>=F.ends[0],d=vd(B.vl);draw(svg,F,B,s);curve();
  out.set([[C.z,'z',S.H<1?Qm(fix(s.z*100,1))+' cm':Qm(fix(s.z,2))+' m'],[C.v,'v',Qm(fix(s.v,d))+' m/s'],[C.a,'a',Qm(fix(s.a,2))+' m/s²'],[C.v,vl,(S.ask==='k'?MH.giv(B.vl,d):Qm(fix(B.vl,d)))+' m/s'],[C.t,TT(S.law),Qm(sig(B.tau))+' s']]);
  tr.set({on:loop.on,end,frac:S.t/F.ends[0],text:`t = ${fix(S.t,S.win<.5?3:2)} s`});sp.innerHTML=rateTxt(rate(S.win,S.slow));hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.keep?'احذف المقارنة':'ثبّت للمقارنة';dots.el.innerHTML=S.dots?`مواضع كل ${m(sig(MH.nice(S.win/10))+' s')}`:'مواضع متعاقبة'}
 {const last=S.last;fields();change();S.last=last}const ro=new ResizeObserver(()=>draw(svg,F,B,at(B,S.t)));ro.observe(svg);return()=>{ro.disconnect();pl.destroy()}}

// ---------- free fall: Newton tube ----------
// feather: typical values, buoyancy neglected, k chosen for a limit speed of 1.2 m/s
// buoyancy of the air is neglected for all the bodies of this page, so that P − f = m·a is exact
const dry=mt=>body({...ball({fl:'air',mt,r:.01,law:2}),Pi:0});
const LIGHT={fe:{n:'ريشة',b:body({M:1e-4,k:6.8e-4,law:2})},ps:{n:'كرية بوليستيرين',b:dry('ps')}},STEEL=dry('st'),FREE=body({M:1,k:0});
const nbase=()=>({h:2,o:'fe',t:0,win:0,vm:0,hide:false,slow:false,on:{time:true,F:false,dots:false,g:false}});let N=nbase();
function thing(o,x,y){return o==='fe'?`<g transform="translate(${x} ${y})"><path d="M-3 12C-14 0-8-16 5-20C12-8 9 6-3 12z" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.2"/><path d="M-6 18L3-12M-1 4l-6-5M1-3l-6-6M0 3l7-4M2-4l6-4" fill="none" stroke="var(--ink)" stroke-width="1.8"/></g>`:`<circle cx="${x}" cy="${y}" r="12" fill="${MT[o].c}" stroke="var(--ink)" stroke-width="2.5"/>`}
function tubes(svg,E){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const fz=em(),big=W>375*fz,L=big?104*fz:40,gap=big?26:14,w=Math.min(230,(W-L-gap-8)/2),x0=L+(W-L-8-2*w-gap)/2,T=34,Bt=H-(30*fz),Y0=T+30,Y1=Bt-18,Y=z=>Y0+(Y1-Y0)*z/N.h,Qm=v=>N.hide?'؟':v;let o=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`;
 for(const[i,n,f]of[[0,'فراغ','none'],[1,'هواء','var(--sky)']]){const x=x0+i*(w+gap);o+=`<rect x="${x}" y="${T}" width="${w}" height="${Bt-T}" rx="10" fill="${f}" fill-opacity=".5" stroke="var(--ink)" stroke-width="3"/><text x="${x+w/2}" y="23" text-anchor="middle" style="font-weight:600;font-size:1.1rem">${n}</text>`}
 const hx=x0-(big?54*fz:20);o+=`<path d="M${hx-9} ${Y0}H${x0-4}M${hx-9} ${Y1}H${x0-4}" stroke="var(--ink)" stroke-dasharray="3 4"/>`+MH.dim(hx,Y0,hx,Y1,'',C.z)+MH.plate(hx,(Y0+Y1)/2+6,big?`h = ${MH.giv(N.h,1)} m`:'h',C.z);
 const ds=MH.nice(E[0].T/6);
 E.forEach((e,i)=>{const x=x0+(i>1)*(w+gap)+w*(i%2?.72:.28),s=at(e.b,Math.min(N.t,e.T)),y=Y(Math.min(N.h,s.z)),land=N.t>=e.T-1e-9;
  if(N.on.dots)for(let j=0;j*ds<=Math.min(N.t,e.T)+1e-9;j++)o+=`<path d="M${x-33} ${Y(at(e.b,j*ds).z)}h12" stroke="var(--ink)" stroke-width="2.5"/>`;
  o+=thing(e.o,x,y);if(N.on.F&&!land){const k=46/e.b.P;o+=MH.arrow(x,y,x,y+46,{color:C.P,width:4})+vn(x+11,y+42,'P',C.P);if(i>1&&k*s.f>=3)o+=MH.arrow(x,y,x,y-k*s.f,{color:C.f,width:4})+(k*s.f>16?vn(x+13,Math.min(y-17,y-k*s.f+10),'f',C.f):'')}
  if(N.on.time&&land)o+=MH.tag(x,H-9,Qm(fix(e.T,2))+(w*.44<56*fz?'':' s'),e.c)});
 svg.innerHTML=o}
function free(el,api){const{ctl:c,main:a}=MH.bench(el);let E,end;
 const duo=MH.node(a,'<div class="duo"></div>'),svg=MH.node(duo,'<svg class="scene" role="img" aria-label="أنبوبان: الأول مفرغ من الهواء والثاني فيه هواء، وفي كل منهما كرية فولاذ وجسم خفيف"></svg>'),gb=MH.node(duo,'<div class="graph"></div>'),key=MH.node(gb,'<div class="row" style="gap:0 14px;justify-content:start"></div>'),pl=MH.plot(gb,{label:'منحنيات السرعة في الفراغ وفي الهواء'});
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(N.t>=end)N.t=0;loop.start()}paint()},reset(){loop.stop();N.t=0;paint()},scrub(x){loop.stop();N.t=end*x;paint()}}),out=MH.strip(a);
 const fl=MH.laws(a,[[C.a,'a = g'],[C.v,'v = g·t'],[C.z,'z = ½·g·t<sup>2</sup>'],['var(--ink)',`${col(C.P,'P')} − ${col(C.f,'f')} = ${col(C.a,'m·a')}`]].map(([k,s],i)=>[k,`<bdi>${s}</bdi> <span class="soft">(${i<3?'الفراغ':'الهواء'})</span>`]));fl.classList.add('four');out.el.classList.add('three');duo.classList.add('tall');
 const tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){N.hide=!N.hide;paint()}});MH.toggle(tools,{label:'بطيء',value:N.slow,on:v=>{N.slow=v;paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){N.win=N.vm=0;setup();paint()}});const sp=MH.node(tools,'<span class="soft"></span>');
 MH.line(c,'الجسم الخفيف');MH.seg(c,{label:'الجسم الخفيف',value:N.o,options:Object.entries(LIGHT).map(([v,x])=>({v,label:x.n})),on:v=>{N.o=v;change()}});
 const Fh=MH.exactField(c,{label:'ارتفاع السقوط',sym:'h',unit:'m',min:.5,max:10,step:.5,dec:1,lo:.2,hi:50,value:N.h,color:C.z,on:v=>{N.h=v;change()}});
 MH.show(c,[['time','مدة السقوط',C.z],['F','أشعة القوى',C.P],['dots','مواضع متعاقبة',C.z],['g','المنحنيات',C.v]],N.on,()=>paint());
 const nt=MH.node(c,'<p class="soft">لكل جسم سلّم خاص لأشعة القوى. نهمل دافعة أرخميدس في الهواء.</p>');MH.button(c,{label:'القيم الأصلية',on(){N=nbase();api.refresh()}});
 const loop=api.loop(dt=>{N.t=Math.min(end,N.t+dt*rate(end,N.slow));const e=N.t>=end;if(e)loop.stop();paint();return!e});
 function setup(){const l=LIGHT[N.o].b;E=[[FREE,'st',C.v],[FREE,N.o,C.v],[STEEL,'st','var(--ink)'],[l,N.o,C.air]].map(([b,o,c])=>({b,o,c,T:hit(b,N.h)}));end=Math.max(...E.map(e=>e.T));N.win=Math.max(N.win,up(end));N.vm=Math.max(N.vm,at(FREE,E[0].T).v);
  key.innerHTML=[[C.v,'','الفراغ'],['var(--ink)','7 5','الفولاذ في الهواء'],[C.air,'',N.o==='fe'?'الريشة في الهواء':'البوليستيرين في الهواء']].map(([c,d,n])=>`<span style="font-size:.9rem;color:${c};font-weight:600"><svg width="26" height="10" aria-hidden="true"><path d="M1 5H25" stroke="${c}" stroke-width="4" stroke-dasharray="${d}"/></svg> ${n}</span>`).join('')}
 function change(){const ready=N.t===0,run=loop.on;setup();N.t=run?Math.min(N.t,end):ready?0:end;Fh.set(N.h);paint()}
 function paint(){const Qm=v=>N.hide?'؟':v,V=e=>Qm(fix(at(e.b,Math.min(N.t,e.T)).v,2))+' m/s',ar=s=>`v <span style="font-size:.88rem">${s}</span>`;gb.hidden=!N.on.g;nt.hidden=!N.on.F;tubes(svg,E);
  out.set([[C.v,ar('في الفراغ'),V(E[0])],['var(--ink)',ar('الفولاذ في الهواء'),V(E[2])],[C.air,ar(N.o==='fe'?'الريشة في الهواء':'البوليستيرين في الهواء'),V(E[3])]]);
  if(N.on.g){pl.axes({x1:N.win,y1:N.vm*1.04,xl:'t (s)',yl:'v (m/s)'});pl.draw([[E[0],'',5],[E[2],'7 5',2.6],[E[3],'',3.4]].flatMap(([e,dash,width])=>{const T=Math.min(N.t,e.T);return[{f:x=>at(e.b,x).v,to:T,color:e.c,dash,width},{dots:[[T,at(e.b,T).v]],color:e.c}]}))}
  tr.set({on:loop.on,end:N.t>=end,frac:N.t/end,text:`t = ${fix(N.t,2)} s`});hide.textContent=N.hide?'أظهر القيم':'أخفِ القيم';sp.innerHTML=rateTxt(rate(end,N.slow))+(N.on.dots?`، الخطوط كل ${m(sig(MH.nice(E[0].T/6))+' s')}`:'')}
 change();const ro=new ResizeObserver(()=>tubes(svg,E));ro.observe(svg);return()=>{ro.disconnect();pl.destroy()}}

// ---------- equations ----------
let EL=1;
const vec=s=>`<span style="position:relative;display:inline-block;min-width:.62em;text-align:center">${s}<svg viewBox="0 0 14 6" style="position:absolute;left:0;top:.12em;width:100%;height:.34em" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M0 3H13M10 .6L13 3L10 5.4"/></svg></span>`;
function eqs(el,api){const h=MH.node(el,'<div style="max-width:22rem;margin-bottom:18px"></div>');MH.seg(h,{label:'عبارة قوة الاحتكاك',value:EL,options:[{v:1,label:m('f = k·v')},{v:2,label:m('f = k·v<sup>2</sup>')}],on:v=>{EL=v;api.refresh()}});
 const l=EL===1,dv=frac('dv','dt'),A=`g·(1 − ${frac(rf,rs)})`,P=col(C.P,'P'),Pi=col(C.Pi,'Π'),f=col(C.f,'f'),V=col(C.v,vl),a=col(C.a,'a');
 MH.equations(el,[{title:'القوى المطبقة على الكرية',eq:`${P} = m·g = ${rs}·V·g <br> ${Pi} = ${rf}·V·g <br> ${f} = k·v${l?'':'<sup>2</sup>'}`,note:`${m(rs)} الكتلة الحجمية للكرية و ${m(rf)} الكتلة الحجمية للمائع. ${l?'هذه العبارة تناسب السرعات الصغيرة.':'هذه العبارة تناسب السرعات الكبيرة.'}`},
 {title:'القانون الثاني لنيوتن',eq:`${col(C.P,vec('P'))} + ${col(C.Pi,vec('Π'))} + ${col(C.f,vec('f'))} = m·${col(C.a,vec('a'))} <br> ${P} − ${Pi} − ${f} = m·${a}`,note:`المحور ${m('Oz')} موجه نحو الأسفل.`},
 {title:'المعادلة التفاضلية للسرعة',eq:l?`${dv} + ${frac('k','m')}·v = ${A}`:`${dv} + ${frac('k','m')}·v<sup>2</sup> = ${A}`,note:`عند ${m('t = 0')} تكون ${m('v = 0')}، إذن ${m(`${a0} = g·(1 − ${rf}/${rs})`)}.`},
 {title:'السرعة الحدية والزمن المميز',eq:l?`${V} = ${frac('P − Π','k')} <br> τ = ${frac('m','k')} <br> v = ${V}·(1 − e<sup>−t/τ</sup>)`:`${V} = ${root(frac('P − Π','k'))} <br> τ′ = ${frac(vl,a0)}`,note:`في النظام الدائم ${m('a = 0')}، أي ${m('P = Π + f')}. ${l?`بعد ${m('5τ')} تبلغ الكرية سرعتها الحدية عمليا.`:''}`},
 {title:'السقوط الحر',eq:`${a} = g <br> ${col(C.v,'v')} = g·t <br> z = ${frac('1','2')}·g·t<sup>2</sup>`,note:`في الفراغ ${m('Π = 0')} و ${m('f = 0')}، والتسارع لا يتعلق بالكتلة ${m('m')}.`}]);
 MH.node(el,`<details style="margin-top:14px"><summary>فرضيات النموذج</summary><p>الجملة هي الكرية، والمرجع سطحي أرضي نعتبره غاليليا. تُترك الكرية دون سرعة ابتدائية في مائع ساكن، و ${m('g = 9,8 m/s²')}. المعامل ${m('k')} ثابت وقيمه تقريبية. نهمل كتلة المائع التي تجرّها الكرية معها وتأثير جدران الأنبوب. قيم الريشة تقريبية: سرعتها الحدية في الهواء حوالي ${m('1,2 m/s')}.</p></details>`)}

MH.add({id:'fall',title:'السقوط في مائع',physics:{g,FL,MT,body,at,hit,kOf,ball,floats,frame,LIGHT,STEEL,FREE},pages:[{id:'lab',label:'التجربة',render:lab},{id:'free',label:'السقوط الحر',render:free},{id:'eq',label:'المعادلات',render:eqs}]});
