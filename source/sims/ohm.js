// الدارة وقانون أوم: three one-screen benches (circuit, meters, Ohm's law) and a theory page.
const {m,sub,fix,svgSym,tag,dim}=MH;
const C={I:'var(--red)',U:'var(--pen)',R:'var(--ink)',s:'var(--violet)'};
// ---------- physics (SI) ----------
// Lamps are fixed resistors. A wire is 0,1 mΩ and a gap 10 MΩ (also a voltmeter), so nothing is ever divided by zero.
// Cells are almost ideal (0,1 mΩ) so that 3 cells read 4,50 V; 15 Ω lamps give round currents (100, 200, 300 mA).
const E1=1.5,R1C=1e-4,RL=15,WIRE=1e-4,OPEN=1e7,IF=1;
// Nodal analysis. Branch [a,b,R,E]: current from a to b is (Va − Vb + E)/R. Node 0 is the reference. Returns node voltages and branch currents.
function solve(n,br){const A=Array.from({length:n},()=>Array(n+1).fill(0));
 for(const[a,b,R,E=0]of br){const g=1/R;if(a){A[a][a]+=g;A[a][b]-=g;A[a][n]-=E*g}if(b){A[b][b]+=g;A[b][a]-=g;A[b][n]+=E*g}}
 for(let i=1;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];for(let j=1;j<n;j++)if(j!==i){const f=A[j][i]/A[i][i];for(let k=i;k<=n;k++)A[j][k]-=f*A[i][k]}}
 const V=[0];for(let i=1;i<n;i++)V[i]=A[i][n]/A[i][i];return{V,I:br.map(([a,b,R,E=0])=>(V[a]-V[b]+E)/R)}}
// c={cells,n,par,K,out:[..],short:'no'|'L1'|'G',blown,fuse}. Node 1: + pole after the fuse, node 2: after K.
// U: voltage of the cells, Ul: voltage of each lamp, hot: short circuit without a fuse.
function lamps(c){const par=c.par&&c.n>1,br=[[0,1,c.cells*R1C,c.cells*E1],[1,2,c.K?WIRE:OPEN]],id=['g','K'],ends=[];let N=3;const add=(k,a,b,R)=>{br.push([a,b,R]);id.push(k)};
 if(par)for(let i=0;i<c.n;i++){const x=N++;add('k'+i,2,x,WIRE);add('l'+i,x,0,c.out[i]?OPEN:RL);ends.push([x,0])}
 else for(let i=0,x=2;i<c.n;i++){const y=i===c.n-1?0:N++;add('l'+i,x,y,c.out[i]?OPEN:RL);ends.push([x,y]);x=y}
 if(c.short==='G')add('s',1,0,WIRE);if(c.short==='L1')add('s',...ends[0],WIRE);
 const s=solve(N,br),I={},peak=s.I[0],over=peak>IF,blow=!c.blown&&c.fuse!==false&&over,dead=c.blown||!c.K;id.forEach((k,j)=>I[k]=c.blown||Math.abs(s.I[j])<1e-5?0:s.I[j]);
 const hot=over&&!c.blown&&!blow;if(hot)for(const k in I)if(!'gs'.includes(k)&&(c.short==='G'||k[0]==='l'))I[k]=0; // with real cells the short circuit leaves almost no voltage for the lamps
 return{I,U:c.blown?c.cells*E1:hot?0:s.V[1],Ul:ends.map(([a,b])=>dead||hot?0:s.V[a]-s.V[b]),P:ends.map((_,i)=>RL*(c.out[i]?0:I['l'+i])**2),peak,blow,hot}}
// Two different lamps on one generator. Meter positions: w0 w1 w2 in the wires, p0 (generator) p1 p2 (lamps) in parallel. at={w0:'A',p1:'V',...}
function meters(par,at,{U:E=6,R1=20,R2=30}={}){const w=k=>at[k]==='V'?OPEN:WIRE,id=['g','w0','l1','w1','l2','w2'],G=[0,1,R1C,E],
 br=par?[G,[1,2,w('w0')],[3,0,R1],[2,3,w('w1')],[4,0,R2],[2,4,w('w2')]]:[G,[1,2,w('w0')],[2,3,R1],[3,4,w('w1')],[4,5,R2],[5,0,w('w2')]],
 pr=par?{p0:[1,0],p1:[3,0],p2:[4,0]}:{p0:[1,0],p1:[2,3],p2:[4,5]};
 for(const k in pr)if(at[k]){br.push([...pr[k],at[k]==='A'?WIRE:OPEN]);id.push(k)}
 const s=solve(par?5:6,br),I={},V={},blown=s.I[0]>IF;id.forEach((k,j)=>{I[k]=blown||Math.abs(s.I[j])<1e-5?0:s.I[j];V[k]=blown?0:s.V[br[j][0]]-s.V[br[j][1]]});
 if(blown&&at.p0==='V')V.p0=E; // the voltmeter is on the generator side of the melted fuse
 return{I,U:V,P:[R1*I.l1**2,R2*I.l2**2],blown,peak:s.I[0]}}
const glow=(P,max=E1*E1*9/RL)=>Math.min(1,Math.sqrt(P/max)); // brightness index, increases with the computed power
const ohm=(U,R)=>U/R;

