// الاهتزازات والتجاوب: pendulum and horizontal spring on one bench, stopwatch page, resonance page
const {m,sub,frac,fix,sig,svgSym}=MH,PI=Math.PI,DEG=PI/180;
const rt=s=>`√<span style="border-top:1.5px solid;padding:0 3px">${s}</span>`,ddt=(a,n)=>frac(n===2?`d<sup>2</sup>${a}`:'d'+a,n===2?'dt<sup>2</sup>':'dt');
const T0=sub('T','0'),N0=sub('N','0'),Nr=sub('N','r'),Xm=sub('X','m'),thm=sub('θ','m');
// ---------- physics (SI) ----------
// spring: m·x'' + h·x' + k·x = 0 ; pendulum: m·l·θ'' + h·l·θ' + m·g·sinθ = 0 ; friction force f = −h·v. Released from rest at x = A (or θ = A).
const w0=(k,p)=>Math.sqrt(k==='pend'?p.g/p.l:p.k/p.m),lam=p=>p.h/(2*p.m),period0=(k,p)=>2*PI/w0(k,p);
const regime=(k,p)=>{const r=lam(p)/w0(k,p);return!r?'free':Math.abs(r-1)<1e-9?'crit':r<1?'pseudo':'aper'};
const pseudo=(k,p)=>{const d=w0(k,p)**2-lam(p)**2;return d>0?2*PI/Math.sqrt(d):Infinity};
// exact solution [x, dx/dt] of the linear oscillator in the three regimes
function spring(p,t){const w=w0('spring',p),L=lam(p),r=regime('spring',p),A=p.A;
 if(r==='crit'){const e=A*Math.exp(-w*t);return[e*(1+w*t),-e*w*w*t]}
 if(L<w){const o=Math.sqrt(w*w-L*L),e=A*Math.exp(-L*t);return[e*(Math.cos(o*t)+L/o*Math.sin(o*t)),-e*w*w/o*Math.sin(o*t)]}
 const b=Math.sqrt(L*L-w*w),e1=Math.exp(-(L-b)*t),e2=Math.exp(-(L+b)*t);return[A*((L+b)*e1-(L-b)*e2)/(2*b),-A*w*w*(e1-e2)/(2*b)]}
// exact period of the undamped pendulum at any amplitude (arithmetic-geometric mean)
const pendT=p=>{let a=1,b=Math.cos(p.A/2);while(Math.abs(a-b)>1e-14){const c=(a+b)/2;b=Math.sqrt(a*b);a=c}return period0('pend',p)/a};
const DT=.002;
// motion since release: closed form for the spring, RK4 table (fixed step 2 ms) of the full nonlinear equation for the pendulum
function traj(k,p){let raw;const th=[p.A],om=[0],cr=[];let sc=0,px=p.A;
 if(k==='spring')raw=t=>spring(p,t);
 else{const G=p.g/p.l,c=p.h/p.m,f=(x,v)=>-G*Math.sin(x)-c*v,h=DT;
  raw=t=>{const u=Math.max(0,t)/h,i=Math.floor(u),s=u-i;
   while(th.length<i+2){const n=th.length-1,x=th[n],v=om[n],a1=f(x,v),v2=v+h/2*a1,a2=f(x+h/2*v,v2),v3=v+h/2*a2,a3=f(x+h/2*v2,v3),v4=v+h*a3,a4=f(x+h*v3,v4);th.push(x+h/6*(v+2*v2+2*v3+v4));om.push(v+h/6*(a1+2*a2+2*a3+a4))}
   return[th[i]+(th[i+1]-th[i])*s,om[i]+(om[i+1]-om[i])*s]}}
 return{at(t){const[x,d]=raw(t),v=k==='pend'?p.l*d:d,Ec=.5*p.m*v*v,Ep=k==='pend'?p.m*p.g*p.l*(1-Math.cos(x)):.5*p.k*x*x;return{x,v,Ec,Ep,E:Ec+Ep}},
  // period measured on the motion: time between the last two passages through equilibrium in the same direction before t
  T(t){while((sc+1)*DT<=t){const x=raw((sc+1)*DT)[0];if(px>0&&x<=0)cr.push((sc+px/(px-x))*DT);px=x;sc++}let i=cr.length-1;while(i>=0&&cr[i]>t)i--;return i>0?cr[i]-cr[i-1]:null}}}
// forced oscillations, steady state: the far end of the spring moves as a·cos(2πNt), so m·x'' + h·x' + k·x = k·a·cos(2πNt) and x = X·cos(2πNt − φ)
function forced(p,N){const w=2*PI*N,u=p.k/p.m-w*w,z=2*lam(p)*w;return{X:p.k/p.m*p.a/Math.hypot(u,z),phi:Math.atan2(z,u)}}
// dX/dω = 0 gives ω_r² = ω0² − 2λ² ; no peak when 2λ² ≥ ω0²
const peak=p=>{const d=p.k/p.m-2*lam(p)**2;return d>0?Math.sqrt(d)/(2*PI):0};

// turning points [t, |x|, sign], found by scanning the speed; they give the period and the envelope for any amplitude and friction
const turns=(tr,to)=>{const e=tr.tp||(tr.tp={l:[[0,Math.abs(tr.at(0).x),1]],n:0,v:0});while((e.n+1)*DT<=to+DT){const v=tr.at((e.n+1)*DT).v;if(e.v*v<0){const t=(e.n+e.v/(e.v-v))*DT;e.l.push([t,Math.abs(tr.at(t).x),e.v>0?1:-1])}if(v)e.v=v;e.n++}return e.l};
// two successive maxima passed before t: the first pair of the window that starts at x0, else the last pair
const pair=(tr,x0,t)=>{const a=turns(tr,t).filter(q=>q[2]>0&&q[0]<=t+1e-6),i=a.findIndex(q=>q[0]>=x0-1e-6);return i>=0&&a[i+1]?[a[i][0],a[i+1][0]]:a.length>1?[a.at(-2)[0],a.at(-1)[0]]:null};
// envelope: exponential between turning points; equals A·(ω0/ω)·e^(−λt) for a linear oscillator
function envelope(k,p,tr,to){const d=w0(k,p)**2-lam(p)**2;if(d<=0)return null;const c=w0(k,p)/Math.sqrt(d),L=lam(p),q=turns(tr,to*1.02+pseudo(k,p));return t=>{let i=q.length-1;while(i>0&&q[i][0]>t)i--;const[a,x]=q[i],n=q[i+1];return c*x*(n?(n[1]/x)**((t-a)/(n[0]-a)):Math.exp(-L*(t-a)))}}

