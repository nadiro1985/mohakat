const {m,sub,frac,fix,sig,svgSym,arrow,tag,plate,dim}=MH;
// ---------- physics (SI) ----------
const g=10,K=200,XS=5.5,XE=7,TAN=Math.tan(Math.PI/6),C=.01; // K: spring constant, XS: spring contact, C: half width of the rounded corner
const cosy=(A,a,w)=>({y:x=>A/2*(1+Math.cos(Math.PI*(x-a)/w)),d:x=>-A/2*Math.PI/w*Math.sin(Math.PI*(x-a)/w)});
const ramp={y:x=>x<3-C?(3-x)*TAN:x<3+C?TAN*(3+C-x)**2/(4*C):0,d:x=>x<3-C?-TAN:x<3+C?-TAN*(3+C-x)/(2*C):0,x0:h=>3-h/TAN};
const D1=cosy(1.8,0,2.4),H1=cosy(1,4,1.6),U=cosy(1.8,0,3.5);
const TR={ramp:{n:'مستو مائل',...ramp},hill:{n:'تل',y:x=>x<2.4?D1.y(x):x<5.6?H1.y(x):0,d:x=>x<2.4?D1.d(x):x<5.6?H1.d(x):0,x0:h=>2.4/Math.PI*Math.acos(h/.9-1)},
 bowl:{n:'حوض',...U,x0:h=>3.5/Math.PI*Math.acos(h/.9-1)},spring:{n:'نابض',...ramp,k:K}};
const TMAX=10,HMAX=1.25; // HMAX: launched from higher, the cart would leave the hill at its top (normal reaction < 0)
// Motion along the track: dx/dt = v·cosθ, dv/dt = −g·sinθ − (spring)/m ∓ f/m. RK4, 1 ms. Returns samples [t,x,v,L] (L = path length).
function run(p){const T=TR[p.track],af=p.f/p.m,dt=1e-3,acc=x=>{const s=T.d(x),c=1/Math.hypot(1,s);return-g*s*c-(T.k?T.k*Math.max(0,x-XS)/p.m:0)};
 let x=T.x0(p.h),v=0,L=0,t=0,dir,end='time';const out=[[0,x,0,0]];if(Math.abs(acc(x))<=af)return{p,out,end:'stuck',T:0};dir=Math.sign(acc(x));
 const F=(x,v)=>[v/Math.hypot(1,T.d(x)),acc(x)-dir*af],step=(h)=>{const a=F(x,v),b=F(x+h/2*a[0],v+h/2*a[1]),c=F(x+h/2*b[0],v+h/2*b[1]),d=F(x+h*c[0],v+h*c[1]);return[x+h/6*(a[0]+2*b[0]+2*c[0]+d[0]),v+h/6*(a[1]+2*b[1]+2*c[1]+d[1]),L+dir*h/6*(v+2*(v+h/2*a[1])+2*(v+h/2*b[1])+v+h*c[1])]};
 const cut=bad=>{let lo=0,hi=dt;for(let i=0;i<40;i++){const q=(lo+hi)/2;bad(step(q))?hi=q:lo=q}return lo};
 for(let n=1;t<TMAX-1e-9;n++){let h=dt,s=step(h),ev=0;if(s[1]*dir<0){h=cut(q=>q[1]*dir<0);s=step(h);s[1]=0;ev=1}else if(s[0]>=XE){h=cut(q=>q[0]>=XE);s=step(h);ev=2}
  [x,v,L]=s;t+=h;if(ev||n%2===0)out.push([t,x,v,L]);if(ev===2){end='exit';break}
  if(p.track==='hill'&&!p.f&&Math.abs(x-4)<.01&&Math.abs(v)<.03){end='top';out.push([t+1e-6,4,0,L]);break} // launch height = hill height: unstable equilibrium at the summit
 if(ev===1){const a=acc(x);if(Math.abs(a)<=af+1e-9){end='stop';break}dir=Math.sign(a)}}
 return{p,out,end,T:t}}
function energies(p,x,v,L){const T=TR[p.track],Ec=.5*p.m*v*v,Epp=p.m*g*T.y(x),Epe=T.k?.5*T.k*Math.max(0,x-XS)**2:0,Ei=p.f*L;return{Ec,Epp,Epe,Ei,E:Ec+Epp+Epe+Ei}}
function state(r,t){const o=r.out;let a=0,b=o.length-1;t=Math.min(t,r.T);while(b-a>1){const c=(a+b)>>1;o[c][0]<=t?a=c:b=c}const p=o[a],q=o[b],k=q[0]>p[0]?(t-p[0])/(q[0]-p[0]):0,z=i=>p[i]+(q[i]-p[i])*k,x=z(1),v=z(2),L=z(3);return{t,x,v,L,y:TR[r.p.track].y(x),i:a,...energies(r.p,x,v,L)}}
const work=(F,d,deg)=>{const w=F*d*Math.cos(deg*Math.PI/180);return Math.abs(w)<1e-9?0:w};
const power=(E,t)=>E/t;
// work of the weight, summed over small displacements along a path of drop h
const PATH={line:(h,b)=>u=>[u*h/Math.tan(b*Math.PI/180),h*(1-u)],wave:h=>u=>[3.4*u,h*(1-u-.2*Math.sin(4*Math.PI*u))],drop:h=>u=>[0,h*(1-u)]};
function along(kind,h,b,P,up){const f=PATH[kind](h,b),N=400,o=[];let l=0,w=0,q=f(up?1:0);o.push([0,0,...q]);for(let i=1;i<=N;i++){const r=f(up?1-i/N:i/N),dx=r[0]-q[0],dy=r[1]-q[1],d=Math.hypot(dx,dy);l+=d;w+=P*d*(-dy/d);o.push([l,w,...r]);q=r}return o}

// speed at the foot B of the 30° slope, reached after the path 2h, and its inverse
const vB=p=>{const w=p.m*g*p.h-p.f*2*p.h;return w>0?Math.sqrt(2*w/p.m):0};
const hForV=(v,mm,f)=>{const d=mm*g-2*f;return d>0?mm*v*v/2/d:NaN};
// forces on the cart: weight, normal reaction (with the curvature term on the hill and in the bowl), friction, spring
function forces(p,s){const T=TR[p.track],a=T.d(s.x),c=1/Math.hypot(1,a),k=T===TR.hill||T===TR.bowl?(T.d(s.x+1e-4)-T.d(s.x-1e-4))/2e-4*c**3:0,Fs=T.k?T.k*Math.max(0,s.x-XS):0,drive=-p.m*g*a*c-Fs,rest=Math.abs(s.v)<1e-9;
 return{P:p.m*g,R:p.m*(g*c+s.v*s.v*k),T:Fs,f:p.f?rest?Math.min(p.f,Math.abs(drive)):p.f:0,dir:-Math.sign(rest?drive:s.v)}}

