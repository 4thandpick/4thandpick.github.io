/* 4TH & PICK · Constructor de parlays
   Necesita los ganchos que mete inyectar.py en index.html:
   window.__4P (datos y funciones de la página), window.__4PB (picks dibujados por betBox),
   data-pk en .pick, data-td en .tdc (las .pc ya traen data-k/data-line/data-side).
   Probabilidad: Monte Carlo sobre las 4,000 simulaciones conjuntas (margen, total) de cada partido.
   Selecciones del mismo partido usan el MISMO partido simulado; las props se amarran a los puntos/margen
   de su equipo con una cópula normal (correlación aproximada) y entre sí por un factor de pase del equipo
   y un factor del jugador. Partidos distintos son independientes. */
(function(){
'use strict';
const KEY='mnfl_parlay';
const st={legs:[],stake:500,target:6,open:false,gsel:''};
try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(v&&Array.isArray(v.legs))Object.assign(st,v,{open:false})}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({legs:st.legs,stake:st.stake,target:st.target,gsel:st.gsel}))}catch(e){}};
const P=()=>window.__4P;const D=()=>P()&&P().D;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dec=a=>a==null?null:+(a<0?1+100/-a:1+a/100).toFixed(2);
const fl=x=>x%1?(+x).toFixed(1):String(x);
const pct=x=>x==null?'—':(x<.01&&x>0?'<1%':Math.round(x*100)+'%');
const mon=x=>'$'+Math.round(x).toLocaleString('es-MX');
const TZ='America/Tijuana';
const kick=g=>new Date(`${g.d}T${g.h}:00-05:00`);
const kTxt=g=>{const d=kick(g);return d.toLocaleDateString('es-MX',{timeZone:TZ,weekday:'short',day:'numeric'}).replace(/\./g,'')+' '+d.toLocaleTimeString('es-MX',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hour12:false})};
const gOf=id=>(D().games||[]).find(g=>g.id===id);
const gName=g=>g?`${g.a} @ ${g.ht}`:'?';
const sgn=x=>x>0?'+'+fl(x):x<0?'−'+fl(-x):'PK';
// ---------- inversa de la normal (Acklam) y normales ----------
function qinv(p){if(p<=0)return -8;if(p>=1)return 8;const a=[-39.6968302866538,220.946098424521,-275.928510446969,138.357751867269,-30.6647980661472,2.50662827745924],b=[-54.4760987982241,161.585836858041,-155.698979859887,66.8013118877197,-13.2806815528857],c=[-.00778489400243029,-.322396458041136,-2.40075827716184,-2.54973253934373,4.37466414146497,2.93816398269878],d=[.00778469570904146,.32246712907004,2.445134137143,3.75440866190742],pl=.02425;let q,r;
 if(p<pl){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1)}
 q=p-.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}
let _sp=null;const gn=()=>{if(_sp!==null){const v=_sp;_sp=null;return v}let u,v,s;do{u=Math.random()*2-1;v=Math.random()*2-1;s=u*u+v*v}while(!s||s>=1);const m=Math.sqrt(-2*Math.log(s)/s);_sp=v*m;return u*m};
// correlación de cada mercado de prop: z = puntos del equipo ('pts') o margen del equipo ('mg'); r = con el partido, f = factor de pase del equipo, b = factor del jugador
const CORR={py:{z:'pts',r:.40,f:.45},pc:{z:'pts',r:.30,f:.45},pa:{z:'mg',r:-.30,f:.30},ptd:{z:'pts',r:.45,f:.40},rec:{z:'pts',r:.25,f:.45},ryd:{z:'pts',r:.30,f:.45},ry:{z:'mg',r:.35,f:0},ra:{z:'mg',r:.40,f:0},rr:{z:'pts',r:.30,f:.20},td:{z:'pts',r:.40,f:.15}};
const B_PL=.45;
// ---------- selecciones ----------
const GMK={mlA:'Ganador',mlH:'Ganador',spA:'Hándicap',spH:'Hándicap',ov:'Total',un:'Total'};
function gameLeg(id,mk){const g=gOf(id);if(!g)return null;
 const o={mlA:g.ml&&g.ml[0],mlH:g.ml&&g.ml[1],spA:g.so&&g.so[0],spH:g.so&&g.so[1],ov:g.to&&g.to[0],un:g.to&&g.to[1]}[mk];
 return {t:'g',gid:id,mk,line:mk==='ov'||mk==='un'?g.tot:g.sp,o:dec(o),src:g.nv?'Novibet':(g.oa||'consenso'),at:Date.now()}}