// ---------- drawing ----------
const T=(x,y,s,o='')=>`<text x="${x}" y="${y}" text-anchor="middle" ${o}>${s}</text>`,B='style="font-weight:600"';
const wires=(d,w=2.6)=>`<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="${w}" stroke-linejoin="round"/>`;
const dots=(k,d)=>`<path data-i="${k}" d="${d}" fill="none" stroke="var(--red)" stroke-width="7" stroke-linecap="round" stroke-dasharray="0 22" opacity="0"/>`;
const node=(x,y)=>`<circle cx="${x}" cy="${y}" r="4.5" fill="var(--ink)"/>`;
// arrow head lying on a wire: direction of the current
const head=(x,y,a)=>`<path transform="translate(${x} ${y}) rotate(${a})" d="M11 0L-7 -9V9z" fill="var(--red)"/>`;
const at=(x,y,k,s)=>`<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
// dots move along each branch at a speed proportional to its current (k px/s per ampere)
function flow(svg,I,ph,dt,k=300){for(const p of svg.querySelectorAll('[data-i]')){const q=p.dataset.i,i=I[q]||0;ph[q]=(ph[q]||0)-Math.max(-330,Math.min(330,k*i))*dt;p.setAttribute('stroke-dashoffset',(ph[q]%22).toFixed(1));p.setAttribute('opacity',Math.abs(i)*k<1?0:.95)}}
function lamp(x,y,k,real,out){const halo=(cy)=>k<.02?'':`<circle cx="${x}" cy="${cy}" r="${20+15*k}" fill="var(--glow)" opacity="${(.12+.45*k).toFixed(2)}"/>`;
 if(!real){const cy=out?y-34:y;return halo(y)+(out?`<path d="M${x-17} ${y}H${x+17}" stroke="var(--paper)" stroke-width="8"/>${node(x-18,y)}${node(x+18,y)}`:'')+`<g fill="none" stroke="var(--ink)" stroke-width="2.6"><circle cx="${x}" cy="${cy}" r="17" fill="var(--paper)" ${out?'stroke-dasharray="5 4"':''}/>${k>.02?`<circle cx="${x}" cy="${cy}" r="17" fill="var(--glow)" fill-opacity="${k.toFixed(2)}"/>`:''}<path d="M${x-12} ${cy-12}l24 24M${x+12} ${cy-12}l-24 24"/></g>`}
 let ray='';if(k>.02)for(let a=-160;a<=-20;a+=35){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);ray+=`M${(x+c*23).toFixed(1)} ${(y-36+s*23).toFixed(1)}l${(c*(3+9*k)).toFixed(1)} ${(s*(3+9*k)).toFixed(1)}`}
 return halo(y-36)+`<path d="${ray||'M0 0'}" stroke="var(--red)" stroke-width="2.6" stroke-linecap="round" opacity="${(.3+.7*k).toFixed(2)}"/><g ${out?`transform="translate(-24 -10) rotate(-32 ${x} ${y-20})"`:''} fill="none" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round"><path d="M${x-9} ${y-14}C${x-9} ${y-22} ${x-18} ${y-26} ${x-18} ${y-36}a18 18 0 0 1 36 0C${x+18} ${y-26} ${x+9} ${y-22} ${x+9} ${y-14}z" fill="var(--paper)"/><path d="M${x-9} ${y-14}C${x-9} ${y-22} ${x-18} ${y-26} ${x-18} ${y-36}a18 18 0 0 1 36 0C${x+18} ${y-26} ${x+9} ${y-22} ${x+9} ${y-14}z" fill="var(--glow)" fill-opacity="${k.toFixed(2)}"/><path d="M${x-5} ${y-15}V${y-34}l5 5l5-5V${y-15}" stroke="${k>.02?'var(--red)':'var(--soft)'}" stroke-width="2"/><path d="M${x-8} ${y-14}H${x+8}V${y-4}H${x-8}z" fill="var(--sky)"/></g><path d="M${x-14} ${y-7}H${x+14}V${y+7}H${x-14}z" fill="var(--peach)" stroke="var(--ink)" stroke-width="2.6" stroke-linejoin="round"/>`}
function sw(x,y,on,real){return`<g transform="translate(${x} ${y})">${real?'<rect x="-29" y="-9" width="58" height="18" rx="5" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.2"/>':'<path d="M-19 0H19" stroke="var(--paper)" stroke-width="9"/>'}<path d="M-20 0L${on?'20 0':'14 -22'}" stroke="var(--red)" stroke-width="4.5" stroke-linecap="round"/><circle cx="-20" r="4.5" fill="var(--ink)"/><circle cx="20" r="4.5" fill="var(--ink)"/></g>`}
// + pole on the left
function cells(cx,y,n,real){let s='';const w=real?50:30;for(let i=0;i<n;i++){const x=cx+(i-(n-1)/2)*w;
 s+=real?`<path d="M${x-22} ${y-6}h-4v12h4z" fill="var(--ink)"/><rect x="${x-22}" y="${y-15}" width="46" height="30" rx="3" fill="var(--pen)" stroke="var(--ink)" stroke-width="2.4"/><path d="M${x-21} ${y-14}h15v28h-15z" fill="var(--red)"/><path d="M${x-18} ${y}h9M${x-13.5} ${y-4.5}v9M${x+7} ${y}h10" stroke="var(--btnt)" stroke-width="2.4"/>`
 :`<path d="M${x-4} ${y}H${x+5}" stroke="var(--paper)" stroke-width="9"/><path d="M${x-5} ${y-17}V${y+17}" stroke="var(--ink)" stroke-width="2.6"/><path d="M${x+5} ${y-9}V${y+9}" stroke="var(--ink)" stroke-width="6"/>`}
 if(!real)s+=T(cx-(n-1)*15-17,y-9,'+')+T(cx+(n-1)*15+20,y-9,'−');return s}
function fuse(x,y,blown,real){return`<rect x="${x-22}" y="${y-9}" width="44" height="18" rx="${real?5:0}" fill="${real?'var(--sky)':'var(--paper)'}" stroke="var(--ink)" stroke-width="2.4"/><path d="${blown?`M${x-22} ${y}h13l4-5M${x+22} ${y}h-13l-4 5`:`M${x-22} ${y}h44`}" stroke="${blown?'var(--red)':'var(--ink)'}" stroke-width="2.4" fill="none"/>`+(real?`<path d="M${x-23} ${y-10}h8v20h-8zM${x+15} ${y-10}h8v20h-8z" fill="var(--ink)"/>`:'')+(blown?`<path d="M${x-9} ${y-15}l-4-8M${x} ${y-16}v-10M${x+9} ${y-15}l4-8" stroke="var(--red)" stroke-width="3" stroke-linecap="round"/>`:'')}
const tap=(k,x,y,w,h,label,on,inner)=>`<g class="tap" role="button" tabindex="0" data-k="${k}" aria-label="${label}" ${on==null?'':`aria-pressed="${on}"`}><rect class="hit" x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="9" fill="transparent"/>${inner}</g>`;
// taps on a drawing that is redrawn after each change: keep the keyboard focus
function taps(svg,f){svg.setAttribute('role','group');const run=e=>{const g=e.target.closest('.tap');if(!g)return;const k=g.dataset.k,key=e.type==='keydown';f(k);if(key)svg.querySelector(`[data-k="${k}"]`)?.focus()};
 svg.onclick=run;svg.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();run(e)}}}