// ---------- shared by the pages ----------
const CO={Ec:'var(--pen)',Epp:'var(--red)',Epe:'var(--violet)',Ei:'var(--brown)',E:'var(--ink)',f:'var(--brown)',F:'var(--leaf)',P:'var(--red)',R:'var(--violet)',W:'var(--pen)',s:'var(--soft)',i:'var(--ink)'};
const SY={Ec:['E','c'],Epp:['E','pp'],Epe:['E','pe'],Ei:['ΔE','i'],E:['E','']},hs=k=>SY[k][1]?sub(...SY[k]):SY[k][0];
const baseLab=()=>({p:{track:'ramp',m:2,h:.8,f:0},ask:'v',vb:4,t:0,ax:'x',cmp:null,em:36,tm:0,hide:false,slow:false,graph:false,on:{bars:true,v:true,y:true,E:false,F:false,L:false}});
const baseWork=()=>({mode:'F',F:60,d:5,a:60,m:4,h:1.5,b:45,up:false,u:0,fm:80,dm:6,hm:2,lm:2,hide:false,graph:false,on:{ang:true,proj:false,AB:true},op:{drop:true,line:true,wave:true,h:true,L:false}});
const baseChain=()=>({dev:'torch',n:0,t:10,P:{},hide:false,graph:false,on:{form:true,name:true,P:true,Q:false}});
let S=baseLab(),W=baseWork(),Q=baseChain(),LV='sec';
const fz=()=>parseFloat(getComputedStyle(document.documentElement).fontSize)/16;
const scn=(el,label)=>MH.node(el,`<svg class="scene" role="img" aria-label="${label}"></svg>`);
const say=el=>{const n=MH.node(el,'<div class="say"><p role="status"></p><span></span></div>');return(a,b='')=>{const p=n.firstElementChild;if(p.innerHTML!==a)p.innerHTML=a;n.lastElementChild.innerHTML=b}};
const txt=(x,y,s,a='middle',c='var(--ink)')=>`<text x="${x}" y="${y}" text-anchor="${a}" style="fill:${c}">${s}</text>`;
const wid=s=>s.replace(/<[^>]*>|&#8203;/g,'').length*9.3*fz(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// vector name and value, always kept inside [a,b]
const vlab=(x,y,s,c,a,b)=>MH.vname(clamp(x,a,Math.max(a,b-wid(s))),y,s,c);
// label placer: takes the free place nearest to the tip of a vector. pts = drawn points to avoid, box = [x,y,w,h] already used
function placer(x0,x1,y0,y1){const pts=[],box=[],H=17*fz();return{box:(x,y,w,h)=>box.push([x,y,w,h]),seg(ax,ay,bx,by,k=3){const n=Math.ceil(Math.hypot(bx-ax,by-ay)/5)+1;for(let i=0;i<=n;i++)pts.push([ax+(bx-ax)*i/n,ay+(by-ay)*i/n,k])},
 put(s,c,x,y,first=[],plain){const w=wid(s)+4,a=[...first,[x+10,y+5],[x-w-8,y+5],[x-w/2,y-12],[x+8,y-16],[x-w-8,y-16],[x+8,y+24],[x-w-8,y+24],[x-w/2,y+28],[x+26,y+5],[x-w/2,y-34],[x+30,y-30],[x-w-30,y-30],[x+44,y+5],[x+80,y+5],[x+120,y+5],[x-w/2,y-60],[x-w/2,y-90]];let best=null,sc=1e9;
  a.forEach(([u,v],i)=>{u=clamp(u,x0,Math.max(x0,x1-w));const t=v-H-(plain?0:5),h=H+(plain?3:8);let q=i*2+(t<y0||v+3>y1?400:0);for(const b of box){const p=Math.min(u+w,b[0]+b[2])-Math.max(u,b[0]),r=Math.min(t+h,b[1]+b[3])-Math.max(t,b[1]);if(p>0&&r>0)q+=60+p*r}for(const p of pts)if(p[0]>u-2&&p[0]<u+w&&p[1]>t&&p[1]<t+h)q+=p[2];if(q<sc){sc=q;best=[u,v,t,h]}});
  box.push([best[0],best[2],w,best[3]]);return plain?tag(best[0],best[1],s,c,'start'):vlab(best[0],best[1],s,c,x0,x1)}}}
const watch=(svg,f)=>{const r=new ResizeObserver(f);r.observe(svg);return r};
const two=x=>Math.abs(x)>=100?fix(x,0):fix(x,Math.abs(x)>5e-4&&Math.abs(x)<.995?MH.dig(Math.max(.01,Math.abs(x)),1):1);

// ---------- lab: cart on a track ----------
const keys=()=>['Ec','Epp',...(TR[S.p.track].k?['Epe']:[]),...(S.p.f>0?['Ei']:[]),...(S.on.E?['E']:[])];
function cart(x,y,sl,hw,mass,ghost){const a=Math.atan(-sl)*180/Math.PI,r=hw*.26,b=hw*(.35+.18*Math.min(mass,5)),st=ghost?'stroke="var(--soft)" stroke-width="2" stroke-dasharray="5 4"':'stroke="var(--ink)" stroke-width="2.6"',F=c=>`fill="${ghost?'none':c}"`;
 return`<g transform="translate(${x} ${y-2}) rotate(${a})" ${st} stroke-linejoin="round"><rect x="${-hw*.62}" y="${-r*1.7-hw*.45-b}" width="${hw*1.24}" height="${b}" ${F('var(--peach)')}/><rect x="${-hw}" y="${-r*1.7-hw*.45}" width="${2*hw}" height="${hw*.45}" ${F('var(--bg)')}/><circle cx="${-hw*.58}" cy="${-r}" r="${r}" ${F('var(--bg)')}/><circle cx="${hw*.58}" cy="${-r}" r="${r}" ${F('var(--bg)')}/></g>`}
function scene(svg,R,s,gh){const p=S.p,on=S.on,T=TR[p.track],Z=fz(),big=svg.clientWidth>560,below=!big&&on.bars;svg.style.height=(big?Math.min(300*Z,320):(on.bars?372:212)*Z)+'px';
 const w=svg.clientWidth,H=svg.clientHeight;if(!w)return;const bw=big&&on.bars?(T.k?254:204)*Z:0,tw=w-bw,th=below?212*Z:H,L=46*Z,B=58*Z,top=34*Z,k=Math.min((tw-L-(big?12:58))/XE,(th-B-top-(big?42:26))/1.75),gy=th-B,X=x=>L+k*x,Y=y=>gy-k*y,hw=clamp(k*.37,15,30),QQ=v=>S.hide?'؟':v;
 const line=(a,b)=>{let d='';for(let i=0;i<=140;i++){const x=a+(b-a)*i/140;d+=(i?'L':'M')+X(x).toFixed(1)+' '+Y(T.y(x)).toFixed(1)}return d};let gr='',tx='';
 const y2=Math.max(top,Y(2));for(let y=.5;y<2.01;y+=.5){gr+=`M${L} ${Y(y)}H${X(XE)}`;if(big||y%1===0)tx+=txt(L-9,Y(y)+5,fix(y,big?1:0),'end')}for(let x=1;x<=XE;x++)gr+=`M${X(x)} ${y2}V${gy}`;
 let h=`<rect width="${w}" height="${H}" fill="var(--paper)"/><path d="${gr}" stroke="var(--g1)"/><rect y="${gy}" width="${w}" height="${B}" fill="var(--field)"/><path d="${line(0,XE)}V${gy}H${X(0)}z" fill="var(--sky)"/><path d="M${L} ${gy}V${y2-9}" stroke="var(--ink)" stroke-width="2"/>${tx}${txt(L-9,gy+5,'0','end')}<text x="${L-30*Z}" y="${y2-17}" style="font-weight:600">y (m)</text><text x="${tw-12}" y="${top-14}" text-anchor="end" style="font-weight:600">g = 10 N/kg</text>${T.k?`<text x="${tw-12}" y="${top+8*Z}" text-anchor="end" style="font-weight:600">K = 200 N/m</text>`:''}`;const pc=placer(L+4,tw-4,2,th-2);
 if(on.y)h+=`<path d="M${L} ${Y(p.h)}H${X(XE)}" stroke="var(--soft)" stroke-width="1.8" stroke-dasharray="6 6"/>`;
 h+=`<path d="${line(0,XE)}" fill="none" stroke="var(--ink)" stroke-width="3.2" stroke-linejoin="round"/>`;
 if(p.track==='ramp'||T.k)h+=`<path d="M${X(3)} ${gy-1}v8" stroke="var(--ink)" stroke-width="2.6"/><text x="${on.L?Math.max(X(3),L+112*Z):X(3)}" y="${gy+47*Z}" text-anchor="middle" style="font-weight:600">B</text>`;
 if(on.L){let lo=s.x,hi=s.x;for(let i=0;i<=s.i;i++){lo=Math.min(lo,R.out[i][1]);hi=Math.max(hi,R.out[i][1])}if(hi>lo)h+=`<path d="${line(lo,hi)}" fill="none" stroke="${CO.f}" stroke-width="6" stroke-linecap="round" transform="translate(0 6)"/>`;h+=`<text x="${L}" y="${gy+47*Z}" class="tag" style="fill:${CO.f};stroke:none">L = ${QQ(fix(s.L,2))} m</text>`}
 if(T.k){const xc=Math.max(XS,s.x),a=X(xc)+hw,b=X(XE),n=9,yy=gy-hw*.72;let d=`M${a} ${yy}`;for(let i=0;i<n;i++)d+=`L${a+(b-a)*(i+.5)/n} ${yy+(i%2?9:-9)}`;h+=`<path d="${d}L${b} ${yy}M${a} ${yy-12}v24" fill="none" stroke="${CO.Epe}" stroke-width="2.8" stroke-linejoin="round"/><path d="M${b} ${gy}v${-hw*1.9}" stroke="var(--ink)" stroke-width="6"/>`;
  if(s.x>XS+.02&&on.y)h+=`<path d="M${X(XS)+hw} ${gy-hw*1.7}V${gy+38*Z}M${a} ${gy}V${gy+38*Z}" stroke="${CO.Epe}" stroke-width="1.6" stroke-dasharray="4 4"/>`+dim(X(XS)+hw,gy+36*Z,a,gy+36*Z,'',CO.Epe)+`<text x="${X(XS)+hw-8}" y="${gy+42*Z}" text-anchor="end" class="tag" style="fill:${CO.Epe};stroke:none">x = ${QQ(fix(s.x-XS,2))} m</text>`,pc.box(X(XS)+hw-8-100*Z,gy+28*Z,100*Z,18*Z);pc.seg(X(XS)+hw,gy+36*Z,a,gy+36*Z)}
 const cx=X(s.x),cy=Y(s.y),sl=T.d(s.x),c=1/Math.hypot(1,sl),nx=-sl*c,ny=-c,mid=hw*.68;
 if(on.y&&!(on.F&&s.y<.005)){if(s.y*k>14)h+=dim(cx,gy-1,cx,cy+3,'',CO.i);const t=s.t===0?`h = ${S.ask==='h'?QQ(fix(p.h,2)):MH.giv(p.h,2)} m`:`y = ${QQ(fix(Math.abs(s.y),2))} m`,hl=wid(t)/2+6;const yx=clamp(cx-(on.F?hl+6:0),hl,tw-hl);pc.box(yx-hl,gy+8*Z,2*hl,18*Z);h+=`<text x="${yx}" y="${gy+24*Z}" text-anchor="middle" class="tag" style="fill:var(--ink);stroke:none">${t}</text>`}
 if(gh)h+=cart(X(gh.x),Y(gh.y),T.d(gh.x),hw,S.cmp.m,1);h+=cart(cx,cy,sl,hw,p.m);
 const gx=cx+nx*mid,gY=cy+ny*mid; // centre of the cart
 const lab=[],vec=(x1,y1,x2,y2,c,t,first,w=4)=>{h+=arrow(x1,y1,x2,y2,{color:c,width:w});pc.seg(x1,y1,x2,y2);lab.push([t,c,x2,y2,first])},bh=hw*(1.6+.18*Math.min(p.m,5));
 pc.seg(cx+nx*4,cy+ny*4,cx+nx*bh,cy+ny*bh,6);pc.seg(cx-hw*c,cy+hw*sl*c-8,cx+hw*c,cy-hw*sl*c-8,4);for(let x=Math.max(0,s.x-3);x<Math.min(XE,s.x+3);x+=.1)pc.seg(X(x),Y(T.y(x)),X(x+.1),Y(T.y(x+.1)),.6);if(T.k)pc.seg(cx+hw,gy-hw*.72,X(XE),gy-hw*.72,4);
 if(on.L)pc.box(L,gy+32*Z,100*Z,18*Z);if(p.track==='ramp'||T.k)pc.box(X(3)-8,gy+32*Z,16,18*Z);
 if(on.v){const l=s.v*(big?16:10);if(Math.abs(l)>5){const x2=gx+l*c,y2=gY-l*sl*c,t=`v = ${QQ(fix(Math.abs(s.v),2))}`,up=[cx+nx*bh-wid(t)/2,cy+ny*bh-12];vec(gx,gY,x2,y2,CO.Ec,t,l>0&&sl<.05?[[Math.max(x2+10,cx+hw+8),y2+(sl<-.05?-6:5)],up]:[up],4.5)}}
 if(on.F){const f=forces(p,s),kf=Math.min(big?1.3:.8,(big?52:32)/f.P),N=(a,v)=>big?`${a} = ${QQ(two(Math.abs(v)))} N`:a,ex=c*f.dir,ey=-sl*c*f.dir;
  vec(gx,gY,gx,gY+f.P*kf,CO.P,N('P',f.P));if(Math.abs(f.R*kf)>4)vec(gx,gY,gx+nx*f.R*kf,gY+ny*f.R*kf,CO.R,N(svgSym('R','N'),f.R));
  if(f.T>.5)vec(cx+hw,gy-hw*.72,cx+hw-f.T*kf,gy-hw*.72,CO.Epe,N('T',f.T));
  if(f.f>.01){const u=Math.max(9,f.f*kf),bx=cx+ex*hw,by=cy+ey*hw-3;vec(bx,by,bx+ex*u,by+ey*u,CO.f,N('f',f.f))}}
 for(const[t,q,x,y,first]of lab)h+=pc.put(t,q,x,y,first);
 if(on.bars)h+=bars(s,gh,below?0:tw,below?th:0,below?w:bw,below?H-th:H,below?H-28*Z:gy,Z);svg.innerHTML=h}
// energy bars on a graduated axis; the scale only grows
function bars(s,gh,x0,y0,w,H,base,Z){const ks=keys(),L=38*Z,top=y0+34*Z,k=(base-top)/S.em,st=MH.nice(S.em/5),dc=Math.max(0,-Math.floor(Math.log10(st)+1e-9)),pw=(w-L-6)/ks.length,b=Math.min(40*Z,pw*.62);let gr='',h=`<rect x="${x0}" y="${y0}" width="${w}" height="${base-y0}" fill="var(--paper)"/><rect x="${x0}" y="${base}" width="${w}" height="${y0+H-base}" fill="var(--field)"/>`;
 for(let v=0;v<=S.em*1.0001;v+=st){gr+=`M${x0+L} ${base-v*k}H${x0+w-6}`;if(!S.hide||!v)h+=txt(x0+L-7,base-v*k+5,fix(v,dc),'end')}
 h+=`<path d="${gr}" stroke="var(--g2)"/><path d="M${x0+L} ${base}V${top-8}" stroke="var(--ink)" stroke-width="2"/><text x="${x0+L-24*Z}" y="${top-14}" style="font-weight:600">E (J)</text>`;
 const E0=s.E*k;if(S.on.E)h+=`<path d="M${x0+L} ${base-E0}H${x0+w-6}" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="3 6"/>`;
 ks.forEach((n,i)=>{const cx=x0+L+pw*(i+.5),bar=(y,v,c)=>v>.4?`<rect x="${cx-b/2}" y="${y}" width="${b}" height="${v}" fill="${c}" stroke="var(--ink)" stroke-width="2"/>`:'';let y=base-s[n]*k;
  if(n==='E'){let q=base;for(const j of['Ec','Epp','Epe','Ei']){q-=s[j]*k;h+=bar(q,s[j]*k,CO[j])}}else h+=bar(y,s[n]*k,CO[n]);
  if(gh&&gh[n]*k>1)h+=`<rect x="${cx-b/2-4}" y="${base-gh[n]*k}" width="${b+8}" height="${gh[n]*k}" fill="none" stroke="var(--soft)" stroke-width="2.4" stroke-dasharray="5 4"/>`;
  h+=`<text x="${cx}" y="${y-8}" text-anchor="middle" class="tag" style="font-size:1rem;fill:${CO[n]}">${S.hide?'؟':two(s[n])}</text><text x="${cx}" y="${base+21*Z}" text-anchor="middle" class="tag" style="fill:${CO[n]};stroke:none">${svgSym(...SY[n])}</text>`});
 return h+`<path d="M${x0+L} ${base}H${x0+w-6}" stroke="var(--ink)" stroke-width="3"/>`}
function lab(el,api){const{ctl:c,main:a}=MH.bench(el),p=S.p;let R,R2,pl=null,note='';
 const svg=scn(a,'عربة على سكة، مع أعمدة الطاقة'),tell=say(a);
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else if(R.T){if(S.t>=R.T)S.t=0;loop.start()}paint()},reset(){loop.stop();S.t=0;paint()},scrub(x){loop.stop();S.t=R.T*x;paint()}});
 const out=MH.strip(a),out2=MH.node(a,'<div class="cmp" hidden></div>'),eq=MH.laws(a,[]),tools=MH.tools(a),gbox=MH.node(a,'<div class="col"></div>');
 const hide=MH.button(tools,{label:'',on(){S.hide=!S.hide;fields();paint()}}),keep=MH.button(tools,{label:'',on(){S.cmp=S.cmp?null:{...S.p};calc();paint()}});
 MH.toggle(tools,{label:'بطيء',value:S.slow,on:v=>{S.slow=v;paint()}});MH.toggle(tools,{label:'المنحنى',value:S.graph,on:v=>{S.graph=v;curve();paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){S.em=S.tm=0;calc();paint()}});
 const tk=MH.seg(c,{label:'شكل السكة',value:p.track,options:Object.entries(TR).map(([v,t])=>({v,label:t.n})),on:v=>{loop.stop();p.track=v;S.t=0;S.cmp=null;S.tm=0;S.em=36;if(v==='hill'&&(p.h<1.1||p.h>HMAX))p.h=1.2;if(v==='hill'||v==='bowl')S.ask='v';ask.set(S.ask);locks();change()}});
 tk.el.classList.add('auto');const pick=MH.node(c,'<div class="col" style="gap:7px"></div>');MH.line(pick,'المقدار الذي يُحسب').style.marginBottom='0';const ask=MH.seg(pick,{label:'المقدار المحسوب',value:S.ask,options:[{v:'v',label:'السرعة عند '+m('B')},{v:'h',label:'الارتفاع'}],on:k=>{S.ask=k;if(k==='h')S.vb=Math.round(vB(p)*100)/100||4;locks();change()}});
 const F={},add=(q,o)=>{F[q]=MH.exactField(c,{...o,sym:q,value:p[q],on:v=>{p[q]=v;change()}})};
 add('m',{label:'الكتلة',unit:'kg',min:.5,max:4,step:.5,dec:1,lo:.1,hi:20});
 add('h',{label:'ارتفاع الانطلاق',unit:'m',min:.2,max:1.6,step:.05,dec:2,lo:.1,hi:1.7});
 const fv=MH.node(c,'<div></div>');F.v=MH.exactField(fv,{label:'السرعة عند '+m('B'),sym:sub('v','B'),unit:'m/s',min:1.5,max:5.8,step:.1,dec:2,hi:30,color:CO.Ec,value:S.vb,on:v=>{S.vb=v;change()}});
 F.v.el.querySelector('[type=range]').setAttribute('aria-label','السرعة عند B');
 add('f',{label:'قوة الاحتكاك',unit:'N',min:0,max:8,step:.5,dec:1,hi:50,color:CO.f});
 const nt=MH.node(c,'<p class="no" role="status" hidden></p>');
 MH.show(c,[['bars','أعمدة الطاقة',CO.i],['E','المجموع '+m('E'),CO.i],['v','شعاع السرعة',CO.Ec],['y','الارتفاع '+m('y'),CO.i],['F','القوى',CO.R],['L','المسافة '+m('L'),CO.f]],S.on,()=>paint());
 MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>'),go=(o,k)=>()=>{const on=S.on,track=S.p.track;S=baseLab();S.on=on;Object.assign(S.p,{track},track==='hill'?{h:1.2}:{},o);if(k)S.cmp={...S.p,...k};api.refresh()};
 MH.button(cs,{label:'دون احتكاك',on:go({})});MH.button(cs,{label:'مع احتكاك',on:go({f:4})});MH.button(cs,{label:'الكتلة مضاعفة',on:go({m:4},{m:2})});
 MH.button(c,{label:'القيم الأصلية',on(){S=baseLab();api.refresh()}});
 function locks(){pick.hidden=p.track==='hill'||p.track==='bowl';fv.hidden=S.ask!=='h';F.h.lock(S.ask==='h')}
 const force=(x,v,d)=>{const i=x.el.querySelector('input');if(document.activeElement===i&&MH.num(i.value)!==MH.num(MH.giv(v,d)))i.value=MH.giv(v,d)};
 function fields(){for(const q of['m','h','f'])F[q].set(p[q]);F.v.set(S.vb);for(const[q,d]of[['m',1],['h',2],['f',1]])force(F[q],p[q],d);force(F.v,S.vb,2);if(S.hide&&S.ask==='h')F.h.el.querySelector('input').value='؟'}
 let seen='';const key=()=>JSON.stringify([p,S.ask,S.vb]);
 function solve(){if(key()===seen)return;note='';if(TR[p.track].k&&p.m>5){p.m=5;note='مع النابض: أكبر كتلة 5 kg.'}if(p.track==='hill'&&p.h>HMAX){p.h=HMAX;note='من ارتفاع أكبر من 1,25 m تغادر العربة السكة عند القمة.'}
  if(S.ask==='h'){let h=hForV(S.vb,p.m,p.f);if(!(p.f<p.m*g/2)){p.f=Math.floor(p.m*g/2*2-1)/2;if(p.f<0)p.f=0;h=hForV(S.vb,p.m,p.f);note='احتكاك أكبر من هذا يمنع الانطلاق.'}
   if(h>1.7||h<.1){p.h=clamp(h,.1,1.7);S.vb=Math.round(vB(p)*100)/100;note=note||(h>1.7?'هذه أكبر سرعة ممكنة: أعلى السكة 1,70 m.':'هذه أصغر سرعة ممكنة هنا.')}else p.h=h}seen=key()}
 function calc(){R=run(p);R.e=R.out.filter((q,i)=>i%10===0||i===R.out.length-1).map(q=>({q,e:energies(p,q[1],q[2],q[3])}));R2=S.cmp&&run(S.cmp);S.em=Math.max(S.em,...[p,S.cmp].filter(Boolean).map(q=>q.m*g*q.h*1.03));S.tm=Math.max(S.tm,R.T,.5)}
 function change(){const old=R?R.T:0,ended=S.t>0&&S.t>=old;solve();calc();S.t=S.t===0?0:ended&&!loop.on?R.T:Math.min(S.t,R.T);if(!R.T)loop.stop();fields();nt.hidden=!note;nt.innerHTML=note.replace(/(\d[\d,]* (kg|m))/,m('$1'));law();paint()}
 function law(){const k=TR[p.track].k,f=p.f>0,E=[[CO.Ec,`${hs('Ec')} = ½·m·v<sup>2</sup>`],[CO.Epp,`${hs('Epp')} = m·g·y`]];if(k)E.push([CO.Epe,`${hs('Epe')} = ½·K·x<sup>2</sup>`]);if(f)E.push([CO.Ei,`${hs('Ei')} = f·L`]);
  E.push([CO.E,`${hs('Ec')} + ${hs('Epp')}${k?' + '+hs('Epe'):''}${f?' + '+hs('Ei'):''} = E = <bdi dir="rtl">ثابت</bdi>`]);eq.innerHTML=E.map(([c,h])=>`<div style="color:${c}">${h}</div>`).join('')}
 const loop=api.loop(dt=>{S.t=Math.min(R.T,S.t+dt*(S.slow?.125:.5));const end=S.t>=R.T;if(end)loop.stop();paint();return!end});
 function curve(){gbox.innerHTML='';pl&&pl.destroy();pl=null;if(!S.graph)return;MH.seg(MH.node(gbox,'<div class="row"></div>'),{label:'المحور الأفقي',value:S.ax,options:[{v:'x',label:'بدلالة '+m('x')},{v:'t',label:'بدلالة '+m('t')}],on:v=>{S.ax=v;paint()}});pl=MH.plot(gbox,{label:'منحنيات الطاقة'})}
 function graph(s){const X=S.ax==='x';pl.axes({x1:X?XE:S.tm,y1:S.em,xl:X?'x (m)':'t (s)',yl:'E (J)'});const past=R.e.filter(e=>e.q[0]<=s.t);past.push({q:[s.t,s.x],e:s});const it=[],px=e=>e.q[X?1:0],ks=[...keys()].reverse();
  for(const n of ks)if(past.length>1)it.push({pts:past.map(e=>[px(e),e.e[n]]),color:CO[n],dash:n==='E'?'3 6':n==='Ei'?'10 5':''});
  // names near the present point, moved apart when two curves are close
  const at=X?s.x:s.t,x1=X?XE:S.tm,right=at>x1*.86,ls=ks.map(n=>({n,y:s[n]})).sort((a,b)=>a.y-b.y),gap=S.em*.11;for(let i=1;i<ls.length;i++)ls[i].z=Math.max(ls[i].y,(ls[i-1].z??ls[0].y)+gap);
  for(const{n,y,z}of ls)it.push({dots:[[at,y]],color:CO[n],r:5.5},{text:svgSym(...SY[n]),x:at,y:z??y,dx:right?-12:12,dy:right?-8:-4,anchor:right?'end':'start',color:CO[n]});pl.draw(it)}
 function paint(){const s=state(R,S.t),gh=R2&&state(R2,S.t),H=v=>S.hide?'؟':v,J=n=>[CO[n],hs(n),H(two(s[n]))+' J'];scene(svg,R,s,gh);
  out.set([[CO.i,'y',H(fix(Math.abs(s.y),2))+' m'],[CO.Ec,'v',H(fix(Math.abs(s.v),2))+' m/s'],...keys().map(J)]);
  out2.hidden=!gh;if(gh)out2.innerHTML=`<b>للمقارنة:</b> ${m(`m = ${sig(S.cmp.m)} kg`)} ${m(`h = ${sig(S.cmp.h)} m`)} ${m(`f = ${sig(S.cmp.f)} N`)} <b>${m(`v = ${H(fix(Math.abs(gh.v),2))} m/s`)}</b> <b>${m(`${hs('Ec')} = ${H(two(gh.Ec))} J`)}</b>`;
  tell(S.hide&&R.end!=='stuck'?'':message(s,R),`عرض بطيء ${m(S.slow?'×8':'×2')}`+(S.on.F&&S.p.f*(svg.clientWidth>560?Math.min(1.3,52/S.p.m/g):Math.min(.8,32/S.p.m/g))<9&&S.p.f?`، سهم ${m('f')} مكبّر`:''));
  tr.set({on:loop.on,end:R.T>0&&S.t>=R.T,frac:R.T?S.t/R.T:0,text:`t = ${fix(S.t,2)} s`});hide.textContent=S.hide?'أظهر القيم':'أخفِ القيم';keep.textContent=S.cmp?'احذف المقارنة':'ثبّت للمقارنة';if(pl)graph(s)}
 solve();calc();locks();const ro=watch(svg,()=>R&&scene(svg,R,state(R,S.t),R2&&state(R2,S.t)));curve();change();return()=>{ro.disconnect();pl&&pl.destroy()}}