// ---------- the two systems ----------
const C={x:'var(--ink)',v:'var(--pen)',P:'var(--red)',T:'var(--violet)',f:'var(--brown)',per:'var(--leaf)'};
// fields: key,label,symbol,unit,factor to SI,min,max,step,decimals,lowest and highest typed value,colour
const K={pend:{name:'النواس البسيط',q:'θ',u:'°',f:1/DEG,d:1,def:{l:1,A:10*DEG,m:.2,h:0,g:9.8},ask:[['T','الدور'],['l','الطول'],['g','تسارع الجاذبية']],
  sl:[['l','الطول','l','m',1,.1,1.5,.05,2,.05,100,C.x],['A','السعة الزاوية',thm,'°',DEG,5,90,5,0,1,90,C.x],['m','الكتلة','m','g',1e-3,50,500,50,0,10,5000,C.x],['g','تسارع الجاذبية','g','m/s²',1,1,25,.1,1,.5,50,C.P],['h','معامل الاحتكاك','h','kg/s',1,0,.5,.01,2,0,5,C.f]],
  T:[.4,3,.01,2,.2,20],
  cases:[['الكتلة مضاعفة',{m:.4},1],['سعة كبيرة',{A:80*DEG},1],['على القمر',{g:1.6},1]]},
 spring:{name:'النواس المرن',q:'x',u:'cm',f:100,d:1,def:{m:.4,k:10,A:.06,h:0},ask:[['T','الدور'],['k','ثابت المرونة'],['m','الكتلة']],
  sl:[['m','الكتلة','m','g',1e-3,100,1000,50,0,10,5000,C.x],['k','ثابت المرونة','k','N/m',1,5,50,1,1,1,1000,C.x],['A','السعة',Xm,'cm',.01,1,10,1,1,.5,20,C.x],['h','معامل الاحتكاك','h','kg/s',1,0,12,.1,1,0,40,C.f]],
  T:[.3,3,.01,3,.05,20],
  cases:[['شبه دوري',{h:.4}],['حرج',{h:4}],['لا دوري',{h:10}]]}};
const win=(k,p)=>[.5,1,2,5,10,20,50,100,200].find(w=>w>=3.9*period0(k,p))||500;
const span0=k=>({W:0,x:0,v:0,l:k==='pend'?1.5:.1,sx:0,F:k==='pend'?2.94:1,sv:k==='pend'?.8:.5});
const fresh=(k,on)=>({k,p:{...K[k].def},ask:'T',T0:period0(k,K[k].def),t:0,x0:0,run:true,q:'x',hold:null,hide:false,slow:false,R:span0(k),on:on||{dims:true,v:false,F:false,T:false,env:false,E:false}});
let S=fresh('pend'),note='';
const vmax=(k,p)=>k==='pend'?Math.sqrt(2*p.g*p.l*(1-Math.cos(p.A))):p.A*w0(k,p);
// what is given and what is computed; a result outside the range is brought back to the nearest limit
function solve(){const p=S.p,w=4*PI*PI,a=S.ask;note='';
 if(a!=='T'){const raw=a==='l'?p.g*S.T0**2/w:a==='g'?w*p.l/S.T0**2:a==='k'?w*p.m/S.T0**2:p.k*S.T0**2/w,s=K[S.k].sl.find(q=>q[0]===a);p[a]=Math.max(s[9]*s[4],Math.min(s[10]*s[4],raw));if(Math.abs(p[a]/raw-1)>1e-9)note='القيمة خارج المجال. أخذنا أقرب قيمة ممكنة.'}
 S.T0=period0(S.k,p)}
function grow(){const R=S.R,all=S.hold?[S.p,S.hold]:[S.p],k=S.k,up=(n,f)=>{R[n]=Math.max(R[n],...all.map(f))};
 up('W',p=>win(k,p));up('x',p=>p.A*K[k].f);up('v',p=>vmax(k,p));up('sv',p=>vmax(k,p));
 if(k==='pend'){up('l',p=>p.l);up('sx',p=>p.l*Math.sin(p.A));up('F',p=>p.m*p.g)}else{up('l',p=>p.A);up('F',p=>p.k*p.A)}}

// ---------- drawing (1 unit = 1 px) ----------
const FS=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)/16;
const txt=(x,y,s,c='var(--ink)',a='start')=>`<text x="${x}" y="${y}" text-anchor="${a}" style="fill:${c};font-weight:600">${s}</text>`;
const hatch=(x,y,n)=>{let d='';for(let i=0;i<n;i++)d+=`M${x+i*13} ${y}l8-9`;return d};
const INK='fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
let SEG=[]; // arrows of the scene, which the moving labels must avoid
const vec=(x,y,dx,dy,c)=>{if(Math.hypot(dx,dy)<9)return'';SEG.push([x,y,x+dx,y+dy]);return MH.arrow(x,y,x+dx,y+dy,{color:c,width:4})};
// scale bar: b px per unit
const scale=(x,y,b,u,c)=>{const v=MH.nice(20/b),w=v*b;return`<path d="M${x} ${y-5}h${w}m0-5v10m${-w}-10v10" stroke="${c}" stroke-width="2.4" fill="none"/>`+txt(x+w+7,y,sig(v)+' '+u,c)};
// one bar = the energy at release, shared between Ec, Ep and the internal energy ΔEi due to friction
function energy(x,y,w,s,E0,k,hide,fs,cols){const J=E0>=1,e0=J?E0:E0*1e3,dc=e0<10?MH.dig(e0,2):e0<100?1:0,Q=v=>hide?'؟':fix(J?v:v*1e3,dc),a=w*s.Ec/E0,b=w*s.Ep/E0,lost=Math.max(0,E0-s.E),it=[[C.v,svgSym('E','C'),s.Ec],[k==='pend'?C.P:C.T,svgSym('E',k==='pend'?'pp':'pe'),s.Ep]];if(lost>1e-6*E0)it.push([C.f,svgSym('ΔE','i'),lost]);it.push(['var(--ink)','E',s.E]);const n=cols||it.length;
 return`<rect x="${x}" y="${y}" width="${a}" height="15" fill="${it[0][0]}"/><rect x="${x+a}" y="${y}" width="${b}" height="15" fill="${it[1][0]}"/><rect x="${x+a+b}" y="${y}" width="${Math.max(0,w-a-b)}" height="15" fill="${C.f}" opacity=".45"/><rect x="${x}" y="${y}" width="${w}" height="15" fill="none" stroke="var(--ink)" stroke-width="2"/>`+it.map(([c,n1,v],i)=>txt(x+(i%n)*(w/n),y+(34+21*Math.floor(i/n))*fs,`${n1} = ${Q(v)}${i===it.length-1?J?' J':' mJ':''}`,c)).join('')}
const name=(x,y,s,c,W)=>MH.mv(MH.vname(Math.max(5,Math.min(W-18,x)),Math.max(18,y),s,c));