function gHitPage(L){const sp=L.line;switch(L.mk){case'mlA':return m=>m<0?1:m===0?.5:0;case'mlH':return m=>m>0?1:m===0?.5:0;case'spA':return m=>m<sp?1:m===sp?.5:0;case'spH':return m=>m>sp?1:m===sp?.5:0;case'ov':return(m,t)=>t>sp?1:t===sp?.5:0;case'un':return(m,t)=>t<sp?1:t===sp?.5:0}}
function gLabelPage(L,g){const sp=L.line;const hs=sp>0?'−'+fl(sp):'+'+fl(-sp),as=sp>0?'+'+fl(sp):'−'+fl(-sp);switch(L.mk){case'mlA':return `${g.a} gana`;case'mlH':return `${g.ht} gana`;case'spA':return `${g.a} ${sp===0?'PK':as}`;case'spH':return `${g.ht} ${sp===0?'PK':hs}`;case'ov':return `Más de ${fl(sp)}`;case'un':return `Menos de ${fl(sp)}`}}
function propX(pid,m){return (P().PROPS||[]).find(x=>x.p.id===pid&&x.m===m)}
function propLeg(pid,m,line,side){const x=propX(pid,m);if(!x)return null;const o=P().nvO(x,line,side);return {t:'p',gid:x.op.g.id,pid,m,line,side,o:o||null,src:o?((x.nv&&x.nv[3])||'Novibet'):null,at:Date.now()}}
function tdLeg(pid){const r=(P().tdList()||[]).find(r=>r.p.id===pid);if(!r)return null;return {t:'td',gid:r.op.g.id,pid,o:r.odds||null,src:r.odds?(r.src||'Novibet'):null,at:Date.now()}}
const legKey=L=>L.t==='g'?`${L.gid}|${GMK[L.mk]}|${L.mk}`:L.t==='p'?`${L.pid}|${L.m}`:`${L.pid}|td`;
function conflict(L){const k=legKey(L);return st.legs.findIndex(x=>{if(L.t==='g'&&x.t==='g'&&x.gid===L.gid){const a=GMK[x.mk],b=GMK[L.mk];return a===b||(a!=='Total'&&b!=='Total')}return legKey(x)===k||(x.t!=='g'&&L.t!=='g'&&x.pid===L.pid&&(x.t==='td'?'td':x.m)===(L.t==='td'?'td':L.m))})}
function addLeg(L,quiet){if(!L)return toast('No encontré esa selección en los datos de hoy');const i=conflict(L);if(i>=0){st.legs[i]=L;toast('Reemplacé la selección del mismo mercado')}else{st.legs.push(L);if(!quiet)toast('Agregada al parlay · '+st.legs.length+(st.legs.length===1?' selección':' selecciones'))}save();paint();}
function removeLeg(i){st.legs.splice(i,1);save();paint()}
// info actual de una selección (probabilidad sola, momio, etiqueta, avisos)
function info(L){const g=gOf(L.gid);const I={g,warn:[],ok:!!g};if(!g){I.label='Partido que ya no está en la jornada';I.p=null;return I}
 if(kick(g)<new Date())I.warn.push('ya empezó');
 if(L.t==='g'){I.mkt=GMK[L.mk];I.label=gLabelPage(L,g);const cur=(L.mk==='ov'||L.mk==='un')?g.tot:g.sp;if(cur!==L.line)I.warn.push(`la línea ya está en ${L.mk==='ov'||L.mk==='un'?fl(cur):(L.mk==='spH'?g.ht:g.a)+' '+(L.mk==='spH'?(cur>0?'−'+fl(cur):'+'+fl(-cur)):(cur>0?'+'+fl(cur):'−'+fl(-cur)))}`);
  else if(!L.ou){const n=gameLeg(L.gid,L.mk);if(n&&n.o){L.o=n.o;L.src=n.src}}
  const sm=D().sims&&D().sims[L.gid];if(sm){const f=gHitPage(L);let c=0;for(let i=0;i<sm.ms.length;i++)c+=+f(sm.ms[i],sm.ts[i]);I.p=c/sm.ms.length}else I.p=null;I.team=null}
 else{const x=propX(L.pid,L.t==='td'?'td':L.m);const pl=x?x.p:(D().players||[]).find(p=>p.id===L.pid);I.pname=pl?pl.n:L.pid;I.team=pl?pl.t:null;I.home=pl?pl.t===g.ht:null;
  const inj=pl&&(D().injuries[pl.t]||[]).find(r=>r[0]===pl.n);if(inj&&['Out','Doubtful'].includes(inj[2]))I.warn.push(inj[2]==='Out'?'está FUERA':'en duda seria');
  if(L.t==='td'){const r=(P().tdList()||[]).find(r=>r.p.id===L.pid);I.mkt='Anota TD';I.label=`${I.pname} anota`;I.p=r?r.prob:null;if(r&&r.odds&&!L.ou){L.o=r.odds;L.src=r.src||'Novibet'}}
  else{I.mkt=P().MK[L.m]?P().MK[L.m].n:L.m;I.label=`${I.pname} ${L.side==='o'?'más de':'menos de'} ${fl(L.line)}`;if(x){const e=P().evalProp(x,L.line,10,L.side);I.p=e.prob;if(!L.ou){const o=P().nvO(x,L.line,L.side);if(o){L.o=o;L.src=(x.nv&&x.nv[3])||'Novibet'}}}else{I.p=null;I.warn.push('ya no aparece en props')}}}
 return I}