function message(s,R){const p=R.p,fin=s.t>=R.T,sl=TR[p.track].d(s.x)*Math.sign(s.v),h=p.f?'، وجزء منها إلى طاقة داخلية.':'.';
 if(R.end==='stuck')return'لا تنطلق العربة: الاحتكاك يمنعها من النزول.';
 if(s.t===0)return'العربة ساكنة في الأعلى: لها طاقة كامنة ثقالية.';
 if(fin&&R.end==='stop')return p.track==='ramp'&&s.x>3?`توقفت العربة على بعد ${m(fix(s.x-3,2)+' m')} من ${m('B')}: صارت طاقتها داخلية.`:s.Epp+s.Epe<.02*s.E?'توقفت العربة: صارت طاقتها كلها داخلية.':'توقفت العربة: صار جزء من طاقتها طاقة داخلية.';
 if(fin&&R.end==='top')return'بلغت العربة القمة وانعدمت سرعتها.';
 if(fin&&R.end==='exit')return'بلغت العربة نهاية السكة، وما زالت لها طاقة حركية.';
 if(fin)return`انتهى التسجيل بعد ${m('10 s')}، وما زالت العربة تتحرك.`;
 if(s.Epe>0)return s.v>0?'ينضغط النابض: تتحول الطاقة الحركية إلى كامنة مرونية.':'يتمدد النابض: تتحول الطاقة المرونية إلى حركية.';
 if(sl<-.02)return'تنزل العربة: تتحول الطاقة الكامنة الثقالية إلى حركية'+h;
 if(sl>.02)return'تصعد العربة: تتحول الطاقة الحركية إلى كامنة ثقالية'+h;
 return p.f?'يحول الاحتكاك الطاقة الحركية إلى طاقة داخلية.':'السكة أفقية ودون احتكاك: السرعة ثابتة.'}