function drawPend(svg,p,s,o){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const fs=FS(),{on,R}=o,Q=v=>o.hide?'؟':v,r=Math.min(24,9+p.m*14),cx=W/2+12,cy=27,eb=on.E?48*fs:0,B=32*fs+(on.F?44:0)+eb,k=Math.min((H-cy-B)/R.l,(W/2-18-r)/Math.max(R.sx,.01)),L=k*p.l,at=(a,l=L)=>[cx+l*Math.sin(a),cy+l*Math.cos(a)],[x,y]=at(s.x),[ax,ay]=at(p.A),[bx]=at(-p.A);
 let g=`<rect width="${W}" height="${H}" fill="var(--paper)"/><g fill="none" stroke="var(--soft)" stroke-width="1.8" stroke-dasharray="4 6"><path d="M${cx} ${cy}V${cy+L}M${ax} ${ay}A${L} ${L} 0 0 1 ${bx} ${ay}"/></g>`;
 if(on.dims){const q=Math.max(26,Math.min(96,L*.6)),[ex,ey]=at(p.A,q),n=q+4,big=p.A>55*DEG,[tx,ty]=at(p.A,big?Math.max(q,70):n);
  g+=`<path d="M12 ${cy+L}H${cx}" stroke="var(--soft)" stroke-dasharray="4 6"/><path d="M${cx} ${cy}L${ax} ${ay}" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="6 5"/><path d="M${cx} ${cy+q}A${q} ${q} 0 0 0 ${ex} ${ey}" fill="none" stroke="var(--ink)" stroke-width="2"/>`+MH.dim(12,cy,12,cy+L,'',C.x)+MH.tag(6,cy+L+20*fs,`l = ${o.ask==='l'?Q(fix(p.l,2)):MH.giv(p.l,2)} m`,C.x,'start')+MH.mv(MH.tag(Math.min(W-92*fs,tx+14*Math.cos(p.A)),Math.max(19*fs,ty+5-(big?18:10)*Math.sin(p.A)),`${svgSym('θ','m')} = ${MH.giv(p.A/DEG)}°`,C.x,'start'));SEG.push([12,cy,12,cy+L],[cx,cy,ax,ay])}
 if(o.ghost){const[u,v]=at(o.ghost.x,k*o.gl);g+=`<path d="M${cx} ${cy}L${u} ${v}" stroke="var(--soft)" stroke-width="2.2" stroke-dasharray="3 6"/><circle cx="${u}" cy="${v}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="2.4" stroke-dasharray="3 5"/>`}
 g+=`<g ${INK}><path d="M${cx-42} ${cy}h84${hatch(cx-39,cy,6)}"/><path d="M${cx} ${cy}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="${r}" fill="var(--sky)"/></g><circle cx="${cx}" cy="${cy}" r="4.5" fill="var(--ink)"/>`;
 const tg=[Math.cos(s.x),-Math.sin(s.x)],b=Math.min(52/R.F,.85*L/(p.m*p.g*(3-2*Math.cos(p.A)))),c=56/R.sv;let lb='',sx=W-10;
 if(on.F){const P=p.m*p.g*b,F=(p.m*p.g*Math.cos(s.x)+p.m*s.v*s.v/p.l)*b,f=-p.h*s.v*b;g+=vec(x,y,0,P,C.P)+vec(x,y,-Math.sin(s.x)*F,-Math.cos(s.x)*F,C.T)+vec(x,y,tg[0]*f,tg[1]*f,C.f);
  if(P>=9)lb+=name(x+9,y+P+3,'P',C.P,W);if(F>=9)lb+=name(x-Math.sin(s.x)*F+(s.x>=0?11:-24),y-Math.cos(s.x)*F+16,'T',C.T,W);if(Math.abs(f)>=9)lb+=name(x+tg[0]*f+(f>0?6:-18),y+tg[1]*f+20,'f',C.f,W)}
 if(on.v){const V=s.v*c;g+=vec(x,y,tg[0]*V,tg[1]*V,C.v);if(Math.abs(V)>=9)lb+=name(x+tg[0]*V+(V>0?6:-19),y+tg[1]*V-5,'v',C.v,W)}
 const sy=H-eb-9;if(on.v){sx-=88*fs;g+=scale(sx,sy,c,'m/s',C.v)}if(on.F){sx-=74*fs;g+=scale(sx,sy,b,'N','var(--ink)');if(p.h)g+=txt(8,sy,`f = ${Q((x=>x<5e-4?'≈ 0':fix(x,x<.1?3:2))(Math.abs(p.h*s.v)))} N`,C.f)}
 if(on.E)g+=energy(10,H-eb+4,W-20,s,o.E0,'pend',o.hide,fs);
 svg.innerHTML=g+lb;SEG.push([cx-42,cy,cx+42,cy],[cx,cy,x,y],[cx,cy,cx,cy+L],[x-r,y,x+r,y]);MH.tidy(svg,SEG,[],[0,0,W,H-eb]);SEG=[]}