// ---------- Monte Carlo ----------
function simular(legs,N){
 const R={ok:false};const I=legs.map(info);if(!legs.length||I.some(x=>x.p==null||!x.g))return R;
 const games=[...new Set(legs.map(L=>L.gid))].sort((a,b)=>kick(gOf(a))-kick(gOf(b)));
 const G={};for(const id of games){const sm=D().sims[id];const n=sm.ms.length;const hp=[],ap=[];for(let i=0;i<n;i++){hp.push((sm.ts[i]+sm.ms[i])/2);ap.push((sm.ts[i]-sm.ms[i])/2)}
  const mu=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=(a,m)=>Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length)||1;const mh=mu(hp),ma=mu(ap),mm=mu(sm.ms);
  G[id]={sm,n,hp,ap,mh,sh:sd(hp,mh),ma,sa:sd(ap,ma),mm,smg:sd(sm.ms,mm)}}
 const teams=[...new Set(I.filter(x=>x.team).map(x=>x.team))],players=[...new Set(legs.filter(L=>L.t!=='g').map(L=>L.pid))];
 const ev=legs.map((L,j)=>{const gi=games.indexOf(L.gid);if(L.t==='g'){const f=gHitPage(L);return{gi,kind:'g',f}}
  const c=CORR[L.t==='td'?'td':L.m]||{z:'pts',r:.25,f:0};const e=Math.sqrt(Math.max(.05,1-c.r*c.r-c.f*c.f-B_PL*B_PL));const p=I[j].p;const over=L.t==='td'||L.side==='o';
  return{gi,kind:'p',c,e,home:I[j].home,ti:teams.indexOf(I[j].team),pi:players.indexOf(L.pid),over,thr:over?qinv(1-p):qinv(p)}});
 const order=games;const gEnd=games.map(id=>legs.map((L,j)=>L.gid===id?j:-1).filter(j=>j>=0));
 let all=0;const pre=new Array(games.length).fill(0);const marg=new Array(legs.length).fill(0);
 const pairs=[];for(let a=0;a<legs.length;a++)for(let b=a+1;b<legs.length;b++)if(legs[a].gid===legs[b].gid)pairs.push([a,b,0]);
 const idx=new Array(games.length),zp=new Array(games.length*2),zm=new Array(games.length),fp=new Array(teams.length),pp=new Array(players.length),hit=new Array(legs.length);
 for(let it=0;it<N;it++){
  for(let k=0;k<games.length;k++){const g=G[games[k]];const i=(Math.random()*g.n)|0;idx[k]=i;zp[2*k]=(g.hp[i]-g.mh)/g.sh;zp[2*k+1]=(g.ap[i]-g.ma)/g.sa;zm[k]=(g.sm.ms[i]-g.mm)/g.smg}
  for(let k=0;k<teams.length;k++)fp[k]=gn();for(let k=0;k<players.length;k++)pp[k]=gn();
  for(let j=0;j<legs.length;j++){const E=ev[j];const k=E.gi;if(E.kind==='g'){const g=G[games[k]];const r=E.f(g.sm.ms[idx[k]],g.sm.ts[idx[k]]);hit[j]=r>0}else{const zt=E.c.z==='pts'?(E.home?zp[2*k]:zp[2*k+1]):(E.home?zm[k]:-zm[k]);const u=E.c.r*zt+E.c.f*fp[E.ti]+B_PL*pp[E.pi]+E.e*gn();hit[j]=E.over?u>E.thr:u<E.thr}if(hit[j])marg[j]++}
  for(const q of pairs)if(hit[q[0]]&&hit[q[1]])q[2]++;
  let ok=true;for(let k=0;k<games.length;k++){for(const j of gEnd[k])if(!hit[j]){ok=false;break}if(!ok)break;pre[k]++}if(ok)all++}
 R.ok=true;R.p=all/N;R.pre=pre.map(c=>c/N);R.games=order;R.marg=marg.map(c=>c/N);R.ind=I.reduce((a,x)=>a*x.p,1);
 R.pairs=pairs.map(([a,b,c])=>{const pa=marg[a]/N,pb=marg[b]/N,pab=c/N;return{a,b,pa,pb,pab,lift:pa&&pb?pab/(pa*pb):1,bGa:pa?pab/pa:0,aGb:pb?pab/pb:0}});R.I=I;R.N=N;return R}
// ---------- ayuda / estorba (correlación de selecciones del mismo partido) ----------
const PTSM=['py','pc','pa','ptd','rec','ryd','rr','td'];
function porque(La,Lb,Ia,Ib,g){const ord=[[La,Ia],[Lb,Ib]].sort((x,y)=>(x[0].t==='g'?0:1)-(y[0].t==='g'?0:1));const [[A,IA],[B,IB]]=ord;
 if(A.t==='g'&&B.t!=='g'){const m=B.t==='td'?'td':B.m,over=B.t==='td'||B.side==='o';
  if(A.mk==='un'&&PTSM.includes(m))return over?'Menos puntos en el partido suele venir con menos yardas, recepciones y TD.':'Partido bajo y Menos de la prop empujan hacia el mismo lado.';
  if(A.mk==='ov'&&PTSM.includes(m))return over?'Partido alto = más jugadas, yardas y TD.':'Si el partido se va alto, al jugador le toca más volumen: el Menos sufre.';
  const tA=A.mk.endsWith('A')?g.a:g.ht;const fav=(A.mk.startsWith('ml'))||(A.mk==='spH'?g.sp>0:A.mk==='spA'?g.sp<0:false);
  if(['ry','ra'].includes(m))return IB.team===tA?(fav?'Si su equipo va arriba, corre más para gastar reloj.':'Si su equipo va abajo, corre menos y lanza más.'):(fav?'Si el rival de su equipo va arriba, su equipo corre menos.':'');
  if(['pa','pc','py'].includes(m))return IB.team===tA?(fav?'Si su equipo va arriba, lanza menos en el último cuarto.':'Si su equipo va abajo, lanza más para remontar.'):'Si su equipo va abajo, lanza más para remontar.';
  return ''}
 if(A.t!=='g'&&B.t!=='g'){if(IA.team&&IA.team===IB.team)return 'Mismo equipo: dependen del mismo ataque (si anota mucho, ganan los dos).';return 'Equipos contrarios: un partido de ida y vuelta les ayuda a los dos.'}
 if(A.t==='g'&&B.t==='g')return 'Hándicap y total del mismo partido según la simulación conjunta.';return ''}