// ---------- work of a constant force, work of the weight ----------
const LANE={drop:'شاقولي',line:'مستو مائل',wave:'منحن'};
const kind=w=>w>1e-9?'<b style="color:var(--leaf)">عمل محرك</b>: القوة تساعد على الانتقال.':w<-1e-9?'<b style="color:var(--red)">عمل مقاوم</b>: القوة تعاكس الانتقال.':'<b>عمل معدوم</b>: القوة عمودية على الانتقال.';
function sceneF(svg){const Z=fz(),big=svg.clientWidth>560;svg.style.height=(big?Math.min(300*Z,320):240*Z)+'px';const w=svg.clientWidth,H=svg.clientHeight;if(!w)return;
 const B=62*Z,gy=H-B,z=big?26:17,fl=Math.min(big?150:92,gy-z-34*Z),kf=fl/W.fm,ll=W.F*fl/W.fm*Math.cos(W.a*Math.PI/180),ML=Math.max(big?120:58,16-ll),MR=Math.max(big?150:70,16+ll),k=(w-ML-MR)/W.dm,X=x=>ML+k*x,x=X(W.d*W.u),cy=gy-z,r=W.a*Math.PI/180,l=W.F*kf,tx=x+l*Math.cos(r),ty=cy-l*Math.sin(r),st=MH.nice(W.dm/6); let gr='',h='';
 for(let v=-10*st;v<=W.dm*3;v+=st)if(X(v)>0&&X(v)<w)gr+=`M${X(v)} 0V${gy}`;for(let y=gy-k*st;y>0;y-=k*st)gr+=`M0 ${y}H${w}`;
 h=`<rect width="${w}" height="${H}" fill="var(--paper)"/><path d="${gr}" stroke="var(--g1)"/><rect y="${gy}" width="${w}" height="${B}" fill="var(--field)"/><path d="M0 ${gy}H${w}" stroke="var(--ink)" stroke-width="3"/><path d="M${X(0)} ${gy-6}v12M${X(W.d)} ${gy-6}v12" stroke="var(--ink)" stroke-width="2.6"/><text x="${X(0)}" y="${gy+23*Z}" text-anchor="middle" style="font-weight:600">A</text><text x="${X(W.d)}" y="${gy+23*Z}" text-anchor="middle" style="font-weight:600">B</text>`;
 if(W.on.AB){h+=dim(X(0),gy+42*Z,X(W.d),gy+42*Z,'',CO.i);const t=`AB = ${MH.giv(W.d,1)} m`,n=wid(t)+16;h+=X(W.d)-X(0)>n+50||X(W.d)+10+wid(t)>w?plate((X(0)+X(W.d))/2,gy+48*Z,t,CO.i,'var(--field)'):`<text x="${X(W.d)+10}" y="${gy+48*Z}" class="tag" style="fill:var(--ink);stroke:none">${t}</text>`}
 if(W.u>0)h+=`<path d="M${X(0)} ${gy}H${x}" stroke="${CO.W}" stroke-width="6"/>`;
 h+=`<rect x="${x-z}" y="${gy-2*z-1}" width="${2*z}" height="${2*z}" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.8"/>`;
 const c=Math.cos(r),ra=Math.max(z+12,Math.min(big?46:32,l*.7));
 if(W.on.ang)h+=`<path d="M${x} ${cy}H${x+z+(big?62:40)}" stroke="var(--ink)" stroke-width="1.8" stroke-dasharray="5 4"/>`+(W.a?`<path d="M${x+ra} ${cy}A${ra} ${ra} 0 0 0 ${x+ra*c} ${cy-ra*Math.sin(r)}" fill="none" stroke="var(--ink)" stroke-width="2"/>`:'');
 if(W.on.proj&&W.a%180&&Math.abs(c)>1e-9)h+=`<path d="M${tx} ${ty}V${cy}" stroke="${CO.F}" stroke-width="1.8" stroke-dasharray="5 4"/>`+arrow(x,cy,tx,cy,{width:7,color:'var(--amber)'});
 const pc=placer(4,w-4,2,gy+6);h+=arrow(x,cy,tx,ty,{color:CO.F,width:4.5})+`<circle cx="${x}" cy="${cy}" r="4" fill="var(--ink)"/>`;
 const fl2=`F = ${MH.giv(W.F)} N`,fw=wid(fl2);pc.box(x-z,cy-z,2*z,2*z);pc.seg(x,cy,tx,ty);pc.seg(0,gy,w,gy,2);if(W.on.ang){pc.seg(x,cy,x+z+(big?62:40),cy,.4);for(let i=0;i<=20;i++)pc.seg(x+ra*Math.cos(r*i/20),cy-ra*Math.sin(r*i/20),x+ra*Math.cos(r*i/20)+1,cy-ra*Math.sin(r*i/20),2)}if(W.on.proj)pc.seg(x,cy,tx,cy),pc.seg(tx,ty,tx,cy);
 h+=pc.put(fl2,CO.F,tx,ty,W.a<20?[[tx-fw*.3,ty-14]]:c>-.3?[[tx+10,ty+4]]:[[tx-fw/2,ty-10]]);
 if(W.on.ang){const low=W.a<48;const ax=x+Math.max(z,low?0:ra)+7,lo=[ax,cy+18*Z],hi=[ax,cy-7];h+=pc.put(`α = ${MH.giv(W.a)}°`,'var(--ink)',ax,cy,low?[lo,hi]:[hi,[ax,cy-14],[x+z+7,cy+19*Z],[x-z-wid('α = 60°')-8,cy+5]],1)}
 if(W.on.proj&&W.a!==90){const t=`F·cos α = ${W.hide?'؟':two(W.F*c)} N`;h+=pc.put(t,'var(--amber)',tx,cy,c>0?[[tx+10,cy+6],[tx+30,cy+6],[tx+60,cy+6]]:[[tx-wid(t)-12,cy+6],[tx-wid(t)/2,ty-32]],1)}
 svg.innerHTML=h}