const dI=x=>x&&Math.abs(x)<9.95?2:0; // decimals of a reading in mA: a small current is never shown as 0
const mA=v=>fix(v*1e3,dI(v*1e3))+' mA',Vt=v=>fix(v,2)+' V';
const rem=()=>parseFloat(getComputedStyle(document.documentElement).fontSize);
const danger=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M0 -17L19 15H-19z" fill="var(--paper)" stroke="var(--red)" stroke-width="3.4" stroke-linejoin="round"/><path d="M0 -6V5M0 9.6v.4" stroke="var(--red)" stroke-width="3.6" stroke-linecap="round"/></g>`;
// Lab circuit, in screen pixels. o={on:{dir,I,U},real,hide,names,title}. Current leaves the + pole (left) and turns clockwise.
function circuit(svg,c,r,o){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
 const par=c.par&&c.n>1,n=c.n,real=o.real,big=W>560,mini=!!o.names,x0=big?64:mini?18:24,x1=W-x0,w=x1-x0,yb=H-(o.on.U?60:44)-(rem()>16?9:0),kd=big?1.3:Math.min(1,w/330),top=o.title?26:0,g=r.P.map(p=>glow(p)),X=q=>x0+q*w,xc=X(.5),xf=X(big?.18:c.cells>2?.165:.2),xk=X(big?.82:.88);
 const live=!c.blown&&!r.hot,sy=(a,i)=>svgSym(a,i+1),val=(s,v)=>o.names?s:`${s} = ${o.hide?'؟':v}`;
 const xa=xf-(c.fuse?24*kd+9:0),half=(n=>real?25*n+4:15*n+24)(c.cells)*kd,xb=Math.min((xc+half+xk-24*kd)/2+2,xk-24*kd-3);let k,ys,s='',d='',wr,un='';
 const Lt=(i,x,y)=>{const p=at(x,y,k,lamp(0,0,g[i],real,c.out[i]));return(o.names||o.still?p:tap('L'+i,x,y-(real?26*k:0),Math.max(48,62*k),Math.max(50,74*k),`المصباح ${i+1}: ${c.out[i]?'منزوع، اضغط لإرجاعه':'اضغط لنزعه'}`,null,p))+(mini&&par?tag(x-20*k-3,y-9,sy('L',i),'var(--ink)','end'):tag(x+21*k+4,y-(real?12:10+8*k),sy('L',i),'var(--ink)','start'))};
 const loop=(x,y,h)=>{const e=(real?30:32)*k+6,p=`M${x-e} ${y}V${y+h}H${x+e}V${y}`;return`<path d="${p}" fill="none" stroke="${C.s}" stroke-width="5" stroke-linejoin="round"/>${dots('s',p)}${node(x-e,y)}${node(x+e,y)}`};
 const run=(x,y,a,b,key)=>{const e=(real?30:32)*k+6;return c.short==='L1'&&key===0?dots(par?'k0':'K',`M${a} ${y}H${x-e}`)+dots('l0',`M${x-e} ${y}H${x+e}`)+dots(par?'k0':'K',`M${x+e} ${y}H${b}`):dots(par?'k'+key:'K',`M${a} ${y}H${b}`)};
 if(par){k=real?Math.min(big?1.45:.95,(yb-top-74-(n-1)*24)/(68+66*(n-1))):Math.min(big?1.15:.95,(yb-top-78-(n-1)*20)/(34+40*(n-1)));const y1=top+(real?68*k+4:34*k+(rem()>16?14:8)),step=(yb-48-22-y1)/(n-1),xs=big?xc:X(.475);ys=[...Array(n).keys()].map(i=>y1+i*step);
  wr=`M${x0} ${yb}V${ys[0]}H${x1}V${yb}z`+ys.slice(1).map(y=>`M${x0} ${y}H${x1}`).join('');
  d=dots('K',`M${xa} ${yb}H${x0}V${ys[n-1]}`)+dots('K',`M${x1} ${ys[n-1]}V${yb}H${xb}`);
  for(let i=0;i<n-1;i++)d+=dots('u'+i,`M${x0} ${ys[i+1]}V${ys[i]}`)+dots('u'+i,`M${x1} ${ys[i]}V${ys[i+1]}`);
  ys.forEach((y,i)=>{d+=run(xs,y,x0,x1,i);if(i)s+=node(x0,y)+node(x1,y);if(c.short==='L1'&&!i)s+=loop(xs,y,real?17:17*k+7);s+=Lt(i,xs,y);
   const e=(big?34:30)*k,hx=x0+(big?34:16);if((o.on.dir||o.on.I)&&r.I['k'+i])s+=head(hx,y,0);
   if(o.on.I&&live)un+=tag(hx+(big?20:0)-(big?0:8),y-13,val(sy('I',i),mA(r.I['k'+i])),C.I,'start');
   if(o.on.U&&live){const yd=y+(real?14:17*k+9);un+=(c.short==='L1'&&!i?'':dim(xs-e,yd,xs+e,yd,'',C.U))+tag(xs+e+(big?8:6),y+(real?21:24),val(sy('U',i),Vt(r.Ul[i])),C.U,'start')}});
  if((o.on.dir||o.on.I)&&r.I.K&&live){const yi=(ys[n-1]+yb)/2;s+=head(x0,yi,-90)+head(x1,yi,90);if(o.on.I)un+=tag(x0+15,yi+(real?5:9),val('I',mA(r.I.K)),C.I,'start')}
  else if(o.on.I&&live)un+=tag(x0+15,(ys[n-1]+yb)/2+5,val('I',mA(0)),C.I,'start')}
 else{k=real?Math.min(big?1.6:1.15,(yb-top-(o.on.U?rem()>16?152:120:90))/72,w/n/62):Math.min(big?1.5:1.1,w/n/62);const y=top+(real?72*k+4:Math.max(34*k+10,(H-top)*.2)),xs=[...Array(n).keys()].map(i=>x0+w*(i+.5)/n*(1)),sp=w/n;wr=`M${x0} ${yb}V${y}H${x1}V${yb}z`;
  if(c.short==='L1')d=dots('K',`M${xa} ${yb}H${x0}V${y}`)+run(xs[0],y,x0,x1,0)+dots('K',`M${x1} ${y}V${yb}H${xb}`);else d=dots('K',`M${xa} ${yb}H${x0}V${y}H${x1}V${yb}H${xb}`);
  xs.forEach((x,i)=>{const sh=c.short==='L1'&&!i,h=real?22:17*k+9;if(sh)s+=loop(x,y,h);s+=Lt(i,x,y);if(o.on.U&&live){const yd=y+(real?22:17*k+12)+(sh?h-6:0),e=Math.min(40*k,sp/2-5);un+=dim(x-e,yd,x+e,yd,'',C.U)+tag(x,yd+25,sp<108&&!o.names?(o.hide?'؟':Vt(r.Ul[i])):val(sy('U',i),Vt(r.Ul[i])),C.U)}});
  const yi=yb-(big?62:58);if((o.on.dir||o.on.I)&&r.I.K&&live)s+=head(x0,yi,-90)+head(x1,yi,90);
  if(o.on.I&&live){const t=val('I',mA(r.I.K));const yt=yi+(mini?rem()>16?22:12:6);un+=tag(x0+15,yt,t,C.I,'start')+tag(x1-15,yt,t,C.I,'end')}}
 d+=dots('g',`M${xb} ${yb}H${xa}`);
 const z=Math.max(34,29*kd+7);
 if(c.short==='G'){const p=`M${xa} ${yb}V${yb-z}H${xb}V${yb}`;s+=`<path d="${p}" fill="none" stroke="${C.s}" stroke-width="5" stroke-linejoin="round"/>${dots('s',`M${xa} ${yb}V${yb-z}H${xb}V${yb}`)}`+node(xa,yb)+node(xb,yb)}
 if(c.fuse)s+=at(xf,yb,kd,fuse(0,0,c.blown,real))+(o.names?'':T(xf,yb+15*kd+16,'1 A',B));
 s+=at(xc,yb,kd,cells(0,0,c.cells,real));
 const K=at(xk,yb,kd,sw(0,0,c.K,real));s+=(o.names||o.still?K:tap('K',xk,yb-6,Math.max(56,60*kd),56,'القاطعة',c.K,K))+T(xk,yb+15*kd+16,'K',B);
 if(c.blown||r.hot)s+=danger(c.short==='G'?xc:big?X(.3):X(.3),c.short==='G'?yb-z-4:yb-z-2);
 if(o.on.U)un+=dim(xc-half,yb+20*kd+8,xc+half,yb+20*kd+8,'',C.U)+tag(xc,yb+20*kd+30,r.hot?'U ≈ 0 V':val('U',Vt(r.U)),C.U);
 if(o.title)un+=`<text x="${W-10}" y="22" text-anchor="end" ${B}>${o.title}</text>`+tag(10,22,r.hot?'I ≫ 1 A':val('I',mA(r.I.K)),C.I,'start');
 svg.innerHTML=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`+wires(wr,real?4.5:2.8)+`<g ${o.on.dir?'':'visibility="hidden"'}>${d}</g>`+(o.on.dir?s:s.replace(/<path data-i.*?\/>/g,''))+un}

const NAME={A:'الأمبيرمتر',V:'الفولطمتر'},right=(k,t)=>(t==='A')===(k[0]==='w');
const gen=(x,y,v)=>`<circle cx="${x}" cy="${y}" r="20" fill="var(--paper)" stroke="var(--ink)" stroke-width="2.8"/>`+(v?`<path d="M${x-21} ${y+22}L${x+24} ${y-25}m-11 4l11-4l-3 11" stroke="var(--ink)" stroke-width="2.4" fill="none"/>`:'')+T(x-(v?6:0),y+(v?1:6),'G',B)+T(x-31,y-9,'+',B)+T(x+31,y-9,'−',B);
const dial=(x,y,t,r,bad)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="var(--paper)" stroke="${t==='A'?C.I:C.U}" stroke-width="3.6" ${bad?'stroke-dasharray="7 5"':''}/>`+T(x,y+7,t,`style="fill:${t==='A'?C.I:C.U};font-weight:600;font-size:1.25rem"`);
// Meter circuit. o={par,at,r,hide,dir}
function schema(svg,o){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const{par,at:a,r}=o,big=W>560,q=big?22:20,x0=big?60:28,x1=W-x0,w=x1-x0,X=f=>x0+f*w,yb=H-32,xg=X(.5),xf=X(big?.16:.17);
 let P,ls,wr,d,s='',e=big?58:37;
 if(par){const v1=big?32:56,y1=v1+(big?52:50),v2=big?y1+58:y1+76,y2=v2+(big?46:50),xl=X(big?.74:.72),xm=X(big?.24:.28),yp=yb-(big?46:54);ls=[[xl,y1],[xl,y2]];
  P={w0:[x0,(y2+yb)/2-(big?0:14)],w1:[xm,y1],w2:[xm,y2],p0:[xg,yp],p1:[xl,v1],p2:[xl,v2]};
  wr=`M${x0} ${y1}V${yb}H${x1}V${y1}zM${x0} ${y2}H${x1}`;
  d=dots('g',`M${x1} ${y2}V${yb}H${x0}V${P.w0[1]}`)+dots('w0',`M${x0} ${P.w0[1]}V${y2}`)+dots('w1',`M${x0} ${y2}V${y1}H${xl-e}`)+dots('l1',`M${xl-e} ${y1}H${xl+e}`)+dots('w1',`M${xl+e} ${y1}H${x1}V${y2}`)+dots('w2',`M${x0} ${y2}H${xl-e}`)+dots('l2',`M${xl-e} ${y2}H${xl+e}`)+dots('w2',`M${xl+e} ${y2}H${x1}`);s+=node(x0,y2)+node(x1,y2)}
 else{const v=big?56:58,y=v+(big?60:56),l1=X(.25),l2=X(.75),ym=(y+yb)/2-(big?0:10);ls=[[l1,y],[l2,y]];P={w0:[x0,ym],w1:[X(.5),y],w2:[x1,ym],p0:[xg,yb-54],p1:[l1,v],p2:[l2,v]};
  wr=`M${x0} ${y}V${yb}H${x1}V${y}z`;d=dots('g',`M${x1} ${ym}V${yb}H${x0}V${ym}`)+dots('w0',`M${x0} ${ym}V${y}H${l1-e}`)+dots('l1',`M${l1-e} ${y}H${l1+e}`)+dots('w1',`M${l1+e} ${y}H${l2-e}`)+dots('l2',`M${l2-e} ${y}H${l2+e}`)+dots('w2',`M${l2+e} ${y}H${x1}V${ym}`)}
 for(const k of['p0','p1','p2']){const[x,y]=P[k],on=a[k],c=k==='p0'?yb:ls[+k[1]-1][1],h=k==='p0'?(big?62:44):e,p=`M${x-h} ${c}V${y}H${x+h}V${c}`;s+=`<path d="${p}" fill="none" stroke="${on?'var(--ink)':'var(--edge)'}" stroke-width="${on?2.4:1.8}" ${on?'':'stroke-dasharray="3 6"'}/>`+(on==='A'&&o.dir?dots(k,p):'')+(on?node(x-h,c)+node(x+h,c):'')}
 ls.forEach(([x,y],i)=>{s+=at(x,y,big?1.2:1,lamp(0,0,glow(r.P[i],2)))+(par?tag(x+(big?-26:20),y+24,svgSym('L',i+1),'var(--ink)',big?'end':'start'):tag(x,y+(big?46:42),svgSym('L',i+1),'var(--ink)'))});
 s+=at(xf,yb,big?1.15:.9,fuse(0,0,r.blown))+gen(xg,yb);
 for(const k in P){const[x,y]=P[k],t=a[k],bad=t&&!right(k,t),gg=t?dial(x,y,t,q,bad):`<circle cx="${x}" cy="${y}" r="15" fill="var(--paper)" stroke="var(--edge)" stroke-width="2" stroke-dasharray="4 4"/><path d="M${x-6} ${y}h12M${x} ${y-6}v12" stroke="var(--soft)" stroke-width="2.4"/>`;
  s+=tap(k,x,y,50,50,`${k[0]==='w'?'موضع في السلك':'موضع بين طرفي '+(k==='p0'?'المولد':'المصباح '+k[1])}${t?'، فيه '+NAME[t]:'، فارغ'}`,null,gg);
  if(t){const v=t==='A'?mA(r.I[k]):Vt(r.U[k]),nm=svgSym(t==='A'?'I':'U',k[1]==='0'?'':k[1]),c=t==='A'?C.I:C.U,z=o.hide?'؟':v,tx=bad?z:`${nm} = ${z}`;
   s+=k==='w0'?tag(x+q+8,y+6,tx,c,'start'):k==='w2'&&!par?tag(x-q-8,y+6,tx,c,'end'):k==='w1'&&!par?tag(x,y+q+22,tx,c):par&&(k==='p0'||big&&k[0]==='p')?tag(x+q+7,y-9,tx,c,'start'):tag(x,y-q-9,tx,c)}}
 svg.innerHTML=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`+wires(wr,2.8)+(o.dir?d:'')+s}

// Ohm's law circuit. o={U,R,I,q(name,value),dir}
function bench(svg,o){const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const x0=26,x1=W-34,xc=(x0+x1)/2,yv=36,y=Math.min(104,H*.36),yb=H-34,ya=(y+yb)/2+4,e=62;
 svg.innerHTML=`<rect width="${W}" height="${H}" fill="var(--paper)"/>`+wires(`M${x0} ${y}H${x1}V${yb}H${x0}zM${xc-e} ${y}V${yv}H${xc+e}V${y}`,2.8)+(o.dir?dots('g',`M${xc} ${yb}H${x0}V${y}H${x1}V${yb}z`)+head(x0,ya,-90):'')
 +`<rect x="${xc-37}" y="${y-14}" width="74" height="28" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.8"/>`+tag(xc,y+40,o.q('R',fix(o.R,0)+' Ω'),C.R)+node(xc-e,y)+node(xc+e,y)
 +dial(xc,yv,'V',21)+tag(xc+27,yv-9,o.q('U',fU()+' V'),C.U,'start')+dial(x1,ya,'A',21)+tag(x1-29,ya+6,o.q('I',fI()+' mA'),C.I,'end')+gen(xc,yb-2,1)}

// ---------- state ----------
const fresh=()=>({cells:3,n:1,par:false,K:false,out:[false,false,false],short:'no',blown:false,fuse:true,sym:false,hide:false,keep:null,on:{dir:true,I:false,U:false,fuse:true}});
const ALL={w0:'A',w1:'A',w2:'A',p0:'V',p1:'V',p2:'V'};
const mfresh=()=>({par:false,dev:'A',at:{...ALL},last:null,U:6,R1:20,R2:30,hide:true,on:{dir:true,law:false}});
const qfresh=()=>({ask:'I',U:3,R:120,I:.025,sets:{},keep:null,x1:50,y1:6,hide:false,on:{dir:true,read:true,line:false,slope:false}});
let S=fresh(),M=mfresh(),Q=qfresh();
const scene=(el,label,cls='')=>MH.node(el,`<svg class="scene ${cls}" role="group" aria-label="${label}"></svg>`);
const watch=(els,f)=>{const o=new ResizeObserver(f);els.forEach(e=>o.observe(e));return()=>o.disconnect()};
const status=el=>MH.node(el,'<p class="say" role="status"></p>');

// ---------- pages ----------
function lab(el,api){const{ctl:c,main:a}=MH.bench(el),L=i=>m(sub('L',i)),ph=[{},{}];let r,k;
 const duo=MH.node(a,'<div class="duo"></div>'),svg=scene(duo,'دارة كهربائية: أعمدة وفاصمة وقاطعة ومصابيح'),old=scene(duo,'الدارة المثبّتة للمقارنة');
 const bar=MH.node(a,'<div class="play"></div>'),go=MH.button(bar,{label:'',main:1,on(){if(S.blown||r.hot){if(S.short!=='no')S.short='no';else S.blown=false}else S.K=!S.K;upd()}});
 MH.button(bar,{label:'من جديد',on(){Object.assign(S,{K:false,out:[false,false,false],short:'no',blown:false});upd()}});const msg=status(bar);
 const out=MH.strip(a),eq=MH.node(a,'<div></div>'),tools=MH.tools(a);
 const hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;upd()}}),keep=MH.button(tools,{label:'',on(){S.keep=S.keep?null:{cells:S.cells,n:S.n,par:S.par,K:S.K,out:[...S.out],short:S.short,blown:S.blown,fuse:S.fuse};upd()}});
 MH.toggle(tools,{label:'رموز نظامية',value:S.sym,on:v=>{S.sym=v;upd()}});
 const n123=[1,2,3].map(v=>({v,label:m(v)})),seg=(label,key,options)=>MH.seg(c,{label,value:S[key],options,on:v=>{S[key]=v;upd()}});
 MH.line(c,'عدد المصابيح');const ns=seg('عدد المصابيح','n',n123);
 // with one lamp there is nothing to connect: the choice is not shown
 const pt=MH.line(c,'طريقة الربط'),ps=seg('طريقة الربط','par',[{v:false,label:'على التسلسل'},{v:true,label:'على التفرع'}]);MH.line(c,`عدد الأعمدة (${m('1,5 V')} لكل عمود)`);seg('عدد الأعمدة','cells',n123);
 MH.show(c,[['dir','جهة التيار',C.I],['fuse','الفاصمة'],['I','شدة التيار '+m('I'),C.I],['U','التوتر '+m('U'),C.U]],S.on,q=>{if(q==='fuse'){S.fuse=S.on.fuse;S.blown=false}upd()});
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg cases"></div>');
 const wire=q=>()=>{if(S.short===q){S.short='no'}else{S.short=q;S.blown=false;S.K=true;if(q==='L1'){if(S.n===1)S.n=2;S.out[0]=false}}ns.set(S.n);upd()};
 const b1=MH.button(cs,{label:'',on(){const o=!S.out[0];S.out[0]=o;if(o){S.K=true;if(S.short==='L1')S.short='no'}upd()}}),b2=MH.button(cs,{label:'',on:wire('L1')}),b3=MH.button(cs,{label:'',on:wire('G')});
 MH.button(c,{label:'القيم الأصلية',on(){S=fresh();api.refresh()}});
 taps(svg,q=>{if(q==='K')S.K=!S.K;else{const i=+q[1];S.out[i]=!S.out[i];if(!i&&S.out[0]&&S.short==='L1')S.short='no'}upd()});
 const sums=(I,s)=>{if(s.par&&s.n>1){I.u0=I.k0;I.u1=I.k0+I.k1}},loop=api.loop(dt=>{const v=svg.clientWidth>560?430:300;flow(svg,r.I,ph[0],dt,v);if(k)flow(old,k.I,ph[1],dt,v)});
 function say(){const par=S.par&&S.n>1,no=S.out.slice(0,S.n).filter(x=>x).length;
  if(S.blown)return S.short==='no'?'الآن استبدل الفاصمة.':'<b class="no">انصهرت الفاصمة وحمت الدارة.</b>';
  if(r.hot)return'<b class="no">دارة مستقصرة دون فاصمة: شدة التيار كبيرة جدا. خطر!</b>';
  if(!S.K)return`القاطعة ${m('K')} مفتوحة: لا يمر التيار.`;
  if(no===S.n)return S.n===1?'نزعت المصباح: انفتحت الدارة.':'نزعت كل المصابيح: لا يمر التيار.';
  if(no)return par?'انقطع التيار في فرع واحد فقط. الباقي يتوهج كما كان.':'انفتحت الدارة: انطفأت كل المصابيح.';
  if(S.short==='L1')return`يمر التيار في السلك: ينطفئ ${L(1)} ويزداد توهج الباقي.`;
  if(S.n===1)return'الدارة مغلقة: يمر التيار ويتوهج المصباح.';
  return par?'على التفرع: ينقسم التيار بين الفروع.':'على التسلسل: يمر التيار نفسه في كل المصابيح.'}
 function paint(){const o={on:S.on,real:!S.sym,hide:S.hide};circuit(svg,S,r,{...o,title:k&&'الدارة الحالية'});flow(svg,r.I,ph[0],0);if(k){circuit(old,S.keep,k,{...o,title:'للمقارنة',still:1});flow(old,k.I,ph[1],0)}else old.innerHTML=''}
 function upd(){r=lamps(S);if(r.blow){S.blown=true;r=lamps(S)}sums(r.I,S);k=S.keep&&lamps(S.keep);if(k)sums(k.I,S.keep);
  old.toggleAttribute('hidden',!k);duo.classList.toggle('two',!!k);paint();pt.hidden=ps.el.hidden=S.n===1;
  go.textContent=S.blown||r.hot?S.short!=='no'?'انزع السلك':'استبدل الفاصمة':S.K?'افتح القاطعة':'أغلق القاطعة';msg.innerHTML=say();
  const h=v=>S.hide?'؟':v;out.set([[C.I,'I',r.hot?'≫ 1 A':h(fix(r.I.K*1e3,0))+(r.hot?'':' mA')],[C.U,'U',r.hot?'≈ 0 V':h(fix(r.U,2))+' V']]);
  const par=S.par&&S.n>1,ix=[1,2,3].slice(0,S.n),j=(q,z)=>`${q} = `+ix.map(i=>sub(q,i)).join(z);eq.innerHTML='';
  // the relations are those of the state on the screen: open circuit, L1 bypassed by the wire, short circuit
  const off=S.blown||!S.K,by=S.short==='L1'&&!par&&!off,rest=(q,z)=>`${q} = `+ix.slice(1).map(i=>sub(q,i)).join(z);
  MH.laws(eq,r.hot?[[C.I,'I ≫ 1 A'],[C.U,'U ≈ 0 V']]:by?[[C.I,`${rest('I',' = ')} , ${sub('I',1)} = 0`],[C.U,`${rest('U',' + ')} , ${sub('U',1)} = 0`]]
   :[[C.I,j('I',par?' + ':' = ')+(r.I.K?'':' = 0')],[C.U,off?ix.map(i=>sub('U',i)).join(' = ')+' = 0':j('U',par?' = ':' + ')]]);
  hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.keep?'احذف المقارنة':'ثبّت للمقارنة';
  b1.innerHTML=(S.out[0]?'أرجع ':'انزع ')+L(1);b2.innerHTML=S.short==='L1'?'انزع السلك':'استقصار '+L(1);b3.innerHTML=S.short==='G'?'انزع السلك':'استقصار العمود';for(const[b,on]of[[b1,S.out[0]],[b2,S.short==='L1'],[b3,S.short==='G']])b.setAttribute('aria-pressed',on)}
 upd();if(!api.calm)loop.start();return watch([svg,old],paint)}