// o.drive = phase of the exciter, o.X = steady amplitude
function drawSpring(svg,p,s,o){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const fs=FS(),{on,R}=o,Q=v=>o.hide?'؟':v,wide=W>560,dr=o.drive!=null,any=on.v||on.F||on.E,res=wide&&any?184*fs:0,band=!wide&&(on.v||on.F)?24*fs:0,eb=!wide&&on.E?48*fs:0;
 const z=Math.min(60,34+26*p.m),Y=H-34*fs-eb,rA=dr?p.a:0,room=W-res-(dr?64:20)-(wide?70:44)-z-10,c=room/(2*R.l+2*rA),e=dr?p.a*c*Math.cos(o.drive):0,wr=Math.max(9,rA*c+4),L0=dr?2*wr+26+rA*c:16,O=W-res-10-z/2-R.l*c,x=O+s.x*c,y=Y-z/2,a=L0+e,n=9,st=(x-z/2-a-16)/n,A=(dr?o.X:p.A)*c,top=band+30*fs;
 let g=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`,z1=`M${a} ${y}h8`,ax='',tx='',lb='';
 for(let i=0;i<n;i++)z1+=`l${(st/4).toFixed(2)} -11l${(st/2).toFixed(2)} 22l${(st/4).toFixed(2)} -11`;z1+='h8';
 const cm=c/100,big=MH.nice(44*fs/cm),sm=big/(big*cm>90?10:5),ed=W-res-4;for(let i=-Math.floor((O-L0)/cm/sm);O+i*sm*cm<=ed;i++){const u=O+i*sm*cm,B=Math.abs(i*sm/big-Math.round(i*sm/big))<1e-9;ax+=`M${u} ${Y+2}v${B?10:5}`;if(B&&u<ed-62*fs&&u>L0+8)tx+=`<text x="${u}" y="${Y+26*fs}" text-anchor="middle">${fix(i*sm,big<1?1:0)}</text>`}
 g+=`<path d="M${O} ${top-4}V${dr?Y-z-30*fs:Y}" stroke="var(--soft)" stroke-width="1.8" stroke-dasharray="4 6"/><path d="${ax}" stroke="var(--ink)" stroke-width="1.6"/>${tx}${txt(ed,Y+26*fs,'x (cm)','var(--ink)','end')}`;
 if(on.dims)g+=`<path d="M${O-A} ${Y-16}V${Y+8}M${O+A} ${Y-16}V${Y+8}" stroke="var(--ink)" stroke-width="2.4" stroke-dasharray="4 3"/>`;
 const left=dr?`<circle cx="${wr+6}" cy="${y}" r="${wr}" fill="var(--peach)"/><path d="M${wr+6+e} ${y+p.a*c*Math.sin(o.drive)}L${wr+6+e} ${y}H${a}M${a} ${y-14}v28"/><circle cx="${wr+6+e}" cy="${y+p.a*c*Math.sin(o.drive)}" r="3.5" fill="var(--ink)"/>`:`<path d="M16 ${Y-68}V${Y}M16 ${Y-58}l-9 8M16 ${Y-44}l-9 8M16 ${Y-30}l-9 8M16 ${Y-16}l-9 8"/>`;
 if(o.ghost)lb+=`<rect x="${O+o.ghost.x*c-z/2}" y="${Y-z}" width="${z}" height="${z}" rx="4" fill="none" stroke="var(--soft)" stroke-width="2.4" stroke-dasharray="3 5"/>`;
 g+=`<g ${INK}>${left}<path d="M${dr?L0-rA*c-4:16} ${Y+1.5}H${ed}"/><path d="${z1}" stroke-width="${Math.min(4.5,1.8+p.k*.035)}"/><rect x="${x-z/2}" y="${Y-z}" width="${z}" height="${z}" rx="4" fill="var(--sky)"/></g>`;
 if(on.dims){const X=dr?O+A:x,t=dr?`X = ${Q(fix(o.X*100,MH.dig(o.X*100,1)))} cm`:o.first?`${svgSym('X','m')} = ${MH.giv(p.A*100,1)} cm`:`x = ${Q(fix(s.x*100,MH.dig(p.A*100,1)))} cm`;if(Math.abs(X-O)>16)g+=`<path d="M${X} ${top-6}V${dr?Y-z-30*fs:Y-z}" stroke="var(--soft)" stroke-width="1.6" stroke-dasharray="3 5"/>`+MH.dim(O,top,X,top,'',C.x);g+=MH.tag(O,top-11*fs,t,C.x)}
 const b=(wide?80:56)/R.F,cv=(wide?70:46)/R.sv;
 if(on.F){const F=-p.k*s.x*b,f=-p.h*s.v*b;g+=vec(x,y,F,0,C.T)+vec(x,Y-7,f,0,C.f);if(Math.abs(F)>=9)lb+=name(x+F+(F>0?-4:-6),y-14,'T',C.T,W);if(Math.abs(f)>=9)lb+=name(x+f+(f>0?6:-17),Y-3,'f',C.f,W)}
 if(on.v){const V=s.v*cv;g+=vec(x,Y-z-8,V,0,C.v);if(Math.abs(V)>=9)lb+=name(x+V+(V>0?6:-18),Y-z-3,'v',C.v,W)}
 let u=wide?W-res+20:8,w=wide?18+(on.E?72*fs:0):16;const zero=(X,yy)=>MH.vname(X,yy,'P','var(--soft)')+txt(X+15,yy,'+','var(--soft)')+MH.vname(X+29,yy,'R','var(--soft)')+txt(X+45,yy,'=','var(--soft)')+MH.vname(X+59,yy,'0','var(--soft)');
 if(on.F){g+=scale(u,w,b,'N','var(--ink)');wide?w+=23*fs:u+=78*fs}if(on.v){g+=scale(u,w,cv,'m/s',C.v);wide?w+=23*fs:u+=122*fs}if(on.F&&u+70<W)g+=zero(u,w+2);
 if(on.E)g+=wide?energy(W-res+20,8,res-28,s,o.E0,'spring',o.hide,fs*.98,2):energy(10,H-eb+4,W-20,s,o.E0,'spring',o.hide,fs);
 if(dr){g+=txt(6,Math.max(16*fs,y-wr-10),'المثير')+MH.tag(x,Y-z-9,'المجاوب','var(--ink)')}
 svg.innerHTML=g+lb;SEG.push([0,Y,W-res,Y],[x-z/2,Y-z,x+z/2,Y-z],[x-z/2,Y-z/2,x+z/2,Y-z/2]);if(on.dims)SEG.push([O,top,x,top]);MH.tidy(svg,SEG,[],[0,0,W-res,H-eb]);SEG=[]}
const draw=(k,...a)=>(k==='pend'?drawPend:drawSpring)(...a);
// scene and graph: side by side for the pendulum, one above the other for the spring
function duo(el,k,label,gl){const d=MH.node(el,`<div class="duo ${k}"></div>`),svg=MH.node(d,`<svg class="scene" role="img" aria-label="${label||(k==='pend'?'نواس بسيط: كرية معلقة بخيط تهتز حول وضع التوازن':'نواس مرن أفقي: جسم مرتبط بنابض يهتز حول وضع التوازن')}"></svg>`),g=MH.node(d,'<div class="gr"></div>'),pl=MH.plot(g,{label:gl}),cap=MH.node(g,'<p class="cap" role="status"></p>');
 return{d,svg,pl,cap,watch(f){const ro=new ResizeObserver(f);ro.observe(svg);return()=>{ro.disconnect();pl.destroy()}}}}
const systems=(el,api)=>MH.seg(el,{label:'نوع النواس',value:S.k,options:Object.keys(K).map(k=>({v:k,label:K[k].name})),on:k=>{S=fresh(k);api.refresh()}});
const mask=(f,on)=>{if(on)f.el.querySelector('input').value='؟'};

// ---------- lab ----------
function lab(el,api){const{ctl,main}=MH.bench(el),k=S.k,d=K[k];let tr,ht,env;
 const st=duo(main,k,'','منحنى الحركة بدلالة الزمن'),pl=st.pl;
 const end=()=>S.t>=S.x0+S.R.W-1e-9,still=()=>tr.at(S.t).E<.02*tr.at(0).E;
 const bar=MH.transport(main,{toggle(){if(loop.on){S.run=false;loop.stop()}else{if(end()){if(still())S.t=S.x0=0;else S.x0+=S.R.W}S.run=true;loop.start()}paint()},reset(){S.run=false;loop.stop();S.t=S.x0=0;paint()},scrub(f){S.run=false;loop.stop();S.t=S.x0+S.R.W*f;paint()}});
 const out=MH.strip(main),lw=MH.node(main,'<div></div>'),tools=MH.tools(main);
 const hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;sync();paint()}}),keep=MH.button(tools,{label:'',on(){S.hold=S.hold?null:{...S.p};change()}});
 MH.toggle(tools,{label:'بطيء '+m('×4'),value:S.slow,on:v=>{S.slow=v}});MH.toggle(tools,{label:'منحنى السرعة',value:S.q==='v',on:v=>{S.q=v?'v':'x';paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){S.R=span0(k);S.x0=0;change()}});
 systems(ctl,api);MH.line(ctl,'المقدار الذي يُحسب');MH.seg(ctl,{label:'المقدار المحسوب',value:S.ask,options:d.ask.map(([v,label])=>({v,label})),on:a=>{S.ask=a;change()}});
 const F={},ft=MH.node(ctl,'<div></div>');{const[min,max,step,dec,lo,hi]=d.T;F.T=MH.exactField(ft,{label:'الدور الذاتي',sym:T0,unit:'s',min,max,step,dec,lo,hi,value:S.T0,color:C.per,on:v=>{if(v!==S.T0){S.T0=v;change()}}})}
 for(const[key,label,sym,unit,mul,min,max,step,dec,lo,hi,color]of d.sl)F[key]=Object.assign(MH.exactField(ctl,{label,sym,unit,min,max,step,dec,lo,hi,color,value:S.p[key]/mul,on:v=>{if(v*mul!==S.p[key]){S.p[key]=v*mul;change()}}}),{mul});
 const nt=MH.node(ctl,'<p class="no" role="status" hidden></p>');
 MH.show(ctl,[['dims','الأبعاد',C.x],['v','السرعة '+m('v'),C.v],['F','القوى',C.T],['T','الدور '+m('T'),C.per],['env','الغلاف','var(--amber)'],['E','الطاقة',C.x]],S.on,()=>paint());
 MH.line(ctl,'حالات جاهزة');const cs=MH.node(ctl,'<div class="seg"></div>');for(const[label,o,cmp]of d.cases)MH.button(cs,{label,on(){const on=S.on;S=fresh(k,on);if(cmp)S.hold={...S.p};Object.assign(S.p,o);api.refresh()}});
 MH.button(ctl,{label:'القيم الأصلية',on(){S=fresh(k);api.refresh()}});
 function sync(){ft.hidden=S.ask==='T';F.T.set(S.T0);for(const[key]of d.sl){const f=F[key];f.lock(S.ask===key);f.set(S.p[key]/f.mul);mask(f,S.hide&&S.ask===key)}if(note)F.T.el.querySelector('input').value=fix(S.T0,d.T[3]);nt.hidden=!note;nt.textContent=note}
 function change(){const ready=!loop.on&&S.t===0;solve();grow();tr=traj(k,S.p);ht=S.hold&&traj(k,S.hold);env=null;const W=S.R.W;S.t=ready?0:loop.on?Math.min(S.t-S.x0,W):W;S.x0=0;sync();laws();paint()}
 // the cosine law is shown only when it is the motion on the screen
 function laws(){const p=S.p,q=d.q,free=!p.h,E=(a,b)=>`E = <span style="color:${C.v}">½·m·v<sup>2</sup></span> + <span style="color:${b}">${a}</span>`,fr=free?'':` + (h/m)·d${q}/dt`,list=k==='pend'?[[C.per,`${T0} = 2π·${rt('l/g')}`],[C.x,free&&p.A<=20.5*DEG?`θ = ${thm}·cos(2π·t/${T0} + φ)`:`d<sup>2</sup>θ/dt<sup>2</sup>${fr} + (g/l)·sin θ = 0`],[C.x,E('m·g·l·(1 − cos θ)',C.P)]]:[[C.per,`${T0} = 2π·${rt('m/k')}`],[C.x,free?`x = ${Xm}·cos(2π·t/${T0} + φ)`:`d<sup>2</sup>x/dt<sup>2</sup>${fr} + (k/m)·x = 0`],[C.x,E('½·k·x<sup>2</sup>',C.T)]];
  list.push(free?[C.T,`<bdi>${k==='pend'?'T = m·g·cos θ + m·v<sup>2</sup>/l':'T = k·|x|'}</bdi> <span dir="rtl">(توتر ${k==='pend'?'الخيط':'النابض'})</span>`]:[C.f,'f = h·v']);lw.innerHTML='';MH.laws(lw,list)}
 const loop=api.loop(dt=>{S.t+=dt*(S.slow?.25:1);if(end()){if(still()){S.t=S.x0+S.R.W;S.run=false;loop.stop();paint();return false}S.x0+=S.R.W}paint()});
 function graph(){const v=S.q==='v',R=S.R,A=v?R.v:R.x,x1=S.x0+R.W,f=t=>{const s=tr.at(t);return v?s.v:s.x*d.f},M=S.on.T?A*1.36:A,col=v?C.v:C.x,n=Math.min(2400,Math.max(400,Math.ceil(R.W/S.T0*40))),it=[];
  pl.axes({x0:S.x0,x1,y0:-M,y1:M,sy:MH.nice(2*A/5),xl:'t (s)',yl:v?'v (m/s)':`${d.q} (${d.u})`});
  if(S.on.env&&!v){env=env&&env.to>=x1?env:{to:x1,f:envelope(k,S.p,tr,x1)};const e=env.f;if(e)for(const s of[1,-1])it.push({f:t=>s*e(t)*d.f,color:'var(--amber)',dash:'8 5',width:2.2})}
  it.push({f,from:S.x0,to:S.t,n,color:col});
  const g=ht;if(g)it.push({f:t=>{const s=g.at(t);return v?s.v:s.x*d.f},n,color:'var(--soft)',dash:'3 6',width:2.6});
  const q=pair(tr,S.x0,S.t);if(S.on.T&&q&&q[0]>=S.x0-1e-6){const fs=FS(),sv=pl.svg,px=R.W/(sv.clientWidth-54*fs-18),y=A*1.12,sy=MH.nice(2*A/5),py=2*Math.ceil(M/sy)*sy/(sv.clientHeight-76*fs),o={color:C.per,width:2.2};
   for(const t of q)it.push({v:t,top:y,bottom:f(t),dash:'5 4',...o});it.push({pts:q.map(t=>[t,y]),...o});for(const[t,s]of[[q[0],1],[q[1],-1]])it.push({pts:[[t+s*9*px,y+4.5*py],[t,y],[t+s*9*px,y-4.5*py]],...o});
   it.push({text:`T = ${S.hide?'؟':fix(q[1]-q[0],d.T[3])} s`,x:Math.max(S.x0+50*fs*px,Math.min(x1-50*fs*px,(q[0]+q[1])/2)),y,dy:-6,anchor:'middle',color:C.per})}
  it.push({dots:[[S.t,f(S.t)]],r:6.5,color:col});pl.draw(it);return q}
 function paint(){const s=tr.at(S.t),Q=v=>S.hide?'؟':v,q=graph(),r=regime(k,S.p),dT=d.T[3],un=S.on.v||S.on.F;
  st.d.style.setProperty('--x',(k==='spring'?(un?24:0)+(S.on.E?48:0):0)*FS()+'px');
  draw(k,st.svg,S.p,s,{on:S.on,R:S.R,hide:S.hide,ask:S.ask,E0:tr.at(0).E,first:S.t<.02*S.T0,ghost:ht&&ht.at(S.t),gl:S.hold&&S.hold.l});
  out.set([[C.x,d.q,`${Q(fix(s.x*d.f,MH.dig(S.p.A*d.f,d.d)))}${d.u==='°'?'°':' cm'}`],[C.v,'v',Q(fix(s.v,MH.dig(vmax(k,S.p),2)))+' m/s'],[C.per,'T',r==='crit'||r==='aper'?'—':q?Q(fix(q[1]-q[0],dT))+' s':'… s'],[C.per,T0,(S.ask==='T'?Q(fix(S.T0,dT)):MH.giv(S.T0,dT))+' s']]);
  let cmp='';if(ht){const h=pair(ht,0,3*period0(k,S.hold));cmp=` <span class="cmp">للمقارنة: ${m(h?`T = ${Q(fix(h[1]-h[0],dT))} s`:'T = —')}</span>`}
  st.cap.innerHTML={free:'نظام دوري',pseudo:'نظام شبه دوري',crit:'نظام حرج',aper:'نظام لا دوري'}[r]+cmp;
  bar.set({on:loop.on,end:end()&&still(),frac:(S.t-S.x0)/S.R.W,text:'t = '+fix(S.t,2)+' s'});hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.hold?'احذف المقارنة':'ثبّت للمقارنة'}
 if(api.calm)S.run=false;{const t=S.t,x0=S.x0,W=S.R.W;change();if(S.R.W===W&&t>0){S.t=t;S.x0=x0}}if(S.run)loop.start();paint();return st.watch(paint)}

// ---------- measuring the period with a stopwatch ----------
const PER={pend:{src:[['الأرض',9.8],['القمر',1.6],['المريخ',3.7]],lab:'مكان القياس',key:'g',x:'l',u:'m',v:1,f:['الطول',.2,1.5,.1,2],ready:[.3,.6,.9,1.2,1.5],y:7,x1:1.6},spring:{src:[['نابض 1',10],['نابض 2',20],['نابض 3',40]],lab:'النابض',key:'k',x:'m',u:'kg',v:.4,f:['الكتلة',.1,1,.1,2],ready:[.2,.4,.6,.8,1],y:4,x1:1.1}};
for(const k in PER)Object.assign(PER[k],{i:0,rows:[[],[],[]],y1:PER[k].y,hide:false,fast:false,auto:false,on:{dims:true,line:false,a:false,old:false}});
const slope=rows=>rows.reduce((s,r)=>s+r.x*r.T**2,0)/rows.reduce((s,r)=>s+r.x*r.x,0); // least squares through the origin
function per(el,api){const{ctl,main}=MH.bench(el),k=S.k,D=PER[k],P=k==='pend';let p,tr,Tt,t=0,sw=null,dt0=0,n0=0;
 const st=duo(main,k,'',`مربع الدور بدلالة ${D.f[0]}`),pl=st.pl,R=span0(k);R.sx=.27;st.d.classList.add('tall');
 const pr=MH.node(main,'<div class="play"></div>'),go=MH.button(pr,{label:'',main:1,on(){if(sw===null){sw=t;dt0=0;n0=0;loop.start()}else halt();paint()}}),rec=MH.button(pr,{label:'سجّل القياس',on(){put({x:D.v,n:n0,dt:dt0});paint()}}),big=MH.node(pr,'<p class="watch" role="timer" aria-label="الميقاتية"></p>');
 const out=MH.strip(main);MH.laws(main,[['var(--ink)',`${T0} = Δt/n`],...P?[[C.per,`${T0}<sup>2</sup> = (4π<sup>2</sup>/g)·l`],[C.P,'g = 4π<sup>2</sup>/a']]:[[C.per,`${T0}<sup>2</sup> = (4π<sup>2</sup>/k)·m`],[C.T,'k = 4π<sup>2</sup>/a']]]).classList.add('three');
 const tools=MH.tools(main),hide=MH.button(tools,{label:'',on(){D.hide=!D.hide;paint()}});MH.toggle(tools,{label:'سريع '+m('×4'),value:D.fast,on:v=>{D.fast=v}});MH.toggle(tools,{label:'توقف آلي عند '+m('10'),value:D.auto,on:v=>{D.auto=v}});
 MH.button(tools,{label:'قياسات جاهزة',on(){for(const x of D.ready)if(!cur().some(r=>Math.abs(r.x-x)<1e-6))put({x,n:10,dt:+(10*real(x)).toFixed(1)});paint()}});MH.button(tools,{label:'احذف القياسات',on(){D.rows=[[],[],[]];D.y1=D.y;paint()}});
 systems(ctl,api);MH.line(ctl,D.lab);MH.seg(ctl,{label:D.lab,value:D.i,options:D.src.map(([label],v)=>({v,label})),on:i=>{D.i=i;set(D.v)}});
 const[label,min,max,step,dec]=D.f;MH.exactField(ctl,{label,sym:D.x,unit:D.u,min,max,step,dec,value:D.v,color:C.x,on:set});
 MH.show(ctl,[...(P?[['dims','الأبعاد',C.x]]:[]),['line','أقرب مستقيم','var(--ink)'],['a',`الميل ${m('a')} و ${m(D.key)}`,P?C.P:C.T],['old','القياسات السابقة','var(--soft)']],D.on,()=>paint());
 MH.line(ctl,'جدول القياسات');const tb=MH.node(ctl,'<div class="tb"></div>');
 const cur=()=>D.rows[D.i],mk=x=>P?{...K.pend.def,l:x,g:D.src[D.i][1]}:{...K.spring.def,m:x,k:D.src[D.i][1]},real=x=>P?pendT(mk(x)):period0(k,mk(x));
 function put(r){r.T=r.dt/r.n;const a=cur(),i=a.findIndex(q=>Math.abs(q.x-r.x)<1e-6);i<0?a.push(r):a[i]=r;a.sort((u,v)=>u.x-v.x);D.y1=Math.max(D.y1,r.T**2*1.02)}
 // the counter shows complete oscillations; when the watch stops, n is the nearest whole number
 function halt(){dt0=t-sw;n0=Math.round(dt0/Tt);sw=null}
 function set(v){D.v=v;p=mk(v);tr=traj(k,p);Tt=real(v);t=0;sw=null;dt0=n0=0;paint()}
 function paint(){const Q=v=>D.hide?'؟':v,e=sw===null?dt0:t-sw,n=sw===null?n0:Math.floor(e/Tt+1e-6),T=e/n,rows=cur(),whole=n0>0&&Math.abs(dt0/Tt-n0)<.15,ok=sw===null&&whole;
  draw(k,st.svg,p,tr.at(t),{on:{dims:P&&D.on.dims},R});
  big.innerHTML=m(`${fix(e,2)} s`);go.textContent=sw===null?'شغّل الميقاتية':'أوقف الميقاتية';rec.disabled=!ok;hide.textContent=D.hide?'أظهر القيم':'أخفِ القيم';
  out.set([['var(--ink)','n',n],['var(--ink)','Δt',fix(e,2)+' s'],[C.per,T0,(ok?Q(fix(T,3)):'…')+' s'],[C.per,T0+'<sup>2</sup>',(ok?Q(fix(T*T,2)):'…')+' s²']]);
  pl.axes({x1:D.x1,y1:D.y1,xl:`${D.x} (${D.u})`,yl:`${svgSym('T','0')}² (s²)`});const it=[];D.rows.forEach((r,i)=>{if(i!==D.i&&D.on.old&&r.length){if(D.on.line&&r.length>1){const a=slope(r);it.push({f:x=>a*x,color:'var(--soft)',dash:'3 6',width:2})}it.push({dots:r.map(q=>[q.x,q.T**2]),color:'var(--soft)',r:5})}});
  const a=rows.length>1?slope(rows):0;if(a&&D.on.line)it.push({f:x=>a*x,color:'var(--ink)',width:2.4});it.push({dots:rows.map(q=>[q.x,q.T**2]),color:C.per,r:6});pl.draw(it);
  st.cap.innerHTML=D.on.a?a?m(`a = ${Q(fix(a,2))} s²/${D.u}`)+` <span style="color:${P?C.P:C.T};margin-inline-start:14px">${m(`${D.key} = ${Q(fix(4*PI*PI/a,1))} ${P?'m/s²':'N/m'}`)}</span>`:'سجّل قياسين على الأقل':'';if(sw===null&&dt0&&!whole)st.cap.textContent='الاهتزازة غير كاملة';
  const h=JSON.stringify([rows,D.hide]);if(tb.k!==h){tb.k=h;tb.innerHTML=`<table><tr>${[`${D.x} (${D.u})`,'n','Δt (s)',T0+' (s)',T0+'² (s²)'].map(x=>`<th>${m(x)}</th>`).join('')}</tr>${rows.length?rows.map(r=>`<tr>${[fix(r.x,2),r.n,fix(r.dt,2),Q(fix(r.T,3)),Q(fix(r.T**2,2))].map(x=>`<td>${m(x)}</td>`).join('')}</tr>`).join(''):`<tr>${'<td>…</td>'.repeat(5)}</tr>`}</table>`}}
 const loop=api.loop(dt=>{t+=dt*(D.fast?4:1);if(sw!==null&&D.auto&&t-sw>=10*Tt){t=sw+10*Tt;halt()}paint()});set(D.v);if(!api.calm)loop.start();return st.watch(paint)}

// ---------- resonance ----------
const HS=[[.25,'ضعيف','var(--pen)'],[.6,'متوسط','var(--red)'],[1.5,'كبير','var(--ink)']];
const rFresh=()=>({p:{m:.4,k:10,a:.01,h:.25},N:.4,tr:[],pts:[],ph:0,sweep:false,run:true,hide:false,y:10,RA:.1,on:{dims:true,all:false,n0:false,nr:false,full:false}});let R=rFresh();
const peakX=p=>forced(p,peak(p)).X,hue=h=>(HS.find(z=>Math.abs(z[0]-h)<1e-9)||[0,0,'var(--amber)'])[2],same=(a,b)=>['m','k','h'].every(q=>Math.abs(a[q]-b[q])<1e-9);
function reson(el,api){const{ctl,main}=MH.bench(el),st=duo(main,'spring','اهتزازات قسرية: مثير يهز نابضا مرتبطا بجسم','سعة الاهتزازات القسرية بدلالة تواتر المثير'),pl=st.pl;st.d.classList.add('tall');
 const bar=MH.transport(main,{toggle(){R.run=!loop.on;loop.on?loop.stop():loop.start();if(!loop.on)R.sweep=false;paint()},reset(){R.sweep=false;R.tr=[];R.N=.4;R.ph=0;paint()}});
 const sw=MH.node(bar.el,'<button type="button">مسح التواتر</button>');bar.el.insertBefore(sw,bar.el.lastElementChild);sw.onclick=()=>{R.sweep=!R.sweep;if(R.sweep){R.N=.2;R.tr=R.tr.filter(q=>!same(q.p,R.p)).slice(-3);R.tr.push({p:{...R.p},lo:.2,hi:.2});R.run=true;loop.start()}paint()};
 const out=MH.strip(main);MH.laws(main,[[C.per,`${N0} = 1/${T0} = (1/2π)·${rt('k/m')}`],[C.f,`${m(`${Nr} ≈ ${N0}`)} <span dir="rtl">إذا كان التخامد ضعيفا</span>`]]);
 const tools=MH.tools(main),hide=MH.button(tools,{label:'',on(){R.hide=!R.hide;paint()}});MH.button(tools,{label:'سجّل النقطة',on(){const q={p:{...R.p},N:R.N,X:forced(R.p,R.N).X};R.pts=R.pts.filter(z=>!(same(z.p,q.p)&&Math.abs(z.N-q.N)<1e-6));R.pts.push(q);paint()}});MH.button(tools,{label:'احذف النقاط والمنحنيات',on(){R.pts=[];R.tr=[];R.sweep=false;paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){R.y=10;R.RA=.1;paint()}});
 const F={},add=(k,o,mul=1)=>{F[k]=Object.assign(MH.exactField(ctl,{...o,value:(k==='N'?R.N:R.p[k])/mul,on:v=>{R.sweep=false;if(k==='N')R.N=v;else R.p[k]=v*mul;paint()}}),{mul})};
 add('N',{label:'تواتر المثير',sym:'N',unit:'Hz',min:.1,max:2,step:.01,dec:2,color:C.per});
 MH.line(ctl,'التخامد');const sg=MH.seg(ctl,{label:'التخامد',value:R.p.h,options:HS.map(([v,label])=>({v,label})),on:v=>{R.p.h=v;R.sweep=false;paint()}});
 add('h',{label:'معامل الاحتكاك',sym:'h',unit:'kg/s',min:.2,max:3,step:.05,dec:2,color:C.f});add('m',{label:'الكتلة',sym:'m',unit:'g',min:200,max:800,step:50,dec:0,color:C.x},1e-3);add('k',{label:'ثابت المرونة',sym:'k',unit:'N/m',min:5,max:20,step:1,dec:1,color:C.x});
 MH.show(ctl,[['dims','السعة '+m('X'),C.x],['full','المنحنى الكامل','var(--ink)'],['n0','التواتر الذاتي '+m(N0),C.per],['nr','تواتر التجاوب '+m(Nr),C.P],['all','المنحنيات الثلاثة','var(--ink)']],R.on,()=>paint());
 MH.button(ctl,{label:'القيم الأصلية',on(){R=rFresh();api.refresh()}});
 const top=()=>Math.max(1.6,Math.min(2,1.4/period0('spring',R.p)));
 const loop=api.loop(dt=>{R.ph=(R.ph+2*PI*R.N*dt)%(2*PI);if(R.sweep){R.N=Math.min(top(),R.N+dt*.09);R.tr.at(-1).hi=R.N;if(R.N>=top())R.sweep=false;paint()}else move()});
 function move(){const q=forced(R.p,R.N);drawSpring(st.svg,R.p,{x:q.X*Math.cos(R.ph-q.phi),v:0},{on:{dims:R.on.dims},R:{l:R.RA,F:1,sv:1},drive:R.ph,X:q.X,hide:R.hide})}
 function paint(){const p=R.p,q=forced(p,R.N),Q=v=>R.hide?'؟':v,fr=peak(p),n0=1/period0('spring',p),mx=peakX(p),on=R.on,cv=(z,o)=>({f:x=>forced(z,x).X*100,n:400,...o}),it=[],vs=[...R.tr.map(z=>z.p),p,...(on.all?HS.map(([h])=>({...p,h})):[])];
  R.RA=Math.max(R.RA,mx);R.y=Math.max(R.y,...vs.map(z=>peakX(z)*100));pl.axes({x1:2,y1:R.y,xl:'N (Hz)',yl:'X (cm)'});
  const yT=(()=>{const s=MH.nice(R.y/5);return Math.ceil(R.y/s-1e-9)*s})();
  if(on.n0)it.push({v:n0,color:C.per,dash:'6 5',width:2.2},{text:svgSym('N','0'),x:n0,y:yT,dx:8,dy:16,color:C.per});
  if(on.nr&&fr)it.push({v:fr,color:C.P,dash:'2 5',width:2.4},{text:svgSym('N','r'),x:fr,y:yT,dx:-8,dy:16,anchor:'end',color:C.P});
  if(on.all)for(const[h,,c]of HS)it.push(cv({...p,h},{color:c,width:2.2,dash:'7 4'}));
  for(const z of R.tr)it.push(cv(z.p,{from:z.lo,to:z.hi,color:Math.abs(z.p.m-p.m)+Math.abs(z.p.k-p.k)<1e-9?hue(z.p.h):'var(--soft)'}));if(on.full)it.push(cv(p,{color:hue(p.h)}));
  for(const z of R.pts)it.push({dots:[[z.N,z.X*100]],color:Math.abs(z.p.m-p.m)+Math.abs(z.p.k-p.k)<1e-9?hue(z.p.h):'var(--soft)',r:5});it.push({dots:[[R.N,q.X*100]],color:hue(p.h),r:7.5});pl.draw(it);move();
  F.N.set(R.N);for(const k of['h','m','k'])F[k].set(p[k]/F[k].mul);sg.set(p.h);sw.setAttribute('aria-pressed',R.sweep);
  const nar=pl.svg.clientWidth<560,leg=on.all?HS.map(([,n,c])=>`<span style="color:${c}">${n}</span>`).join(' ')+(nar?' ':' · '):'';
  st.cap.innerHTML=leg+(!fr?nar&&leg?'دون تجاوب':'لا يحدث تجاوب: التخامد كبير جدا':q.X>.97*mx?`<span style="color:var(--red)">${p.h/Math.sqrt(p.k*p.m)<.2?'تجاوب حاد':'تجاوب'}${nar&&leg?'':': السعة عظمى'}</span>`:nar&&leg?'':'النظام الدائم');
  out.set([[C.per,'N',MH.giv(R.N,2)+' Hz'],[C.x,'X',Q(fix(q.X*100,MH.dig(q.X*100,1)))+' cm'],...(on.n0?[[C.per,N0,Q(fix(n0,2))+' Hz']]:[]),...(on.nr?[[C.P,Nr,fr?Q(fix(fr,2))+' Hz':'—']]:[])]);
  bar.set({on:loop.on,text:''});hide.textContent=R.hide?'أظهر القيم':'أخفِ القيم'}
 if(api.calm)R.run=false;if(R.run)loop.start();paint();return st.watch(move)}

// ---------- equations ----------
function eqs(el,api){systems(MH.node(el,'<div style="max-width:22rem;margin-bottom:14px"></div>'),api);const P=S.k==='pend',col=(c,s)=>`<span style="color:${c}">${s}</span>`;
 const damp={title:'مع احتكاك '+m('f = −h·v'),eq:P?`${ddt('θ',2)} + ${frac('h','m')}·${ddt('θ')} + ${frac('g','l')}·sin θ = 0`:`${ddt('x',2)} + ${frac('h','m')}·${ddt('x')} + ${frac('k','m')}·x = 0`,note:P?`احتكاك ضعيف: نظام شبه دوري، السعة تتناقص. احتكاك كبير: نظام لا دوري، دون اهتزاز.`:`شبه دوري إذا كان ${m(`h &lt; 2${rt('k·m')}`)}، حرج عند التساوي، ولا دوري إذا كان أكبر.`};
 MH.equations(el,P?[{title:'المعادلة التفاضلية دون احتكاك',eq:`${ddt('θ',2)} + ${frac('g','l')}·sin θ = 0`,note:`للسعات الصغيرة (حوالي ${m('10°')} أو أقل): ${m('sin θ ≈ θ')} بالراديان.`},{title:'الحل والدور الذاتي (سعة صغيرة)',eq:`θ = ${thm}·cos(${frac('2π',T0)}·t + φ)<div style="margin-top:12px">${col(C.per,`${T0} = 2π·${rt('l/g')}`)}</div>`,note:'الدور لا يتعلق بالكتلة ولا بالسعة الصغيرة.'},{title:'الطاقة',eq:`E = ${col(C.v,`${frac('1','2')}·m·v<sup>2</sup>`)} <span style="white-space:nowrap">+ ${col(C.P,'m·g·l·(1 − cos θ)')}</span>`,note:'ثابتة إذا أهملنا الاحتكاك.'},damp]
 :[{title:'المعادلة التفاضلية دون احتكاك',eq:`${ddt('x',2)} + ${frac('k','m')}·x = 0`,note:'من القانون الثاني لنيوتن على المحور الأفقي.'},{title:'الحل والدور الذاتي',eq:`x = ${Xm}·cos(${frac('2π',T0)}·t + φ)<div style="margin-top:12px">${col(C.per,`${T0} = 2π·${rt('m/k')}`)}</div>`,note:'الدور لا يتعلق بالسعة.'},{title:'الطاقة',eq:`E = ${col(C.v,`${frac('1','2')}·m·v<sup>2</sup>`)} + ${col(C.T,`${frac('1','2')}·k·x<sup>2</sup>`)}`,note:`دون احتكاك: ${m(`E = ½·k·${Xm}<sup>2</sup>`)} ثابتة.`},damp,{title:'التجاوب',eq:`${Nr} = ${rt(`${N0}<sup>2</sup> − 2·(λ/2π)<sup>2</sup>`)}`,note:`مع ${m('λ = h/2m')} و ${m(`${N0} = 1/${T0}`)}. تخامد ضعيف: ${m(`${Nr} ≈ ${N0}`)}. تخامد أكبر: تواتر التجاوب أصغر من ${m(N0)}.`}])}

MH.add({id:'osc',title:'الاهتزازات والتجاوب',physics:{w0,lam,period0,pseudo,regime,spring,pendT,traj,forced,peak,turns,envelope,slope},pages:[{id:'lab',label:'التجربة',render:lab},{id:'period',label:'قياس الدور',render:per},{id:'reson',label:'التجاوب',render:reson},{id:'eq',label:'المعادلات',render:eqs}]});