// the three paths side by side: same drop h, same work
function sceneP(svg){const Z=fz(),big=svg.clientWidth>560;svg.style.height=(big?Math.min(300*Z,320):216*Z)+'px';const w=svg.clientWidth,H=svg.clientHeight;if(!w)return;
 const ls=Object.keys(LANE).filter(q=>W.op[q]),B=(big?84:80)*Z,gy=H-B,top=44*Z,P=W.m*g,z0=big?15:9,ext={drop:.35,line:W.lm,wave:3.4},ML=(W.op.h?big?104*Z:24:14),gap=big?64:40,sum=ls.reduce((a,q)=>a+ext[q],0)||1,k=Math.min((w-ML-z0*2-14-gap*ls.length)/sum,(gy-top-z0*2)/W.hm),free=(w-ML-14-gap*ls.length-k*sum)/Math.max(1,ls.length),z=Math.min(z0,Math.max(7,k*.22)),kf=Math.min(big?.7:.45,(big?46:30)/P),Y=y=>gy-k*y,QQ=v=>W.hide?'؟':v;
 let h=`<rect width="${w}" height="${H}" fill="var(--paper)"/><rect y="${gy}" width="${w}" height="${B}" fill="var(--field)"/>`,x0=ML+gap/2;
 if(ls.length){h+=`<path d="M${ML-8} ${Y(W.h)}H${w-8}" stroke="var(--soft)" stroke-width="1.8" stroke-dasharray="6 6"/>`;if(W.op.h)h+=dim(ML-10,gy-1,ML-10,Y(W.h),'',CO.i)+(big?tag(ML-20,(gy+Y(W.h))/2+6,`h = ${MH.giv(W.h,2)} m`,CO.i,'end'):`<text x="4" y="${20*Z}" class="tag" style="fill:var(--ink)">h = ${MH.giv(W.h,2)} m</text>`)}
 h+=`<path d="M0 ${gy}H${w}" stroke="var(--ink)" stroke-width="3"/>`;let over='';
 for(const q of ls){const X=x=>x0+k*x,o=along(q,W.h,W.b,P,W.up),i=Math.round(W.u*400),c=o[i],drop=q==='drop',xe=PATH[q](W.h,W.b)(1)[0],lw=k*ext[q]+free,pt=o.map(p=>`${X(p[2]).toFixed(1)} ${Y(p[3]).toFixed(1)}`),n=o[Math.min(400,i+1)],l=o[Math.max(0,i-1)],sg=W.up?-1:1,ang=drop?0:Math.atan2((n[3]-l[3])*sg,(n[2]-l[2])*sg);
  h+=drop?`<path d="M${X(0)-z-4} ${gy}V${Y(W.h)}h-9V${gy}z" fill="var(--sky)" stroke="var(--ink)" stroke-width="2.4"/>`:`<path d="M${pt.join('L')}L${X(W.up?0:xe)} ${gy}L${X(0)} ${gy}z" fill="var(--sky)"/><path d="M${X(0)} ${gy}V${Y(W.h)}M${pt.join('L')}" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"/>`;
  const v=W.up?1-W.u:W.u,sh=drop?0:z*(1-2*v),bx=X(c[2])+sh*Math.cos(ang),by=Y(c[3])-sh*Math.sin(ang),mx=bx-z*Math.sin(ang),my=by-z*Math.cos(ang),mid=drop?X(0):X(ext[q]/2);
  over+=`<g transform="translate(${bx} ${by}) rotate(${-ang*180/Math.PI})"><rect x="${-z}" y="${-2*z}" width="${2*z}" height="${2*z}" fill="var(--peach)" stroke="var(--ink)" stroke-width="2.6"/></g>`+arrow(mx,my,mx,my+P*kf,{color:CO.P,width:big?4:3.2})+(big||q===(ls.find(j=>j!=='drop')||'drop')?vlab(mx+9,my+P*kf-3,'P',CO.P,0,w):'');
  h+=`<text x="${X(0)-z-9}" y="${Y(W.h)-9}" text-anchor="middle" style="font-weight:600">A</text>`;if(!drop)h+=`<text x="${X(xe)+z*1.4+14*Z}" y="${gy-8}" text-anchor="middle" style="font-weight:600">B</text>`;else h+=`<text x="${X(0)+z+12}" y="${gy-8}" text-anchor="middle" style="font-weight:600">B</text>`;
  over+=`<text x="${mid}" y="${H-(W.op.L?29:14)*Z}" text-anchor="middle" class="tag" style="fill:${CO.W};stroke:none">${big?'W = ':''}${QQ(two(c[1]))} J</text>`+(W.op.L?`<text x="${mid}" y="${H-9*Z}" text-anchor="middle" style="fill:var(--ink)">${big?'L = ':''}${fix(o[400][0],2)} m</text>`:'');
  x0+=lw+gap}
 svg.innerHTML=h+over}