function measure(el,api){const{ctl:c,main:a}=MH.bench(el),ph={};let r;const L=i=>m(sub('L',i));
 const svg=scene(a,'مخطط الدارة ومواضع أجهزة القياس','tall'),bar=MH.node(a,'<div class="play"></div>');
 const hide=MH.button(bar,{label:'',main:1,on(){M.hide=!M.hide;upd()}});MH.button(bar,{label:'من جديد',on(){M.at={...ALL};M.last=null;M.hide=true;upd()}});const msg=status(bar);
 const out=MH.strip(a),eq=MH.node(a,'<div></div>');out.el.classList.add('six');
 MH.line(c,'طريقة الربط');MH.seg(c,{label:'طريقة الربط',value:M.par,options:[{v:false,label:'على التسلسل'},{v:true,label:'على التفرع'}],on:v=>{M.par=v;M.last=null;upd()}});
 const f=(key,label,sym,unit,min,max,step,dec,color,lo,hi)=>MH.exactField(c,{label,sym,unit,min,max,step,dec,color,lo,hi,value:M[key],on:v=>{M[key]=v;upd()}});
 f('U','توتر المولد','U','V',1,12,.5,1,C.U,.5,12);f('R1','مقاومة المصباح الأول',sub('R',1),'Ω',10,100,1,1,C.R,5,1000);f('R2','مقاومة المصباح الثاني',sub('R',2),'Ω',10,100,1,1,C.R,5,1000);
 MH.line(c,'الأجهزة');const ds=MH.node(c,'<div class="seg"></div>'),put=o=>()=>{M.at=o;M.last=null;upd()};
 MH.button(ds,{label:'كلها',on:put({...ALL})});MH.button(ds,{label:m('A')+' فقط',on:put({w0:'A',w1:'A',w2:'A'})});MH.button(ds,{label:m('V')+' فقط',on:put({p0:'V',p1:'V',p2:'V'})});MH.button(ds,{label:'انزعها',on:put({})});
 MH.line(c,'اختر جهازا واضغط على موضعه في الرسم');MH.seg(c,{label:'الجهاز',value:M.dev,options:['A','V'].map(v=>({v,label:NAME[v]+' '+m(v)})),on:v=>{M.dev=v}});
 MH.show(c,[['dir','جهة التيار',C.I],['law','العلاقة']],M.on,()=>upd());
 MH.button(c,{label:'القيم الأصلية',on(){M=mfresh();api.refresh()}});
 taps(svg,k=>{if(M.at[k]){delete M.at[k];M.last=null}else{M.at[k]=M.dev;M.last=k}upd()});
 const loop=api.loop(dt=>flow(svg,r.I,ph,dt,svg.clientWidth>560?430:300)),paint=()=>{schema(svg,{par:M.par,at:M.at,r,hide:M.hide,dir:M.on.dir});flow(svg,r.I,ph,0)};
 function upd(){r=meters(M.par,M.at,M);paint();hide.textContent=M.hide?'أظهر القيم':'أخفِ القيم';
  const ks=Object.keys(M.at),bad=M.last&&!right(M.last,M.at[M.last])?M.last:ks.find(k=>!right(k,M.at[k])&&M.at[k]==='A')||ks.find(k=>!right(k,M.at[k])),t=M.last&&M.at[M.last];
  const melt=' <b class="no">انصهرت الفاصمة.</b>';
  msg.innerHTML=bad?(M.at[bad]==='A'?'الأمبيرمتر على التفرع يستقصر العنصر.'+(r.blown?melt:''):'الفولطمتر على التسلسل يمنع التيار.'+(r.blown?melt:'')):r.blown?`شدة التيار أكبر من ${m('1 A')}.`+melt:!t?ks.length?'الأمبيرمتر على التسلسل، والفولطمتر على التفرع.':`اضغط على ${m('+')} في الرسم لتضع الجهاز.`:t==='A'?'الأمبيرمتر على التسلسل يقيس شدة التيار.':'الفولطمتر على التفرع يقيس التوتر.';
  const q=v=>M.hide?'؟':v,rd=(k,s)=>right(k,M.at[k]||'')&&M.at[k]?[k[0]==='w'?C.I:C.U,s,k[0]==='w'?q(fix(r.I[k]*1e3,dI(r.I[k]*1e3)))+' mA':q(fix(r.U[k],2))+' V']:[k[0]==='w'?C.I:C.U,s,'…'];
  out.set([rd('w0','I'),rd('w1',sub('I',1)),rd('w2',sub('I',2)),rd('p0','U'),rd('p1',sub('U',1)),rd('p2',sub('U',2))]);
  eq.innerHTML='';eq.hidden=!M.on.law;const has=x=>[0,1,2].every(i=>M.at[x+i]===(x==='w'?'A':'V'))&&!bad&&!r.blown;
  // second line: the same relation with the readings; ≈ when rounding spoils the sum
  const row=(s,x,v,d,u,plus)=>{const z=[0,1,2].map(i=>{const y=v[x+i]*(x==='w'?1e3:1);return+y.toFixed(d??dI(y))}),exact=Math.abs(plus?z[0]-z[1]-z[2]:Math.max(...z)-Math.min(...z))<1e-6,n=z.map(i=>q(fix(i,d??dI(i)))),j=plus?' + ':' = ';return`${s} = ${sub(s,1)}${j}${sub(s,2)}<br>`+(has(x)?`${n[0]} ${exact?'=':'≈'} ${n[1]}${j}${n[2]} (${u})`:'…')};
  MH.laws(eq,[[C.I,row('I','w',r.I,null,'mA',M.par)],[C.U,row('U','p',r.U,2,'V',!M.par)]])}
 upd();if(!api.calm)loop.start();return watch([svg],paint)}