function corrHTML(R,legs){if(!R.ok||!R.pairs||!R.pairs.length)return '';const I=R.I;
 const rel=R.pairs.filter(x=>Math.abs(x.bGa-x.pb)>=.04||Math.abs(x.aGb-x.pa)>=.04).sort((x,y)=>Math.abs(y.lift-1)-Math.abs(x.lift-1));
 const rows=rel.map(x=>{const up=x.lift>1;const g=I[x.a].g;const w=porque(legs[x.a],legs[x.b],I[x.a],I[x.b],g);
  return `<div class="pq-cr ${up?'up':'dn'}"><b>${up?'Se ayudan':'Se estorban'}</b><span>Si pega <i>${esc(I[x.a].label)}</i>, <i>${esc(I[x.b].label)}</i> ${up?'sube':'baja'} de ${pct(x.pb)} a <b>${pct(x.bGa)}</b>.${w?' '+esc(w):''}</span></div>`}).join('');
 const neg=rel.some(x=>x.lift<1),pos=rel.some(x=>x.lift>1);
 return `<h3>Ayuda / estorba</h3>${rows||'<p class="pq-note">Las selecciones del mismo partido casi no se afectan entre sí.</p>'}${neg?'<p class="pq-note">⚠ Hay selecciones que se pelean: pagas por dos cosas que difícilmente pegan juntas. Considera quitar una.</p>':''}${pos?'<p class="pq-note">Las que se ayudan suben la probabilidad del boleto, pero Novibet suele bloquear o bajar la cuota de combinadas así.</p>':''}`}