function workPage(el,api){const{ctl:c,main:a}=MH.bench(el),force=W.mode==='F';let pl=null;const svg=scn(a,force?'صندوق ينتقل من A إلى B تحت تأثير قوة ثابتة':'جسم ينزل من الارتفاع نفسه على ثلاثة مسارات'),draw=()=>force?sceneF(svg):sceneP(svg),tell=say(a);
 const tr=MH.transport(a,{toggle(){if(loop.on)loop.stop();else{if(W.u>=1)W.u=0;loop.start()}paint()},reset(){loop.stop();W.u=0;paint()},scrub(x){loop.stop();W.u=x;paint()}}),out=MH.strip(a);tr.el.querySelector('input').setAttribute('aria-label','موضع الجسم على المسار');
 MH.laws(a,force?[[CO.W,'W(F) = F·AB·cos α'],[CO.i,'α &lt; 90° : W &gt; 0'],[CO.i,'α &gt; 90° : W &lt; 0']]:[[CO.P,'P = m·g'],[CO.W,`W(P) = ${W.up?'−':'+'} m·g·h`]]);
 const tools=MH.tools(a),gbox=MH.node(a,'<div class="col"></div>'),hide=MH.button(tools,{label:'',on(){W.hide=!W.hide;paint()}});
 if(!force)MH.button(tools,{label:W.up?'النزول من جديد':'صعود الجسم',on(){W.up=!W.up;W.u=0;api.refresh()}});
 MH.toggle(tools,{label:'المنحنى',value:W.graph,on:v=>{W.graph=v;curve();paint()}});MH.button(tools,{label:'ملاءمة السلّم',on(){W.fm=W.dm=W.hm=W.lm=0;grow();paint()}});
 MH.seg(c,{label:'القوة المدروسة',value:W.mode,options:[{v:'F',label:'عمل قوة ثابتة'},{v:'P',label:'عمل الثقل'}],on:v=>{W.mode=v;W.u=0;api.refresh()}});
 const add=(q,o)=>MH.exactField(c,{...o,value:W[q],on:v=>{W[q]=v;grow();paint()}});
 if(force){add('F',{label:'شدة القوة',sym:'F',unit:'N',min:10,max:80,step:5,dec:0,lo:1,hi:5000,color:CO.F});add('d',{label:'الانتقال',sym:'AB',unit:'m',min:1,max:6,step:.5,dec:1,lo:.5,hi:1000});add('a',{label:'الزاوية بين القوة والانتقال',sym:'α',unit:'°',min:0,max:180,step:5,dec:0});
  MH.show(c,[['ang','الزاوية '+m('α'),CO.i],['AB','المسافة '+m('AB'),CO.i],['proj','مسقط القوة','var(--amber)']],W.on,()=>paint());MH.line(c,'حالات جاهزة');const cs=MH.node(c,'<div class="seg"></div>');for(const[l,v]of[['عمل محرك',60],['عمل معدوم',90],['عمل مقاوم',180]])MH.button(cs,{label:l,on(){W.a=v;W.u=0;api.refresh()}})}
 else{add('m',{label:'الكتلة',sym:'m',unit:'kg',min:1,max:10,step:.5,dec:1,lo:.1,hi:1000,color:CO.P});add('h',{label:'الارتفاع',sym:'h',unit:'m',min:.5,max:2,step:.1,dec:2,lo:.2,hi:50});add('b',{label:'ميل المستوي',sym:'β',unit:'°',min:30,max:75,step:5,dec:0,lo:20,hi:80});
  MH.show(c,[...Object.entries(LANE).map(([q,l])=>[q,l,CO.i]),['h','الارتفاع '+m('h'),CO.i],['L','طول المسار '+m('L'),CO.i]],W.op,()=>paint())}
 MH.button(c,{label:'القيم الأصلية',on(){W={...baseWork(),mode:W.mode};api.refresh()}});
 function grow(){W.fm=Math.max(W.fm,W.F);W.dm=Math.max(W.dm,W.d);W.hm=Math.max(W.hm,W.h);W.lm=Math.max(W.lm,.8,W.h/Math.tan(W.b*Math.PI/180))}
 const loop=api.loop(dt=>{W.u=Math.min(1,W.u+dt/(W.mode==='F'?3:2.5));const e=W.u>=1;if(e)loop.stop();paint();return!e});
 let ax={};function curve(){gbox.innerHTML='';pl&&pl.destroy();pl=null;ax={x:0,y:0};if(W.graph)pl=MH.plot(gbox,{label:'منحنى العمل بدلالة المسافة المقطوعة'})}
 function graph(){if(force){const M=ax.y=Math.max(ax.y,W.fm*W.dm*.5,Math.abs(work(W.F,W.d,W.a)));pl.axes({x1:W.dm,y0:-M,y1:M,xl:'x (m)',yl:'W (J)'});const f=x=>work(W.F,x,W.a),x=W.d*W.u;pl.draw([{f,to:W.d,color:CO.s,dash:'3 6',width:2.4},{f,to:x,color:CO.W},{dots:[[x,f(x)]],r:6,color:CO.W}])}
  else{const ls=Object.keys(LANE).filter(q=>W.op[q]),A=ls.map(q=>[q,along(q,W.h,W.b,W.m*g,W.up)]);ax.x=Math.max(ax.x,...A.map(o=>o[1][400][0]*1.15),1);ax.y=Math.max(ax.y,W.m*g*W.h);pl.axes({x1:ax.x,y0:W.up?-ax.y:0,y1:W.up?0:ax.y,xl:'\u2067المسافة \u2066(m)\u2069\u2069',yl:'W (J)'});const it=[{h:(W.up?-1:1)*W.m*g*W.h,color:CO.s,dash:'2 6'}];
   for(const[q,o]of A){const i=Math.round(W.u*400);it.push({pts:o.filter((_,j)=>j%8===0),color:CO.s,dash:'4 5',width:2},{pts:o.slice(0,i+1),color:CO.W},{dots:[[o[i][0],o[i][1]]],r:6,color:CO.W})}pl.draw(it)}}
 function paint(){draw();const H=v=>W.hide?'؟':v,end=W.u>=1;
  if(force){const x=W.d*W.u,w=work(W.F,x,W.a);out.set([[CO.i,'x',fix(x,2)+' m'],['var(--amber)','F·cos α',H(two(work(W.F,1,W.a)))+' N'],[CO.W,'W(F)',H(two(w))+' J']]);tell(W.hide?'':kind(work(W.F,W.d,W.a)));tr.set({on:loop.on,end,frac:W.u,text:`x = ${fix(x,2)} m`})}
  else{const w=(W.up?-1:1)*W.m*g*W.h;out.set([[CO.P,'P',H(two(W.m*g))+' N'],[CO.i,'h',MH.giv(W.h,2)+' m'],[CO.W,'W(P)',end?H(two(w))+' J':'… J']]);tell(W.hide?'':end?`${W.up?'صعود: عمل سالب (مقاوم)':'نزول: عمل موجب (محرك)'}، نفسه على كل المسارات.`:'الارتفاع نفسه، والمسارات مختلفة.',m('g = 10 N/kg'));tr.set({on:loop.on,end,frac:W.u,text:''})}
  hide.textContent=W.hide?'أظهر القيم':'أخفِ القيم';if(pl)graph()}
 grow();const ro=watch(svg,draw);curve();paint();if(!force&&W.up&&W.u===0&&!api.calm){loop.start();paint()}return()=>{ro.disconnect();pl&&pl.destroy()}}