const Umax=12,Rmin=10;let note='';
// U and I of the Ohm's law page: as typed when given, never 0 for a small calculated current
const fU=()=>Q.ask==='U'?fix(Q.U,MH.dig(Q.U,2)):MH.giv(Q.U,2),fI=()=>Q.ask==='I'?fix(Q.I*1e3,MH.dig(Q.I*1e3,1)):MH.giv(Q.I*1e3,1);
function solveQ(){note='';
 if(Q.ask==='I')Q.I=ohm(Q.U,Q.R);
 if(Q.ask==='U'){Q.U=Q.R*Q.I;if(Q.U>Umax+1e-9){Q.U=Umax;Q.I=ohm(Umax,Q.R);note=`أكبر توتر لهذا المولد ${m('12 V')}.`}}
 if(Q.ask==='R'){if(Q.U<.1){Q.U=.5;note='لحساب المقاومة نحتاج إلى توتر غير معدوم.'}if(Q.I<1e-3)Q.I=1e-3;if(Q.U/Q.I<Rmin-1e-9){Q.I=Q.U/Rmin;note=`أصغر مقاومة هنا ${m('10 Ω')}.`}Q.R=Q.U/Q.I}
 while(Q.I*1e3>Q.x1+1e-6)Q.x1=MH.nice(Q.x1*1.01);if(Q.U>6+1e-9)Q.y1=12}