// ---------- UI ----------
const css=`
#pq-fab{position:fixed;right:16px;bottom:22px;z-index:30;display:flex;align-items:center;gap:10px;background:var(--blue);color:#fff;border:0;border-radius:999px;padding:11px 16px 11px 13px;font:800 15px var(--cond,"Barlow Condensed",sans-serif);letter-spacing:.04em;text-transform:uppercase;box-shadow:0 10px 30px rgba(0,0,0,.45);cursor:pointer}
#pq-fab b{background:#0c1613;color:var(--fd);border-radius:999px;padding:2px 9px;font:500 13px var(--mono,monospace)}
#pq-fab svg{width:20px;height:20px}
@media(max-width:760px){#pq-fab{bottom:calc(84px + env(safe-area-inset-bottom,0px));right:12px}}
.pq-add{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;background:transparent;color:var(--fd);border:1px solid var(--blue);border-radius:999px;padding:7px 14px;font:700 12px Manrope,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
.pq-add.on{background:var(--blue);color:#fff}
.cd .pq-add{margin:0 14px 14px}
#pq-bg{position:fixed;inset:0;background:rgba(5,8,12,.6);z-index:40}
#pq{position:fixed;top:0;right:0;bottom:0;width:min(460px,100vw);z-index:41;background:var(--bg);border-left:1px solid var(--line);display:flex;flex-direction:column;color:var(--ink,#eef2f8)}
@media(max-width:760px){#pq{top:auto;left:0;width:100vw;height:92vh;border-left:0;border-top:1px solid var(--line);border-radius:22px 22px 0 0}}
#pq header{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 12px;border-bottom:1px solid var(--line)}
#pq header h2{font:800 26px var(--cond,"Barlow Condensed",sans-serif);text-transform:uppercase;margin:0;letter-spacing:.01em}
#pq header small{display:block;color:var(--mut);font:500 12px Manrope,system-ui,sans-serif;text-transform:none}
#pq .x{background:var(--pill);color:#eef2f8;border:0;border-radius:999px;width:36px;height:36px;font-size:20px;cursor:pointer}
#pq .bd{overflow-y:auto;padding:14px 16px 28px;display:flex;flex-direction:column;gap:14px}
#pq h3{font:800 18px var(--cond,"Barlow Condensed",sans-serif);text-transform:uppercase;margin:4px 0 0;letter-spacing:.02em;color:#c9d3e2}
.pq-leg{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;background:var(--p1);border:1px solid var(--line);border-left:4px solid var(--tc);border-radius:16px;padding:10px 10px 10px 12px}
.pq-leg .t{font:700 15px Manrope,system-ui,sans-serif;line-height:1.25}
.pq-leg .s{color:var(--mut);font:500 12px Manrope,system-ui,sans-serif;margin-top:2px}
.pq-leg .w{color:#ff9f43;font:700 12px Manrope,system-ui,sans-serif;margin-top:3px}
.pq-leg .pr{font:500 13px var(--mono,monospace);color:var(--fd);text-align:right;white-space:nowrap}
.pq-leg input{width:66px;background:var(--box);color:#eef2f8;border:1px solid var(--blue);border-radius:10px;padding:7px 6px;font:500 14px var(--mono,monospace);text-align:center}
.pq-leg .rm{background:none;border:0;color:var(--mut);font-size:20px;cursor:pointer;padding:0 2px}
.pq-sg{font:700 11px Manrope,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#a78bfa;margin:2px 0 -6px 2px}
.pq-empty{background:var(--p1);border:1px dashed var(--line);border-radius:16px;padding:16px;color:var(--mut);font:500 14px Manrope,system-ui,sans-serif}
.pq-sum{background:var(--box);border:2px solid var(--blue);border-radius:20px;padding:14px;display:grid;gap:12px}
.pq-kp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.pq-kp>div{background:#0c1613;border-radius:14px;padding:8px 6px;text-align:center}
.pq-kp small{display:block;color:var(--mut);font:600 11px Manrope,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em}
.pq-kp b{font:800 24px var(--cond,"Barlow Condensed",sans-serif)}
.pq-kp b.hi{color:#3ddc84}.pq-kp b.lo{color:#ff6b9a}
.pq-st{display:flex;align-items:center;gap:10px;font:600 14px Manrope,system-ui,sans-serif}
.pq-st input{width:110px;background:#0c1613;color:#eef2f8;border:1px solid var(--line);border-radius:12px;padding:9px 10px;font:500 16px var(--mono,monospace)}
.pq-txt{color:#c9d3e2;font:500 13.5px/1.5 Manrope,system-ui,sans-serif;margin:0}
.pq-txt b{color:#eef2f8}
.pq-co{display:grid;gap:6px}
.pq-co div{display:flex;justify-content:space-between;gap:10px;background:var(--p1);border-radius:12px;padding:9px 12px;font:500 13.5px Manrope,system-ui,sans-serif}
.pq-co div b{font:500 14px var(--mono,monospace);color:#3ddc84;white-space:nowrap}
.pq-row{display:flex;flex-wrap:wrap;gap:8px}
.pq-btn{background:var(--pill);color:#eef2f8;border:1px solid var(--line);border-radius:999px;padding:9px 14px;font:700 12.5px Manrope,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;cursor:pointer}
.pq-btn.pri{background:var(--blue);border-color:var(--blue);color:#fff}
.pq-pick select{width:100%;background:#0c1613;color:#eef2f8;border:1px solid var(--line);border-radius:12px;padding:10px;font:600 14px Manrope,system-ui,sans-serif}
.pq-mk{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}
.pq-mk button{display:flex;justify-content:space-between;gap:8px;background:var(--p1);color:#eef2f8;border:1px solid var(--line);border-radius:12px;padding:9px 10px;font:600 13.5px Manrope,system-ui,sans-serif;cursor:pointer;text-align:left}
.pq-mk button span{color:var(--mut);font:500 12.5px var(--mono,monospace);white-space:nowrap}
.pq-mk button.on{border-color:var(--blue);background:var(--box)}
.pq-cr{display:grid;gap:3px;background:var(--p1);border:1px solid var(--line);border-left:4px solid #4ade80;border-radius:12px;padding:9px 12px;font:500 13px/1.45 Manrope,system-ui,sans-serif;color:#c9d3e2}.pq-cr.dn{border-left-color:#e53935}.pq-cr>b{font:800 13px Manrope,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.05em;color:#4ade80}.pq-cr.dn>b{color:#ff6b6b}.pq-cr i{font-style:normal;color:#eef2f8;font-weight:700}
.pq-note{color:var(--mut);font:500 12px/1.45 Manrope,system-ui,sans-serif;margin:0}
#pq-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(140px + env(safe-area-inset-bottom,0px));z-index:50;background:#eef2f8;color:#0c1613;border-radius:999px;padding:9px 16px;font:700 13px Manrope,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.4);pointer-events:none}
`;
const ICO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
let tt=null;function toast(m){let e=document.getElementById('pq-toast');if(!e){e=document.createElement('div');e.id='pq-toast';document.body.appendChild(e)}e.textContent=m;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,1800)}
const combOdds=()=>st.legs.reduce((a,L)=>a*(L.o||1),1);
const allOdds=()=>st.legs.every(L=>L.o>1);
function fab(){let b=document.getElementById('pq-fab');if(!b){b=document.createElement('button');b.id='pq-fab';b.type='button';b.onclick=()=>{st.open=true;paint()};document.body.appendChild(b)}
 const n=st.legs.length;b.innerHTML=`${ICO}<span>${n?'Parlay':'Armar parlay'}</span>${n?`<b>${n} · ${allOdds()?combOdds().toFixed(2):'—'}</b>`:''}`;b.setAttribute('aria-label','Abrir constructor de parlays')}
const tcol=t=>{const n=D()&&D().names&&D().names[t];return n?n[3]:'var(--blue)'};
function legHTML(L,i,I,sg){const g=I.g;const tc=L.t==='g'?(L.mk==='ov'?'#ff9f43':L.mk==='un'?'var(--fd)':tcol(L.mk.endsWith('A')?g&&g.a:g&&g.ht)):tcol(I.team);
 return `<div class="pq-leg" style="--tc:${esc(tc)}"><div><div class="t">${esc(I.label)}</div><div class="s">${esc(gName(g))}${g?' · '+esc(kTxt(g)):''} · ${esc(I.mkt||'')} · ${L.o?esc(L.ou?'momio tuyo':(L.src||'')):'sin momio, ponlo'}</div>${I.warn.length?`<div class="w">⚠ ${esc(I.warn.join(' · '))}</div>`:''}</div>
 <div class="pr" title="Probabilidad sola según la simulación">${pct(I.p)}</div><div style="display:flex;align-items:center;gap:4px"><input inputmode="decimal" data-i="${i}" value="${L.o?L.o.toFixed(2):''}" placeholder="momio" aria-label="Momio decimal"><button class="rm" data-rm="${i}" aria-label="Quitar">×</button></div></div>`}