// ---------- energy chain ----------
const PIC={battery:'<rect x="-24" y="-12" width="44" height="24" fill="var(--pen)"/><path d="M8-12H20V12H8z" fill="var(--red)"/><path d="M20-5h6v10h-6"/>',bulb:'<path d="M-8 8C-20 0-18-22 0-22S20 0 8 8z" fill="var(--peach)"/><path d="M-8 8H8V20H-8z" fill="var(--sky)"/><path d="M-5 6V-4l5 5l5-5V6" stroke="var(--red)"/>',
 air:'<path d="M-24-10c10-10 16 8 26 0s14 4 22-2M-24 6c10-10 16 8 26 0s14 4 22-2" stroke="var(--pen)"/>',dam:'<path d="M-26-14H4V18H-26z" fill="var(--sky)"/><path d="M-26-14H4" stroke="var(--pen)"/><path d="M4-22H12L22 18H4z" fill="var(--peach)"/>',
 turbine:'<circle r="20" fill="var(--sky)"/><path d="M0-20V20M-20 0H20M-14-14L14 14M14-14L-14 14"/><circle r="6" fill="var(--pen)"/>',gen:'<circle r="20" fill="var(--bg)"/><path d="M-11 0c4-12 8-12 11 0s7 12 11 0" stroke="var(--red)"/>',
 sun:'<circle r="11" fill="var(--peach)"/><path d="M0-16v-7M0 16v7M-16 0h-7M16 0h7M-11-11l-5-5M11-11l5-5M-11 11l-5 5M11 11l5 5" stroke="var(--red)"/>',panel:'<path d="M-24 14L-14-16H24L14 14z" fill="var(--pen)"/><path d="M-19-1H19M-1-16L-11 14M11-16L1 14" stroke="var(--bg)" stroke-width="2"/>',
 motor:'<rect x="-20" y="-13" width="32" height="26" fill="var(--sky)"/><path d="M12 0H25M-14 13v7M6 13v7"/>',fan:'<path d="M0 0C-14-6-10-24 0-22S6-8 0 0C12-10 26 2 20 10S4 8 0 0C2 16-16 20-20 10S-10-2 0 0z" fill="var(--sky)"/><circle r="4" fill="var(--red)"/>',
 rider:'<circle cx="-14" cy="12" r="10"/><circle cx="15" cy="12" r="10"/><path d="M-14 12L-4-4L13-4M0 11L-4-4M0 11L13-4L15 12"/><path d="M-4-5L2-16L12-6" stroke="var(--red)"/><circle cx="5" cy="-21" r="4.5" fill="var(--peach)"/>',wheel:'<circle r="20"/><path d="M0-20V20M-20 0H20M-14-14L14 14M14-14L-14 14" stroke-width="1.6"/><circle r="4" fill="var(--pen)"/>'};
const MODE={We:['We','كهربائي'],Wm:['Wm','ميكانيكي'],Er:['Er','إشعاعي'],Q:['Q','حراري']},EN={Ei:'طاقة داخلية',Ec:'طاقة حركية',Epp:'طاقة كامنة ثقالية'};
// [name, energy form stored, picture]; loss = objects that also give heat to the surroundings
const DEV={torch:{n:'مصباح الجيب',o:[['البطارية','Ei','battery'],['المصباح','Ei','bulb'],['الوسط الخارجي','Ei','air']],a:['We','Er'],loss:[1],P:[1,10,1,3,1,'W']},
 dam:{n:'سد ومنوبة',o:[['ماء السد','Epp','dam'],['العنفة','Ec','turbine'],['المنوبة','Ec','gen'],['المصباح','Ei','bulb'],['الوسط الخارجي','Ei','air']],a:['Wm','Wm','We','Er'],loss:[1,2,3],P:[10,200,10,100,1e6,'MW']},
 solar:{n:'لوح شمسي ومحرك',o:[['الشمس','Ei','sun'],['اللوح الشمسي','Ei','panel'],['المحرك','Ec','motor'],['المروحة','Ec','fan'],['الهواء','Ec','air']],a:['Er','We','Wm','Wm'],loss:[1,2,3],P:[10,200,10,50,1,'W']},
 bike:{n:'دراجة ومنوبة',o:[['الدراج','Ei','rider'],['العجلة','Ec','wheel'],['المنوبة','Ec','gen'],['المصباح','Ei','bulb'],['الوسط الخارجي','Ei','air']],a:['Wm','Wm','We','Er'],loss:[1,2,3],P:[1,6,.5,3,1,'W']}};