const key=()=>'R'+Q.R.toFixed(1),pts=()=>Q.sets[key()]||(Q.sets[key()]=[]);
function law(el,api){const{ctl:c,main:a}=MH.bench(el),ph={};solveQ();
 const pair=MH.node(a,'<div class="pair"></div>'),svg=scene(pair,'دارة لقياس التوتر وشدة التيار في ناقل أومي','low'),pl=MH.plot(pair,{label:'منحنى التوتر بدلالة شدة التيار'});
 const bar=MH.tools(a),say=status(a);bar.classList.add('quad');
 const put=(U,quiet)=>{const p=pts(),i=ohm(U,Q.R)*1e3,q=[+i.toFixed(MH.dig(i,1)),+U.toFixed(MH.need(U,2))];if(p.some(x=>x[1]===q[1])){if(!quiet)say.textContent='هذا القياس مسجّل. غيّر التوتر.';return}if(p.length>6){if(!quiet)say.textContent='الجدول ممتلئ. اضغط «من جديد».';return}p.push(q);p.sort((x,y)=>x[1]-y[1])};
 MH.button(bar,{label:'سجّل القياس',main:1,on(){say.textContent='';put(Q.U);paint()}});
 MH.button(bar,{label:'من جديد',on(){Q.sets={};Q.keep=null;Q.x1=50;Q.y1=6;Q.on.line=Q.on.slope=false;change();boxes()}});
 const hide=MH.button(bar,{label:'',on(){Q.hide=!Q.hide;paint()}}),keep=MH.button(bar,{label:'',on(){Q.keep=Q.keep?null:{R:Q.R,p:[...pts()]};paint()}});
 MH.button(bar,{label:'ملاءمة السلّم',on(){const p=[...pts(),...(Q.keep?Q.keep.p:[])];Q.x1=50;Q.y1=p.some(q=>q[1]>6)?12:6;for(const q of p)while(q[0]>Q.x1+1e-6)Q.x1=MH.nice(Q.x1*1.01);change()}});
 const out=MH.strip(a);MH.laws(a,[[C.U,'U = R·I'],[C.R,'R = U/I'],[C.I,'I = U/R'],[C.I,'1 A = 1000 mA']]).classList.add('four');
 const tb=MH.node(a,'<table class="tab" aria-label="جدول القياسات"></table>');
 MH.line(c,'المقدار الذي يُحسب');MH.seg(c,{label:'المقدار المحسوب',value:Q.ask,options:[{v:'I',label:'شدة التيار'},{v:'R',label:'المقاومة'},{v:'U',label:'التوتر'}],on:v=>{Q.ask=v;if(!Q.keep&&!pts().length){Q.x1=50;Q.y1=6}if(v!=='R')Q.R=Math.max(Rmin,Math.round(Q.R));locks();change()}});
 const F={U:MH.exactField(c,{label:'التوتر',sym:'U',unit:'V',min:0,max:6,step:.5,dec:2,hi:Umax,value:Q.U,color:C.U,on:v=>{Q.U=v;change()}}),
  R:MH.exactField(c,{label:'المقاومة',sym:'R',unit:'Ω',min:100,max:600,step:10,dec:0,lo:Rmin,hi:1000,value:Q.R,color:C.R,on:v=>{Q.R=Math.round(v);change()}}),
  I:MH.exactField(c,{label:'شدة التيار',sym:'I',unit:'mA',min:0,max:60,step:1,dec:1,hi:1200,value:Q.I*1e3,color:C.I,on:v=>{Q.I=v/1e3;change()}})};
 const nt=MH.node(c,'<p class="no" role="status" hidden></p>');
 const sh=MH.show(c,[['read','خطوط القراءة'],['dir','جهة التيار',C.I],['line','المستقيم',C.U],['slope','الميل '+m('R')]],Q.on,k=>{if(k==='slope'&&Q.on.slope)Q.on.line=true;if(k==='line'&&!Q.on.line)Q.on.slope=false;boxes();paint()}),boxes=()=>sh.querySelectorAll('input').forEach((x,i)=>x.checked=Q.on[['read','dir','line','slope'][i]]);
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>');
 MH.button(cs,{label:'قياسات من '+m('0')+' إلى '+m('6 V'),on(){say.textContent='';Q.sets[key()]=[];for(let u=0;u<=6;u++)put(u,1);const top=6/Q.R*1e3;while(top>Q.x1+1e-6)Q.x1=MH.nice(Q.x1*1.01);paint()}});
 MH.button(cs,{label:m('120 Ω')+' و '+m('240 Ω'),on(){const on={...Q.on,line:true,slope:false};Q={...qfresh(),R:120,on};solveQ();for(let u=0;u<=6;u++)put(u,1);Q.keep={R:120,p:[...pts()]};Q.R=240;solveQ();for(let u=0;u<=6;u++)put(u,1);api.refresh()}});
 MH.button(c,{label:'القيم الأصلية',on(){Q=qfresh();api.refresh()}});
 const locks=()=>{for(const k in F)F[k].lock(k===Q.ask)},loop=api.loop(dt=>flow(svg,{g:Q.I},ph,dt,1600));
 function change(){solveQ();say.textContent='';F.U.set(Q.U);F.R.set(Q.R);F.I.set(Q.I*1e3);nt.hidden=!note;nt.innerHTML=note;paint()}
 const v=(k,x)=>Q.hide&&k===Q.ask?'؟':x;
 function paint(){bench(svg,{...Q,q:(k,x)=>`${k} = ${v(k,x)}`,dir:Q.on.dir});flow(svg,{g:Q.I},ph,0,1600);
  // the computed field also shows «؟»; a typed value that was limited is rewritten at once
  for(const k in F)if(k===Q.ask||note)F[k].el.querySelector('input').value=Q.hide&&k===Q.ask?'؟':k==='I'?fI():k==='U'?fU():fix(Q.R,0);
  out.set([[C.U,'U',v('U',fU())+' V'],[C.R,'R',v('R',fix(Q.R,0))+' Ω'],[C.I,'I',v('I',fI())+' mA']]);
  const p=pts(),n=x=>String(x).replace('.',','),i=Q.I*1e3,row=q=>[0,1,2,3,4,5,6].map(j=>`<td>${p[j]?Q.hide&&Q.ask===(q?'U':'I')?'؟':n(p[j][q]):''}</td>`).join('');
  tb.innerHTML=`<tr style="color:${C.U}"><th>U (V)</th>${row(1)}</tr><tr style="color:${C.I}"><th>I (mA)</th>${row(0)}</tr>`;
  hide.textContent=Q.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=Q.keep?'احذف المقارنة':'ثبّت للمقارنة';
  pl.axes({x1:Q.x1,y1:Q.y1,sy:Q.y1>6?2:1,xl:'I (mA)',yl:'U (V)'});let sum;const it=[],R=Q.R/1e3,name=(R,color)=>{const x=Math.min(Q.x1,Q.y1/R)*.9,y=R*x,left=x>Q.x1*.32;return{text:fix(R*1e3,0)+' Ω',x,y,dx:left?-12:12,dy:left?-6:8,anchor:left?'end':'start',color}};
  if(Q.keep){const K=Q.keep.R/1e3;it.push({f:x=>K*x,to:Q.y1/K,color:'var(--soft)',dash:'3 6',width:2.6},{dots:Q.keep.p,color:'var(--soft)',r:4.5});if(Math.abs(Q.keep.R-Q.R)>.5)it.push(name(K,'var(--soft)'))}
  if(Q.on.line){it.push({f:x=>R*x,to:Q.y1/R,color:C.U});if(!(Q.hide&&Q.ask==='R'))it.push(name(R,C.U))}
  if(Q.on.slope){const top=Math.min(Q.y1,R*Q.x1),ua=top/6,ub=top*4/6,xa=ua/R,xb=ub/R,s=x=>MH.sig(x,3);it.push({pts:[[xa,ua],[xb,ua],[xb,ub]],color:C.R,width:2.2,dash:'6 4'},{text:'ΔU',x:xb,y:(ua+ub)/2,dx:7,dy:5,color:C.R},{text:'ΔI',...(xb-xa>Q.x1*.2?{x:xa+(xb-xa)*.68,y:ua,dy:-7,anchor:'middle'}:{x:xb,y:ua,dx:7,dy:5}),color:C.R});
   sum={text:`R = ΔU/ΔI = ${s(ub-ua)}/${s((ub-ua)/Q.R)} = ${Q.hide?'؟':s(Q.R)} Ω`,x:Q.x1,y:0,dx:-6,dy:-9,anchor:'end',color:C.R}}
  it.push({dots:p,color:C.U,r:5.5});if(Q.on.read)it.push({pts:[[0,Q.U],[i,Q.U]],color:C.U,width:1.8,dash:'5 4'},{pts:[[i,0],[i,Q.U]],color:C.I,width:1.8,dash:'5 4'});it.push({dots:[[i,Q.U]],color:'var(--ink)',r:6.5});if(sum)it.push(sum);pl.draw(it)}
 locks();change();if(!api.calm)loop.start();const w=watch([svg],paint);return()=>{w();pl.destroy()}}