function paint(){if(!D())return;fab();marks();let bg=document.getElementById('pq-bg'),el=document.getElementById('pq');
 if(!st.open){if(bg)bg.remove();if(el)el.remove();document.body.style.overflow='';return}
 if(!bg){bg=document.createElement('div');bg.id='pq-bg';bg.onclick=()=>{st.open=false;paint()};document.body.appendChild(bg)}
 if(!el){el=document.createElement('aside');el.id='pq';el.setAttribute('role','dialog');el.setAttribute('aria-label','Constructor de parlays');document.body.appendChild(el);el.addEventListener('click',onPanel);el.addEventListener('change',onChange)}
 document.body.style.overflow='hidden';
 const sc=el.querySelector('.bd')?el.querySelector('.bd').scrollTop:0;
 const legs=st.legs;const R=simular(legs,legs.length>6?30000:20000);const I=R.I||legs.map(info);
 const byG={};legs.forEach((L,i)=>{(byG[L.gid]??=[]).push(i)});
 const ord=Object.keys(byG).sort((a,b)=>{const ga=gOf(a),gb=gOf(b);return(ga?kick(ga):0)-(gb?kick(gb):0)});
 let lh='';for(const id of ord){const ix=byG[id];if(ix.length>1)lh+=`<div class="pq-sg">Mismo partido · ${esc(gName(gOf(id)))} · se simulan juntas</div>`;for(const i of ix)lh+=legHTML(legs[i],i,I[i])}
 const od=combOdds(),full=allOdds(),pay=st.stake*od;const pide=full?1/od:null;
 const sgp=Object.values(byG).some(a=>a.length>1);const sgProps=Object.values(byG).some(a=>a.length>1&&a.some(i=>legs[i].t!=='g'));
 let sum='';
 if(legs.length){const p=R.ok?R.p:null;const evv=p!=null&&full?p*od-1:null;
  sum=`<div class="pq-sum"><div class="pq-st"><label for="pq-stake">Apuesta</label><input id="pq-stake" inputmode="numeric" value="${st.stake}"><span style="color:var(--mut);font-size:13px">MXN</span></div>
  <div class="pq-kp"><div><small>Cuota</small><b>${full?od.toFixed(2):'—'}</b></div><div><small>Pago</small><b>${full?mon(pay):'—'}</b></div><div><small>Ganancia</small><b class="hi">${full?mon(pay-st.stake):'—'}</b></div></div>
  <div class="pq-kp"><div><small>Simulación</small><b class="${p!=null&&pide!=null?(p>pide?'hi':'lo'):''}">${pct(p)}</b></div><div><small>Pide la cuota</small><b>${pct(pide)}</b></div><div><small>Valor esperado</small><b class="${evv==null?'':evv>0?'hi':'lo'}">${evv==null?'—':(evv>0?'+':'')+Math.round(evv*100)+'%'}</b></div></div>
  ${p!=null?`<p class="pq-txt">Pega en <b>${pct(p)}</b> de ${R.N.toLocaleString('es-MX')} jornadas simuladas, más o menos <b>1 de cada ${p>0?Math.max(1,Math.round(1/p)):'∞'}</b>. ${sgp?`Si las selecciones fueran independientes saldría ${pct(R.ind)}; ${R.p>R.ind+.005?'las del mismo partido se ayudan entre sí':R.p<R.ind-.005?'las del mismo partido se estorban (van en sentido contrario)':'la correlación casi no mueve nada'}. `:''}${full?`Cuota justa según la simulación: <b>${p>0?(1/p).toFixed(2):'—'}</b>${p>0?(1/p<od?' (Novibet paga más: hay valor)':' (Novibet paga menos que lo justo)'):''}.`:'Pon el momio de las selecciones que no lo tienen para ver la cuota.'}</p>`:`<p class="pq-txt">No pude simular alguna selección (partido sin simulación o prop que ya no está).</p>`}
  </div>`;
  if(R.ok&&full&&ord.length>1){let co='';for(let k=0;k<ord.length-1;k++){const pk=R.pre[k];const v=pk>0?pay*R.p/pk:0;const gs=ord.slice(0,k+1).map(id=>gName(gOf(id)));co+=`<div><span>Si pega${k?'n':''} ${k?'hasta ':''}${esc(gs[gs.length-1])} <small style="color:var(--mut)">(${pct(R.p/pk)} de ir por todo)</small></span><b>${mon(v)}</b></div>`}
   sum+=`<h3>Cerrar o ir por todo</h3><p class="pq-note">Valor justo del boleto si van pegando las selecciones en orden de horario: lo que vale quedarte con el boleto según la simulación. Si Novibet te ofrece un cash out cerca o arriba de esta cifra, cerrar es buen negocio; si ofrece mucho menos, conviene ir por todo (o cubrir con otra apuesta).</p><div class="pq-co">${co}<div><span>Pegan todas</span><b>${mon(pay)}</b></div></div>`}
 }
 const gl=(D().games||[]).filter(g=>kick(g)>new Date()&&D().sims&&D().sims[g.id]).sort((a,b)=>kick(a)-kick(b));if(!gl.some(g=>g.id===st.gsel))st.gsel=gl[0]?gl[0].id:'';
 const gs=gOf(st.gsel);let mk='';if(gs){const sm=D().sims[gs.id];for(const k of ['mlA','mlH','spA','spH','ov','un']){const L=gameLeg(gs.id,k);const f=gHitPage(L);let c=0;for(let i=0;i<sm.ms.length;i++)c+=+f(sm.ms[i],sm.ts[i]);const on=st.legs.some(x=>x.t==='g'&&x.gid===gs.id&&x.mk===k);mk+=`<button type="button" class="${on?'on':''}" data-gm="${k}">${esc(gLabelPage(L,gs))}<span>${L.o?L.o.toFixed(2):'—'} · ${pct(c/sm.ms.length)}</span></button>`}}
 el.innerHTML=`<header><div><h2>Constructor de parlays</h2><small>Cada momio lleva el nombre de su casa · probabilidad con el simulador (partidos del mismo juego van juntos)</small></div><button class="x" data-close aria-label="Cerrar">×</button></header><div class="bd">
 <h3>Selecciones del boleto${legs.length?' · '+legs.length:''}</h3>${legs.length?lh:`<div class="pq-empty">Toca <b>+ Parlay</b> en cualquier pick, prop o anotador de TD, o agrega líneas principales aquí abajo. También puedes pedir un boleto automático.</div>`}
 ${sum}
 ${corrHTML(R,legs)}
 ${sgProps?`<p class="pq-note">⚠ Novibet normalmente no deja combinar props con otras selecciones del mismo partido (no las marca para crear apuesta). Si no te deja, cambia esa selección o haz el boleto sin ella. La correlación de las props es aproximada.</p>`:sgp?`<p class="pq-note">Revisa en Novibet que te deje combinar las selecciones del mismo partido; si sí, el momio puede ser distinto al multiplicado.</p>`:''}
 <h3>Agregar línea principal</h3><div class="pq-pick"><select id="pq-g">${gl.map(g=>`<option value="${esc(g.id)}" ${g.id===st.gsel?'selected':''}>${esc(gName(g))} · ${esc(kTxt(g))}</option>`).join('')}</select><div class="pq-mk">${mk}</div></div>
 <h3>Boleto automático estilo prime</h3><p class="pq-note">Una selección por partido, siempre a favor de la postura del partido: la más probable entre hándicap, total o ganador favorito, prefiriendo las que la simulación ve por arriba de lo que pide el momio de Novibet. Suma de la más segura a la menos segura hasta llegar a la cuota que pidas. Reemplaza tus selecciones.</p>
 <div class="pq-row" style="align-items:center"><span class="pq-st">Cuota objetivo <input id="pq-tg" inputmode="decimal" value="${st.target}" style="width:80px"></span><button class="pq-btn pri" data-auto>Armar boleto</button></div>
 ${legs.length?`<div class="pq-row"><button class="pq-btn pri" data-copy>Copiar boleto</button><button class="pq-btn" data-clear>Vaciar</button></div>`:''}
 <p class="pq-note">La simulación usa 4,000 partidos por juego (85% línea de Novibet, 15% modelo propio). Las props usan la probabilidad final de la página (modelo recalibrado 40% + Novibet sin margen 60%) y se amarran a los puntos y al margen de su equipo. Referencia para decidir, no garantía. +18 · Juega con responsabilidad.</p></div>`;
 const bd=el.querySelector('.bd');if(bd)bd.scrollTop=sc}