const eu=E=>[['GJ',1e9],['MJ',1e6],['kJ',1e3],['J',1]].find(u=>E>=u[1])||['J',1];
const en=E=>{if(E<1e5)return sig(E,5)+' J';const[u,k]=eu(E);return sig(E/k,4)+' '+u};
function chain(el,api){const{ctl:c,main:a}=MH.bench(el),D=DEV[Q.dev],N=D.o.length,n=D.a.length,[lo,hi,stp,def,mul,u]=D.P;let dash=0,pl=null;Q.P[Q.dev]??=def;
 const svg=scn(a,'السلسلة الطاقوية: '+D.n),bar=MH.node(a,'<div class="row"></div>'),next=MH.button(bar,{label:'الخطوة التالية',main:1,on(){Q.n=Math.min(n,Q.n+1);sync()}}),all=MH.button(bar,{label:'أظهر السلسلة كاملة',on(){Q.n=n;sync()}}),none=MH.button(bar,{label:'أخفِ السلسلة',on(){Q.n=0;sync()}});
 const out=MH.strip(a);MH.laws(a,[['var(--leaf)',`P = ${frac('E','t')}`],[CO.i,'E = P·t &nbsp;&nbsp; (J = W × s)']]);const tools=MH.tools(a),hide=MH.button(tools,{label:'',on(){Q.hide=!Q.hide;pw()}});MH.toggle(tools,{label:'المنحنى',value:Q.graph,on:v=>{Q.graph=v;curve();pw()}});const gbox=MH.node(a,'<div class="col"></div>');
 const dv=MH.seg(c,{label:'الجهاز',value:Q.dev,options:Object.entries(DEV).map(([v,x])=>({v,label:x.n})),on:v=>{Q.dev=v;Q.n=0;api.refresh()}});dv.el.classList.add('two');
 MH.show(c,[['form','شكل الطاقة','var(--pen)'],['name','نمط التحويل','var(--red)'],['P','الاستطاعة '+m('P'),'var(--leaf)'],['Q','التحويل الحراري '+m('Q'),CO.f]],Q.on,()=>draw());
 MH.line(c,'التحويل الكهربائي');MH.exactField(c,{label:'الاستطاعة',sym:'P',unit:u,min:lo,max:hi,step:stp,dec:stp<1?1:0,value:Q.P[Q.dev],color:'var(--leaf)',lo:stp/10,hi:hi*10,on:v=>{Q.P[Q.dev]=v;pw()}});MH.exactField(c,{label:'مدة التحويل',sym:'t',unit:'min',min:1,max:60,step:1,dec:0,value:Q.t,lo:1,hi:1440,on:v=>{Q.t=v;pw()}});
 MH.button(c,{label:'القيم الأصلية',on(){Q=baseChain();api.refresh()}});
 function draw(){const Z=fz(),ph=svg.clientWidth<560;svg.style.height=(ph?N*118-18:300)*(ph?Z:Math.min(Z,1.12))+'px';const w=svg.clientWidth,H=svg.clientHeight;if(!w)return;
  const r=(ph?39:N>4?46:52)*Math.min(Z,1.12),pos=i=>ph?[w*.36,r+8+i*(H-2*r-16)/(N-1)]:[w-r-14-(w-2*r-28)*i/(N-1),H*.53];let h=`<rect width="${w}" height="${H}" fill="var(--paper)"/>`;
  D.o.forEach((o,i)=>{const[x,y]=pos(i),nm=o[0].split(' '),fm=Q.on.form;h+=`<g transform="translate(${ph?x-r-36:x} ${ph?y:y-r-36}) scale(${ph?1:1.2})" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${PIC[o[2]]}</g><circle cx="${x}" cy="${y}" r="${r}" fill="var(--bg)" stroke="var(--ink)" stroke-width="2.6"/>`;
   nm.forEach((s,j)=>h+=`<text x="${x}" y="${y+5+(j-(nm.length-1)/2)*19*Z-(fm?11*Z:0)}" text-anchor="middle" style="font-weight:600">${s}</text>`);if(fm)h+=`<text x="${x}" y="${y+(nm.length>1?28:20)*Z}" text-anchor="middle" class="tag" style="fill:var(--pen);stroke:none">${svgSym('E',o[1].slice(1))}</text>`;
   if(i<n){const[u1,v1]=pos(i+1),known=i<Q.n,cl=known?'var(--red)':'var(--soft)',M=MODE[D.a[i]],p=ph?[x,y+r+4,u1,v1-r-5]:[x-r-4,y,u1+r+5,v1];h+=known?arrow(...p,{width:5}):`<path d="M${p[0]} ${p[1]}L${p[2]} ${p[3]}" stroke="${cl}" stroke-width="3" stroke-dasharray="3 7"/>`;
    if(known&&loop.on)h+=`<path d="M${p[0]} ${p[1]}L${p[2]+(ph?0:20)} ${p[3]-(ph?18:0)}" stroke="var(--bg)" stroke-width="3" stroke-linecap="round" stroke-dasharray="0 13" stroke-dashoffset="${-dash}"/>`;
    if(known){const X=(p[0]+p[2])/2,Yy=(p[1]+p[3])/2,s=svgSym(M[0][0],M[0].slice(1)),pt=D.a[i]==='We'&&Q.on.P?`P = ${MH.giv(Q.P[Q.dev],stp<1?1:0)} ${u}`:'';
     h+=ph?tag(X+14,Yy+5,s,'var(--red)','start')+(Q.on.name?tag(X+46*Z,Yy+5,M[1],'var(--red)','start').replace('text-anchor="start"','text-anchor="start" direction="ltr"'):'')+(pt?tag(w-6,Yy+5+(X+110*Z+wid(pt)>w?20*Z:0),pt,'var(--leaf)','end'):''):tag(X,y-14,s,'var(--red)')+(Q.on.name?tag(X,y+r+20,M[1],'var(--red)'):'')+(pt?tag(X,y+r+(Q.on.Q?64:44)*Z,pt,'var(--leaf)'):'')}}
   if(Q.on.Q&&Q.n>i&&D.loss.includes(i))h+=ph?arrow(x+r+3,y,x+r+46,y,{color:CO.f})+tag(x+r+54,y+6,'Q',CO.f,'start'):arrow(x,y+r+3,x,y+r+42,{color:CO.f})+tag(x+12,y+r+40,'Q',CO.f,'start')});svg.innerHTML=h}
 const loop=api.loop(dt=>{dash+=dt*30;draw()});
 function sync(){const end=Q.n===n;next.disabled=all.disabled=end;none.disabled=!Q.n;if(end&&!api.calm)loop.start();else loop.stop();draw()}
 let ym=0;function curve(){gbox.innerHTML='';pl&&pl.destroy();pl=null;ym=0;if(Q.graph)pl=MH.plot(gbox,{label:'الطاقة الكهربائية المحولة بدلالة الزمن'})}
 function pw(){const P=Q.P[Q.dev]*mul,E=P*Q.t*60,H=v=>Q.hide?'؟':v;out.set([['var(--leaf)','P',`${MH.giv(Q.P[Q.dev],stp<1?1:0)} ${u}`],[CO.i,'t',`${sig(Q.t*60,5)} s`],[CO.i,'E',Q.hide?'؟ '+en(E).split(' ').pop():en(E)]]);hide.textContent=Q.hide?'أظهر القيم':'أخفِ القيم';
  if(pl){const x1=Math.max(60,Q.t);ym=Math.max(ym,hi*mul*3600*.5,P*x1*60);const[un,uk]=eu(ym);pl.axes({x1,y1:ym/uk,xl:'t (min)',yl:`E (${un})`});const f=t=>P*t*60/uk;pl.draw([{f,to:Q.t,color:'var(--leaf)'},{f,from:Q.t,color:CO.s,dash:'3 6',width:2.2},{pts:[[Q.t,0],[Q.t,E/uk],[0,E/uk]],width:1.8,dash:'5 4',color:CO.i},{dots:[[Q.t,E/uk]],r:6,color:'var(--leaf)'}])}draw()}
 const ro=watch(svg,draw);curve();pw();sync();return()=>{ro.disconnect();pl&&pl.destroy()}}

// ---------- equations ----------
const col=(c,h)=>`<span style="color:${c}">${h}</span>`;
function eqs(el,api){const top=MH.node(el,'<div style="max-width:24rem;margin-bottom:16px"></div>');MH.seg(top,{label:'المستوى',value:LV,options:[{v:'mid',label:'الثالثة متوسط'},{v:'sec',label:'الثانية ثانوي'}],on:v=>{LV=v;api.refresh()}});
 const K=n=>col(CO[n],hs(n)),W1=s=>`W(${s})`;
 MH.equations(el,LV==='mid'?[{title:'مبدأ انحفاظ الطاقة',eq:'<div dir="rtl" style="text-align:right;font-size:1.1rem">الطاقة النهائية = الطاقة الابتدائية<br>+ الطاقة المستقبلة − الطاقة المقدمة</div>',note:'هذه هي الحصيلة الطاقوية للجملة. الطاقة لا تفنى ولا تستحدث.'},
  {title:'استطاعة التحويل',eq:`${col('var(--leaf)','P')} = ${frac('E','t')} &nbsp;&nbsp; E = ${col('var(--leaf)','P')}·t`,note:`${m('E')} بالجول ${m('J')}، و ${m('t')} بالثانية ${m('s')}، و ${m('P')} بالواط ${m('W')}. ${m('1 min = 60 s')}.`},
  {title:'أنماط التحويل',eq:`${sub('W','m')} &nbsp; ${sub('W','e')} &nbsp; ${sub('E','r')} &nbsp; ${col(CO.f,'Q')}`,note:`${m(sub('W','m'))} ميكانيكي، ${m(sub('W','e'))} كهربائي، ${m(sub('E','r'))} إشعاعي، ${m('Q')} حراري.`}]
 :[{title:'عمل قوة ثابتة',eq:`${W1(col(CO.F,'F'))} = ${col(CO.F,'F')}·AB·cos α`,note:`${m('α')} هي الزاوية بين شعاع القوة وشعاع الانتقال. محرك إذا كان ${m('α < 90°')}، مقاوم إذا كان ${m('α > 90°')}، معدوم إذا كان ${m('α = 90°')}.`},
  {title:'عمل الثقل',eq:`${W1(col(CO.P,'P'))} = ± m·g·h`,note:'موجب عند النزول، سالب عند الصعود. لا يتعلق بالمسار.'},
  {title:'الطاقة الحركية',eq:`${K('Ec')} = ${frac('1','2')}·m·v<sup>2</sup><br>${col(CO.Ec,'Δ'+hs('Ec'))} = Σ W`,note:'لجسم صلب في حركة انسحابية: تغير الطاقة الحركية يساوي مجموع أعمال القوى الخارجية المؤثرة عليه.'},
  {title:'الطاقة الكامنة',eq:`${K('Epp')} = m·g·y<br>${K('Epe')} = ${frac('1','2')}·K·x<sup>2</sup>`,note:`الثقالية بالنسبة إلى مستوى مرجعي نختاره، والمرونية لنابض ثابت مرونته ${m('K')} واستطالته أو انضغاطه ${m('x')}.`},
  {title:'الحصيلة الطاقوية على السكة',eq:`${K('Ec')} + ${K('Epp')} + ${K('Ei')} = E<br>${K('Ei')} = ${col(CO.f,'f')}·L`,note:`للجملة (العربة، السكة، الأرض): المجموع ${m('E')} ثابت. ${m('L')} هي المسافة المقطوعة. مع نابض نضيف ${m(hs('Epe'))}.`}])}

MH.add({id:'energy',title:'العمل والطاقة',physics:{g,run,state,energies,work,power,along,TR,vB,hForV,forces},pages:[{id:'lab',label:'التجربة',render:lab},{id:'work',label:'عمل قوة',render:workPage},{id:'chain',label:'السلسلة',render:chain},{id:'eq',label:'المعادلات',render:eqs}]});