function eqs(el){const g=MH.node(el,'<div class="theory"></div>'),s2=q=>[sub(q,1),sub(q,2)],[I1,I2]=s2('I'),[U1,U2]=s2('U'),all=[];
 const card=(t,laws,text,draw)=>{const n=MH.node(g,`<section class="card"><svg class="scene mini" role="img" aria-label="${t}"></svg><div><h3>${t}</h3>${laws.map(([c,h])=>`<div class="big" style="color:${c}">${h}</div>`).join('')}<p>${text}</p></div></section>`);all.push([n.firstElementChild,draw])};
 const base={cells:1,n:2,par:false,K:true,out:[],short:'no',blown:false,fuse:false},o={on:{dir:false,I:true,U:true},real:false,names:true};
 const cir=(c,on)=>svg=>{const q={...base,...c};circuit(svg,q,lamps(q),{...o,on:{...o.on,...on}})};
 card('الربط على التسلسل',[[C.I,`I = ${I1} = ${I2}`],[C.U,`U = ${U1} + ${U2}`]],'شدة التيار نفسها، والتوترات تُجمع.',cir({}));
 card('الربط على التفرع',[[C.I,`I = ${I1} + ${I2}`],[C.U,`U = ${U1} = ${U2}`]],'التوتر نفسه، وشدات التيار تُجمع.',cir({par:true}));
 card('قانون أوم',[[C.U,'U = R·I'],[C.R,'1 A = 1000 mA']],`${m('U')} بالفولط ${m('(V)')}، ${m('R')} بالأوم ${m('(Ω)')}، ${m('I')} بالأمبير ${m('(A)')}.`,svg=>bench(svg,{q:k=>k,dir:true}));
 card('الدارة المستقصرة',[[C.R,'R ≈ 0 Ω'],[C.I,'I ≫ 1 A']],'السلك بين قطبي العمود يجعل شدة التيار كبيرة جدا. تنصهر الفاصمة فتحمي الدارة.',cir({n:1,short:'G',blown:true,fuse:true},{I:false,U:false}));
 MH.node(el,'<p class="safe">الأمن الكهربائي: لا تُجرِ أبدا تجربة على مأخذ التيار في المنزل أو القسم. خطر الموت!</p>');
 MH.node(el,'<p class="soft">تبسيط: مقاومة المصباح ثابتة هنا. في الواقع تزداد عندما يسخن.</p>');
 const paint=()=>all.forEach(([s,d])=>d(s));paint();return watch(all.map(x=>x[0]),paint)}

MH.add({id:'ohm',title:'الدارة وقانون أوم',physics:{solve,lamps,meters,ohm,glow},pages:[{id:'lab',label:'الدارة',render:lab},{id:'measure',label:'القياس',render:measure},{id:'law',label:'قانون أوم',render:law},{id:'eq',label:'المعادلات',render:eqs}]});