function onPanel(e){const t=e.target;
 if(t.closest('[data-close]')){st.open=false;paint();return}
 const rm=t.closest('[data-rm]');if(rm){removeLeg(+rm.dataset.rm);return}
 const gm=t.closest('[data-gm]');if(gm){const k=gm.dataset.gm;const i=st.legs.findIndex(x=>x.t==='g'&&x.gid===st.gsel&&x.mk===k);if(i>=0)removeLeg(i);else addLeg(gameLeg(st.gsel,k),true);return}
 if(t.closest('[data-clear]')){st.legs=[];save();paint();return}
 if(t.closest('[data-auto]')){autoPrime();return}
 if(t.closest('[data-copy]')){copy();return}}
function onChange(e){const t=e.target;
 if(t.id==='pq-g'){st.gsel=t.value;save();paint();return}
 if(t.id==='pq-stake'){const v=parseFloat(String(t.value).replace(/[^\d.]/g,''));if(v>0){st.stake=v;save()}paint();return}
 if(t.id==='pq-tg'){const v=parseFloat(t.value);if(v>1){st.target=v;save()}return}
 if(t.dataset.i!=null){const L=st.legs[+t.dataset.i];const v=parseFloat(String(t.value).replace(',','.'));if(L){if(v>1){L.o=+v.toFixed(2);L.ou=1}else{L.ou=0;L.o=null}save();paint()}}}
function autoPrime(){const tg=st.target>1?st.target:6;const c=[];
 for(const g of (D().games||[])){if(kick(g)<new Date()||!D().sims||!D().sims[g.id])continue;const sm=D().sims[g.id];let best=null;
  for(const k of ['spA','spH','ov','un','mlA','mlH']){const L=gameLeg(g.id,k);if(!L.o||L.o<1.2)continue;const f=gHitPage(L);let s=0;for(let i=0;i<sm.ms.length;i++)s+=+f(sm.ms[i],sm.ts[i]);const p=s/sm.ms.length;
   if((k==='mlA'||k==='mlH')&&L.o>1.75)continue;if(window.__coh&&!window.__coh(g.id,k[0]==='m'?'ml':k[0]==='s'?'sp':'tot',k==='ov'?'Más':k==='un'?'Menos':k.endsWith('A')?g.a:g.ht))continue;const v=p>=1/L.o-.005?1:0;if(!best||v>best.v||(v===best.v&&p>best.p))best={L,p,v}}
  if(best)c.push(best)}
 c.sort((a,b)=>b.v-a.v||b.p-a.p);const out=[];let od=1;for(const x of c){if(od>=tg)break;out.push(x.L);od*=x.L.o}
 if(!out.length){toast('No hay partidos con momio para armarlo');return}
 st.legs=out;save();paint();toast(od>=tg?`Listo: ${out.length} selecciones, cuota ${od.toFixed(2)}`:`Solo llegué a ${od.toFixed(2)} con todos los partidos`)}
function copy(){const R=simular(st.legs,20000);const I=R.I||st.legs.map(info);const od=combOdds();
 const lines=st.legs.map((L,i)=>`${i+1}. ${gName(I[i].g)} — ${I[i].mkt}: ${I[i].label} @ ${L.o?L.o.toFixed(2):'?'}`);
 const txt=`4TH & PICK · Parlay (${st.legs.length} selecciones)\n${lines.join('\n')}\nCuota ${allOdds()?od.toFixed(2):'?'} · ${mon(st.stake)} → ${allOdds()?mon(st.stake*od):'?'}${R.ok?` · Simulación ${pct(R.p)}`:''}`;
 const done=()=>toast('Boleto copiado');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>fallback(txt));else fallback(txt);
 function fallback(s){const a=document.createElement('textarea');a.value=s;document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){toast('No pude copiar')}a.remove()}}
// ---------- botones "+ Parlay" en las tarjetas ----------
function specOf(card){
 if(card.dataset.pk){const k=card.dataset.pk.split('|');const id=k[0];
  if(k[1]==='p')return [{t:'p',pid:k[2],m:k[3],line:+k[4],side:k[5]}];
  if(k[1]==='combo'){const gp=P().gamePicks(id);if(!gp||!gp.sideB)return null;return [{t:'g',gid:id,mk:gp.sideB.k.split('|')[1]},{t:'g',gid:id,mk:gp.totB.k.split('|')[1]}]}
  if(GMK[k[1]])return [{t:'g',gid:id,mk:k[1]}];return null}
 if(card.classList.contains('pc')){const [pid,m]=card.dataset.k.split('|');if(m==='td')return [{t:'td',pid}];return [{t:'p',pid,m,line:+card.dataset.line,side:card.dataset.side}]}
 if(card.dataset.td)return [{t:'td',pid:card.dataset.td}];return null}
const mkLeg=s=>s.t==='g'?gameLeg(s.gid,s.mk):s.t==='p'?propLeg(s.pid,s.m,s.line,s.side):tdLeg(s.pid);
const inParlay=s=>st.legs.some(L=>L.t===s.t&&(s.t==='g'?L.gid===s.gid&&L.mk===s.mk:s.t==='p'?L.pid===s.pid&&L.m===s.m&&L.line===s.line&&L.side===s.side:L.pid===s.pid));
function marks(){const app=document.getElementById('app');if(!app)return;
 app.querySelectorAll('.pick[data-pk],.pc[data-k],.tdc[data-td]').forEach(c=>{const sp=specOf(c);let b=c.querySelector(':scope > .pq-add');if(!sp){if(b)b.remove();return}
  if(!b){b=document.createElement('button');b.type='button';b.className='pq-add';c.appendChild(b)}
  const on=sp.every(inParlay);b.classList.toggle('on',on);b.textContent=on?'✓ En el parlay':'+ Parlay'})}
document.addEventListener('click',e=>{const b=e.target.closest('.pq-add');if(!b)return;e.preventDefault();e.stopPropagation();const c=b.parentElement;const sp=specOf(c);if(!sp)return;
 if(sp.every(inParlay)){st.legs=st.legs.filter(L=>!sp.some(s=>L.t===s.t&&(s.t==='g'?L.gid===s.gid&&L.mk===s.mk:L.pid===s.pid&&(s.t==='td'||L.m===s.m))));save();paint();toast('Quitada del parlay');return}
 const ls=sp.map(mkLeg);if(ls.some(l=>!l)){toast('No encontré esa selección en los datos de hoy');return}ls.forEach(l=>addLeg(l,ls.length>1));if(ls.length>1)toast('Agregadas las 2 selecciones de la combinada')},true);
// ---------- arranque ----------
const st0=document.createElement('style');st0.textContent=css;document.head.appendChild(st0);
let mo=null;function boot(){if(!D()){setTimeout(boot,250);return}paint();
 const app=document.getElementById('app');if(app&&!mo){mo=new MutationObserver(()=>{mo.disconnect();marks();mo.observe(app,{childList:true,subtree:true})});mo.observe(app,{childList:true,subtree:true})}
 if(location.hash==='#parlay'){st.open=true;paint()}}
addEventListener('hashchange',()=>{if(location.hash==='#parlay'){st.open=true;paint()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&st.open){st.open=false;paint()}});
boot();
})();
