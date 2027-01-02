/* 4th & Pick · En vivo
   Módulo aparte para la versión pública (GitHub Pages). build_publico.py lo copia y agrega:
   pestaña #envivo, la llamada window.EV.view(app, D, IMG) en route() y el <script src="envivo.js">.
   Lee la API pública de ESPN desde el navegador del visitante (CORS abierto): marcador, jugada por jugada, box score.
   Recalcula líneas principales, props y TD de Novibet que vienen en datos_nfl.json.
   Modelo: previo = centro de la simulación (sims.cm/ct: 70% línea + 30% modelo) o la línea; lo que falta del juego
   se mezcla con el ritmo real (peso del previo 1800 s marcador, 5400 s props); normal con desviación ∝ raíz del tiempo restante. */
(function(){
'use strict';
const API='https://site.api.espn.com/apis/site/v2/sports/football/nfl/';
const E2N={LAR:'LA',WSH:'WAS'};               // ESPN -> nflverse
const ab=a=>E2N[a]||a;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const phi=z=>{const t=1/(1+.2316419*Math.abs(z));const d=.3989423*Math.exp(-z*z/2);const p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const iphi=p=>{p=Math.min(.999,Math.max(.001,p));let lo=-5,hi=5;for(let i=0;i<50;i++){const m=(lo+hi)/2;phi(m)<p?lo=m:hi=m}return (lo+hi)/2};
const pOver=(m,sd,l)=>sd<.05?(m>l?1:m<l?0:.5):1-phi((l-m)/sd);
const pct=x=>Math.round(x*100)+'%';
const dec=a=>a==null?null:a>0?1+a/100:1+100/-a;
const fl=x=>(Math.round(x*2)/2).toFixed(1).replace(/\.0$/,'');
const EP=y=>Math.max(-.5,6.1-.0702*y);
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z ]/g,' ').replace(/\b(jr|sr|ii|iii|iv)\b/g,'').replace(/\s+/g,' ').trim();
const TIPOS={'Rush':'Carrera','Pass Reception':'Pase completo','Pass Incompletion':'Pase incompleto','Sack':'Captura','Penalty':'Castigo','Punt':'Despeje','Field Goal Good':'Gol de campo bueno','Field Goal Missed':'Gol de campo fallado','Kickoff':'Patada inicial','Pass Interception Return':'Intercepción','Interception Return Touchdown':'Intercepción para TD','Fumble Recovery (Opponent)':'Balón suelto perdido','Fumble Recovery (Own)':'Balón suelto recuperado','Fumble Return Touchdown':'Balón suelto para TD','Passing Touchdown':'TD de pase','Rushing Touchdown':'TD de carrera','Timeout':'Tiempo fuera','Extra Point Good':'Punto extra','Extra Point Missed':'Punto extra fallado','Two-minute warning':'Aviso de dos minutos','End Period':'Fin del cuarto','End of Half':'Fin de la mitad','End of Game':'Fin del juego','Kickoff Return (Offense)':'Regreso de patada','Punt Return':'Regreso de despeje','Safety':'Safety','Blocked Punt':'Despeje bloqueado','Blocked Field Goal':'Gol de campo bloqueado','Two Point Pass':'Conversión de 2 (pase)','Two Point Rush':'Conversión de 2 (carrera)','Official Timeout':'Tiempo fuera oficial'};
const tipo=t=>TIPOS[t]||t||'';
// props: clave de datos_nfl.json (nvp) -> estadística del box score de ESPN
const PK={py:['Yardas de pase','py',1],pa:['Pases intentados','pa',0],pc:['Pases completos','pc',0],ptd:['TD de pase','ptd',0],ry:['Yardas por tierra','ry',1],ra:['Acarreos','ra',0],ryd:['Yardas por recepción','ryd',1],rec:['Recepciones','rec',0],rr:['Yardas tierra + recepción','rr',1]};

let D=null,IMG=null,APP=null,SB=null,SEL=null,timer=null,sbTimer=null,nextAt=0,fails=0,G=null,prev={},fCur=null,fRaf=0,lastSel=null,pillTimer=null;

const css=`
.ev .evtop{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap}
.ev .evst{display:flex;align-items:center;gap:8px;font:500 13px "DM Mono",ui-monospace,monospace;color:var(--mut)}
.evdot{width:9px;height:9px;border-radius:50%;background:#56657a;flex:none}
.evdot.on{background:var(--bad,#e53935);animation:evp 1.4s infinite}
@keyframes evp{0%{box-shadow:0 0 0 0 rgba(229,57,53,.6)}70%{box-shadow:0 0 0 8px rgba(229,57,53,0)}}
@media(prefers-reduced-motion:reduce){.evdot.on{animation:none}}
.evgames{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 0 10px;margin-top:14px}
.evg{flex:none;scroll-snap-align:start;display:grid;grid-template-columns:auto auto;gap:2px 10px;align-items:center;background:var(--p1);border:1px solid var(--line);border-radius:16px;padding:9px 12px;cursor:pointer;color:var(--ink);font:inherit;text-align:left;min-width:132px}
.evg.on{border:2px solid var(--blue);background:#0f1f3d}
.evg b{font:800 18px var(--cond);text-transform:uppercase}
.evg span{font:500 14px "DM Mono",ui-monospace,monospace;text-align:right}
.evg small{grid-column:1/-1;font:600 12px Manrope,sans-serif;color:var(--mut);display:flex;gap:6px;align-items:center}
.evg small.live{color:#ff6b6b}
.evtrk{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px;margin-top:8px}
@media(max-width:860px){.evtrk{grid-template-columns:minmax(0,1fr)}}
.evboard{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;background:var(--p1);border:1px solid var(--line);border-bottom:0;border-radius:20px 20px 0 0;padding:10px 14px}
.evtm{display:flex;align-items:center;gap:10px}.evtm.r{justify-content:flex-end}
.evtm .lg{width:34px;height:34px;object-fit:contain}
.evtm .ab{font:800 18px var(--cond);padding:2px 8px;border-radius:6px;color:#fff}
.evtm .sc{font:800 clamp(34px,5vw,46px)/1 var(--cond);font-variant-numeric:tabular-nums}
.evpos{width:10px;height:10px;border-radius:50%;background:var(--gold);visibility:hidden}
.evmid{text-align:center;font:500 13px "DM Mono",ui-monospace,monospace;color:var(--mut);white-space:nowrap}
.evmid b{display:block;color:#fff;font:800 20px var(--cond);text-transform:uppercase}
.evfield{position:relative;aspect-ratio:120/53.3;border-radius:0 0 20px 20px;overflow:hidden;border:1px solid var(--line);border-top:0}
.evfield svg{position:absolute;inset:0;width:100%;height:100%}
.evfl{display:flex;justify-content:space-between;gap:10px;font-size:13px;color:var(--mut);margin-top:6px}
.evfeed{background:var(--p1);border:1px solid var(--line);border-radius:20px;overflow:hidden;display:flex;flex-direction:column;max-height:520px}
.evfeed h3{padding:12px 14px;border-bottom:1px solid var(--line);font-size:20px}
.evfeed ol{list-style:none;margin:0;padding:0;overflow-y:auto}
.evfeed li{padding:9px 14px;border-bottom:1px solid var(--line);font-size:14px;line-height:1.4}
.evfeed li i{display:block;font:500 12px "DM Mono",ui-monospace,monospace;color:var(--mut);font-style:normal}
.evfeed li.big{background:rgba(245,184,61,.12)}
.evfeed li.to{box-shadow:inset 3px 0 0 var(--bad,#e53935)}
.evk{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:16px}
.evk div{background:var(--p1);border:1px solid var(--line);border-radius:18px;padding:10px 14px}
.evk small{display:block;font-size:13px;color:var(--mut)}
.evk b{font:800 26px var(--cond);font-variant-numeric:tabular-nums;line-height:1.1}
.ev h3.evh{margin:24px 0 10px;font-size:24px}
.evc{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:10px}
.evp{background:var(--p1);border:1px solid var(--line);border-radius:20px;padding:12px 14px;display:flex;flex-direction:column;gap:6px}
.evp.hot{border:2px solid var(--ok,#4ade80)}
.evp.dead{opacity:.5}
.evr{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.evn{font-weight:700;font-size:15px;line-height:1.25}
.evpr{font:800 34px/1 var(--cond);color:var(--cyan);font-variant-numeric:tabular-nums}
.evch{font:500 13px "DM Mono",ui-monospace,monospace;white-space:nowrap}
.evs{font-size:13px;color:var(--mut)}
.evm{display:flex;justify-content:space-between;gap:8px;border-top:1px dashed var(--line);padding-top:8px;font:500 13px "DM Mono",ui-monospace,monospace;color:var(--mut)}
.evm b{color:var(--ink)}
.evup{color:var(--ok,#4ade80)}.evdn{color:#ff6b6b}
.evmore{margin-top:10px;background:var(--p1);border:1px solid var(--line);border-radius:18px;padding:10px 14px}.evmore summary{cursor:pointer;font:700 17px var(--cond);text-transform:uppercase;letter-spacing:.03em}.evmore .evc{margin-top:10px}
.evpick .kpis b{font-size:34px}
.evtl{display:flex;gap:6px;margin-bottom:8px}.evtl img{width:44px;height:44px}.evpick .lab{display:flex;align-items:center}.evpick .lab .evlx{margin:0 6px 0 0;width:18px;height:18px}
.evpick .kpis small.evch{font:500 12px "DM Mono",ui-monospace,monospace}
.evlv{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:var(--p2);border-radius:16px;padding:8px 12px;font:600 14px Manrope,sans-serif;color:var(--mut)}
.evlv label{display:flex;align-items:center;gap:8px}
.evlv input{width:92px;font:500 20px "DM Mono",ui-monospace,monospace;color:var(--ink);background:transparent;border:0;border-bottom:1px dashed #3a4a63;padding:2px 0;text-align:right}
.evlv input:focus{outline:none;border-bottom-color:var(--blue)}
.evlv b{font:500 16px "DM Mono",ui-monospace,monospace;color:var(--ink)}
.evpick.evok{box-shadow:0 0 0 2px var(--ok,#4ade80)}
.evpick.evok .evlv{background:rgba(74,222,128,.14)}
.evpick.evdead{opacity:.5}
.evs{margin:0;font-size:13px;color:var(--mut)}
.ev .sh2{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin-top:26px}.ev .sh2 h3{font-size:26px}.ev .sh2 span{color:var(--mut);font-size:14px}
.evmore .pk{margin-top:10px}
.evnote{font-size:14px;color:var(--mut);margin:16px 0 0;max-width:78ch}
.evempty{background:var(--p1);border:1px solid var(--line);border-radius:20px;padding:16px;color:var(--mut)}
@media(max-width:600px){.evtm .lg{display:none}.evtm .sc{font-size:30px}.evtm .ab{font-size:15px;padding:1px 6px}.evmid b{font-size:15px}.evmid{font-size:11px}.evboard{padding:8px 10px;gap:6px}.evtm{gap:6px}}
@media(max-width:760px){.bnav a{font-size:11px;letter-spacing:0}}
.evpill{position:fixed;left:50%;transform:translateX(-50%);top:calc(70px + env(safe-area-inset-top,0px));z-index:19;display:flex;align-items:center;gap:8px;background:#0f1f3d;border:1px solid var(--blue);color:#fff;border-radius:999px;padding:6px 14px;font:700 15px var(--cond);text-transform:uppercase;letter-spacing:.04em;text-decoration:none;white-space:nowrap;max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis}
`;
function addCss(){if($('evcss'))return;const s=document.createElement('style');s.id='evcss';s.textContent=css;document.head.appendChild(s)}

const game=(a,h)=>(D?.games||[]).find(g=>g.a===a&&g.ht===h);
const col=t=>(D?.names?.[t]?.[2])||'#2f7bff';
const nick=t=>(D?.names?.[t]?.[1])||t;
const logo=(t,c='lg')=>IMG?.t?.[t]?`<img class="${c}" src="${IMG.t[t]}" alt="${esc(t)}">`:'';
const face=(pid,n,t)=>IMG?.p?.[pid]?`<span class="fc md" style="--tc:${esc(col(t))}"><img src="${IMG.p[pid]}" alt=""></span>`:`<span class="fc md nf" style="--tc:${esc(col(t))}"><b>${esc(String(n||'').replace(/\b(Jr\.|Sr\.|II|III|IV)\b/g,'').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join(''))}</b></span>`;
const pacific=iso=>{try{return new Date(iso).toLocaleString('es-MX',{timeZone:'America/Tijuana',weekday:'short',hour:'numeric',minute:'2-digit'})}catch(e){return ''}};
const clockSecs=c=>{if(!c)return 0;const[m,s]=String(c).split(':').map(Number);return(m||0)*60+(s||0)};

async function getJ(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('ESPN '+r.status);return r.json()}
function sbUrl(){const y=((D?.games||[])[0]?.d||'').slice(0,4);return D?.week?API+`scoreboard?seasontype=2&week=${encodeURIComponent(D.week)}${y?'&dates='+y:''}`:API+'scoreboard'}
async function loadSB(){const d=await getJ(sbUrl());SB=(d.events||[]).map(e=>{const c=e.competitions[0];const h=c.competitors.find(x=>x.homeAway==='home'),a=c.competitors.find(x=>x.homeAway==='away');
 return {id:e.id,date:e.date,a:ab(a.team.abbreviation),h:ab(h.team.abbreviation),sa:+a.score||0,sh:+h.score||0,state:c.status.type.state,detail:c.status.type.shortDetail}}).sort((x,y)=>x.date<y.date?-1:1);return SB}
function pickDefault(){if(!SB||!SB.length)return null;return (SB.find(e=>e.state==='in')||SB.find(e=>e.state==='pre')||SB[SB.length-1]).id}

/* ---------- campo (mismo dibujo que el partido simulado) ---------- */
const fSx=a=>(10+a)*10;
function fBase(A,H){let s='';for(let i=0;i<10;i++)s+=`<rect x="${100+i*100}" y="0" width="100" height="533" fill="${i%2?'#2f7d3a':'#2a7334'}"/>`;
 s+=`<rect x="0" y="0" width="100" height="533" fill="${esc(col(A))}"/><rect x="1100" y="0" width="100" height="533" fill="${esc(col(H))}"/>`;
 s+=`<text x="50" y="266" fill="#fff" font-size="50" font-weight="800" text-anchor="middle" transform="rotate(-90 50 266)" dy="17" font-family="Barlow Condensed,sans-serif">${esc(nick(A).toUpperCase())}</text><text x="1150" y="266" fill="#fff" font-size="50" font-weight="800" text-anchor="middle" transform="rotate(90 1150 266)" dy="17" font-family="Barlow Condensed,sans-serif">${esc(nick(H).toUpperCase())}</text>`;
 for(let y=0;y<=100;y+=5)s+=`<line x1="${fSx(y)}" x2="${fSx(y)}" y1="0" y2="533" stroke="#fff" stroke-opacity="${y%10?.25:.6}" stroke-width="${y===50?4:2}"/>`;
 for(let y=10;y<=90;y+=10){const n=y<=50?y:100-y;s+=`<text x="${fSx(y)}" y="70" fill="#fff" fill-opacity=".7" font-size="40" font-weight="700" text-anchor="middle">${n}</text><text x="${fSx(y)}" y="490" fill="#fff" fill-opacity=".7" font-size="40" font-weight="700" text-anchor="middle">${n}</text>`}
 return s+'<g id="evDyn"></g>'}
// el local ataca hacia la izquierda (zona del visitante), el visitante hacia la derecha
const fAbs=(isHome,yte)=>isHome?yte:100-yte;
function fDraw(st){const Dy=$('evDyn');if(!Dy)return;if(!st){Dy.innerHTML='';return}const c=col(st.tm);let s='';
 const los=fSx(fAbs(st.home,st.yte));s+=`<line x1="${los}" x2="${los}" y1="0" y2="533" stroke="#5aa9ff" stroke-width="5"/>`;
 if(st.dist!=null&&st.dist<st.yte){const fd=fSx(fAbs(st.home,Math.max(st.yte-st.dist,0)));s+=`<line x1="${fd}" x2="${fd}" y1="0" y2="533" stroke="#f2c230" stroke-width="5"/>`}
 if(st.trail&&st.trail.length>1)s+=`<polyline points="${st.trail.map(x=>fSx(x)+',300').join(' ')}" fill="none" stroke="${esc(c)}" stroke-width="10" stroke-linecap="round" opacity=".6"/>`;
 s+=`<g transform="translate(${fSx(st.a)},300)"><circle r="26" fill="${esc(c)}" stroke="#fff" stroke-width="5"/><ellipse rx="13" ry="8" fill="#7a4a24"/><line x1="-6" x2="6" y1="0" y2="0" stroke="#fff" stroke-width="2"/></g>`;Dy.innerHTML=s}
function fMove(st){cancelAnimationFrame(fRaf);if(!st){fCur=null;fDraw(null);return}const to=fAbs(st.home,st.yte),from=fCur??to,t0=performance.now(),ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:900;
 const step=()=>{const k=ms?Math.min(1,(performance.now()-t0)/ms):1;const a=from+(to-from)*(1-(1-k)**3);fDraw({...st,a,trail:st.trail&&st.trail.length?[...st.trail.slice(0,-1),a]:null});if(k<1)fRaf=requestAnimationFrame(step)};fCur=to;step()}

/* ---------- box score ---------- */
function boxStats(box){const out=[];(box?.players||[]).forEach(t=>{const tm=ab(t.team.abbreviation);t.statistics.forEach(c=>{const ks=c.keys||[];(c.athletes||[]).forEach(a=>{const nm=a.athlete.displayName;let o=out.find(x=>x.tm===tm&&x.nm===nm);if(!o){o={tm,nm,k:norm(nm),py:0,pa:0,pc:0,ptd:0,ry:0,ra:0,ryd:0,rec:0,td:0};out.push(o)}
 const v=k=>{const i=ks.indexOf(k);return i<0?0:parseFloat(a.stats[i])||0};
 if(c.name==='passing'){o.py=v('passingYards');o.ptd=v('passingTouchdowns');const ca=String(a.stats[ks.indexOf('completions/passingAttempts')]||'0/0').split('/');o.pc=+ca[0]||0;o.pa=+ca[1]||0}
 if(c.name==='rushing'){o.ra=v('rushingAttempts');o.ry=v('rushingYards');o.td+=v('rushingTouchdowns')}
 if(c.name==='receiving'){o.rec=v('receptions');o.ryd=v('receivingYards');o.td+=v('receivingTouchdowns')}})})});
 out.forEach(o=>o.rr=o.ry+o.ryd);return out}
function statOf(st,p){const k=norm(p.n),last=k.split(' ').slice(-1)[0];return st.find(o=>o.tm===p.t&&o.k===k)||st.find(o=>o.tm===p.t&&o.k.split(' ').slice(-1)[0]===last&&o.k[0]===k[0])||null}

/* ---------- modelo en vivo ---------- */
function prior(g){const sm=D?.sims?.[g?.id];if(sm&&sm.cm!=null&&sm.ct!=null)return {M:sm.cm,T:sm.ct,src:'simulación'};if(g&&g.sp!=null&&g.tot!=null)return {M:g.sp,T:g.tot,src:'línea'};return {M:2,T:44,src:'promedio de liga'}}
function model(pre){const g=pre?{...G,sa:0,sh:0,secs:3600,state:'pre'}:(G||{sa:0,sh:0,secs:3600,state:'pre'});const left=g.state==='post'?0:g.secs,e=Math.max(0,3600-left),f=left/3600,K=1800;
 const pr=prior(g.g),h0=(pr.T+pr.M)/2,a0=(pr.T-pr.M)/2;let rH=(h0/3600*K+g.sh)/(K+e)*left,rA=(a0/3600*K+g.sa)/(K+e)*left;
 if(g.state==='in'&&g.pos&&g.yte!=null&&g.yte>0&&g.yte<100&&!g.lastScore&&left>0){const b=(EP(g.yte)-.85)*Math.min(1,left/60+.3);if(g.pos===g.h)rH+=b;else rA+=b}
 const sq=Math.sqrt(f);return {left,f,e,sq,h:g.sh+rH,a:g.sa+rA,m:g.sh-g.sa+rH-rA,t:g.sh+g.sa+rH+rA,sdM:13.2*sq,sdT:13*sq,sdTeam:9.5*sq,pr}}
// tarjeta con el mismo formato de los picks de la página (caja de apuesta + 3 KPIs) y casilla de momio en vivo
let LO={};try{LO=JSON.parse(localStorage.getItem('ev_momios')||'{}')}catch(e){}
const loKey=id=>(SEL||'')+'|'+id;
const toDec=v=>{v=parseFloat(v);if(!isFinite(v))return null;if(v>=100)return 1+v/100;if(v<=-100)return 1+100/-v;return v>1&&v<100?v:null};
function card(o){const {id,prob,p0,odds,dead}=o;if(!prev[id])prev[id]={};const last=prev[id].last;prev[id].last=prob;const d=last==null?0:prob-last;
 const pide=odds?1/odds:null,lr=LO[loKey(id)],lv=toDec(lr),ev=lv?(prob*lv-1)*100:null,ok=!dead&&ev!=null&&ev>5;
 return `<article class="pick evpick${ok?' evok':''}${dead?' evdead':''}" style="--tc:${esc(o.tc||'#2f7bff')}">
 <div class="bet"><div>${o.pid?`<a class="bf2" href="#jugador-${esc(o.pid)}">${face(o.pid,o.pname,o.pt)}</a><div class="lab">${logo(o.pt,'lg xs evlx')}<a class="pl2" href="#jugador-${esc(o.pid)}">${esc(o.pname)} ›</a></div>`:o.logos?`<div class="bf2 evtl">${o.logos.map(t=>logo(t,'lg')).join('')}</div>`:''}<div class="mkt2">${esc(o.mkt)}</div><div class="sd">${esc(o.side)}</div><div class="ln">${esc(o.line)}</div></div>
 <label class="nv"><span>${esc((o.src||'Novibet').toUpperCase())}</span><b class="nvv">${odds?odds.toFixed(2):'—'}</b><small>momio antes del juego</small></label></div>
 <div class="kpis"><div><small>En vivo</small><b class="${pide!=null&&prob>pide?'hi':''}">${pct(prob)}</b><small class="evch ${d>.004?'evup':d<-.004?'evdn':''}">${Math.abs(d)>.004?(d>0?'▲ ':'▼ ')+Math.round(Math.abs(d)*100)+' pts':'&nbsp;'}</small></div><div><small>Pide</small><b>${pide!=null?pct(pide):'—'}</b></div><div><small>Antes</small><b>${pct(p0??prob)}</b></div></div>
 <div class="evlv"><label>Momio en vivo <input type="text" inputmode="decimal" placeholder="${prob>.02&&prob<.995?(1/prob).toFixed(2):'—'}" data-lo="${esc(id)}" value="${lv?esc(lr):''}"></label><span>${ev!=null?`<b class="${ev>5?'evup':ev<-5?'evdn':''}">VE ${ev>0?'+':''}${Math.round(ev)}%</b>`:`justo <b>${prob<.02?'–':prob>.995?'cobrado':(1/prob).toFixed(2)}</b>`}</span></div>
 <p class="evs">${o.sub}</p></article>`}
function picksHTML(){const P=model(),P0=model(true),g=G?.g,A=G?.a,H=G?.h,post=G?.state==='post';if(!G)return '';
 let out='';
 if(g&&g.sp!=null){const sp=g.sp,tot=g.tot;
  const homeL=sp>0?'−'+fl(sp):'+'+fl(-sp),awayL=sp>0?'+'+fl(sp):'−'+fl(-sp);
  const mg=`Margen proyectado: ${P.m>=0?H:A} por ${Math.abs(P.m).toFixed(1)}`,tt=`Llevan ${G.sa+G.sh} puntos, proyectado ${P.t.toFixed(1)}`;
  const C=(id,mkt,side,line,pr,p0,od,tc,sub)=>({id,mkt,side,line,prob:pr,p0,odds:dec(od),src:g.nv?'Novibet':g.oa||'Consenso',tc,sub,dead:post,logos:side===A?[A]:side===H?[H]:[A,H]});
  const L=[C('spA','Hándicap',A,awayL,1-pOver(P.m,P.sdM,sp),1-pOver(P0.m,P0.sdM,sp),g.so?.[0],col(A),mg),
   C('spH','Hándicap',H,homeL,pOver(P.m,P.sdM,sp),pOver(P0.m,P0.sdM,sp),g.so?.[1],col(H),mg),
   C('mlA','Ganador',A,'Gana',1-pOver(P.m,P.sdM,0),1-pOver(P0.m,P0.sdM,0),g.ml?.[0],col(A),mg),
   C('mlH','Ganador',H,'Gana',pOver(P.m,P.sdM,0),pOver(P0.m,P0.sdM,0),g.ml?.[1],col(H),mg),
   C('ov','Total de puntos','Más de',fl(tot),pOver(P.t,P.sdT,tot),pOver(P0.t,P0.sdT,tot),g.to?.[0],'#2f7bff',tt),
   C('un','Total de puntos','Menos de',fl(tot),1-pOver(P.t,P.sdT,tot),1-pOver(P0.t,P0.sdT,tot),g.to?.[1],'#2f7bff',tt)];
  out+=`<div class="sh2"><h3>Líneas principales</h3><span>Se recalculan con cada jugada</span></div><div class="pk">${L.map(card).join('')}</div>`}
 const pl=(D?.players||[]).filter(p=>(p.t===A||p.t===H)&&D?.nvp?.[p.id]);const st=G.stats||[];const props=[],tds=[];
 pl.forEach(p=>{const nv=D.nvp[p.id],s=statOf(st,p);Object.keys(PK).forEach(k=>{const v=nv[k];if(!v||v[0]==null||!v[1])return;const [lab,sk,isY]=PK[k];const L=v[0],oO=v[1],oU=v[2];
   const pO=oU?(1/oO)/((1/oO)+(1/oU)):.5;const sdF=k==='py'?.3*L:isY?.55*L:Math.sqrt(Math.max(L,1))*1.15;const pre=Math.max(.5,L+iphi(pO)*sdF);
   const cur=s?s[sk]||0:0,KP=5400,fin=cur+(pre/3600*KP+cur)/(KP+P.e)*P.left,sd=sdF*P.sq,pr=cur>L?1:pOver(fin,sd,L);
   const p0=pOver(pre,sdF,L),done=cur>L,ev=(pr*oO-1)*100;
   props.push({pr,done,ev,c:{id:'p'+p.id+k,pid:p.id,pname:p.n,mkt:lab,side:'Más de',line:fl(L),prob:pr,p0,odds:oO,src:v[3],tc:col(p.t),pt:p.t,sub:`${done?'✓ Ya superó la línea · ':''}Lleva <b>${cur}</b>, proyectado ${fin.toFixed(isY?0:1)}`,dead:post||done}})});
  const td=nv.td;if(td&&td[1]){const p0=Math.min(.95,(1/td[1])*.93),sc=s?s.td:0,pr=sc>0?1:1-Math.pow(1-p0,P.f);
   tds.push({pr,c:{id:'t'+p.id,pid:p.id,pname:p.n,mkt:'Touchdown',side:'En cualquier momento',line:'Anota',prob:pr,p0,odds:td[1],src:td[3],tc:col(p.t),pt:p.t,sub:sc>0?`Ya anotó ${sc}`:`Queda ${pct(P.f)} del juego`,dead:post||sc>0}})}});
 tds.sort((x,y)=>y.pr-x.pr);
 const act=props.filter(x=>!x.done&&x.pr>.04&&x.pr<.96).sort((x,y)=>y.pr-x.pr),done=props.filter(x=>x.done),rest=props.filter(x=>!x.done&&!(x.pr>.04&&x.pr<.96));
 const grid=a=>`<div class="pk">${a.map(x=>card(x.c)).join('')}</div>`;
 if(props.length){out+=`<div class="sh2"><h3>Props en juego</h3><span>Las que siguen en duda, de más a menos probable</span></div>`+(act.length?grid(act.slice(0,8)):'<div class="evempty">Ninguna prop sigue en duda.</div>');
  const more=[...act.slice(8),...rest];if(more.length)out+=`<details class="evmore"><summary>Ver ${more.length} props más</summary>${grid(more)}</details>`;
  if(done.length)out+=`<details class="evmore"><summary>Ya cobradas (${done.length})</summary>${grid(done)}</details>`}
 const tA=tds.filter(x=>x.pr<.999),tY=tds.filter(x=>x.pr>=.999);
 if(tds.length){out+=`<div class="sh2"><h3>Anotar touchdown</h3><span>Momio antes del juego</span></div>`+(tA.length?grid(tA.slice(0,6)):'<div class="evempty">No quedan anotadores pendientes.</div>');
  if(tA.length>6)out+=`<details class="evmore"><summary>Ver ${tA.length-6} más</summary>${grid(tA.slice(6))}</details>`;
  if(tY.length)out+=`<details class="evmore"><summary>Ya anotaron (${tY.length})</summary>${grid(tY)}</details>`}
 if(!g)out+=`<p class="evnote">Este partido no está en las líneas de la semana, así que solo se ve el juego.</p>`;
 return out}
function kpisHTML(){if(!G)return '';const P=model();return [['Marcador proyectado',`${G.a} ${P.a.toFixed(1)} · ${G.h} ${P.h.toFixed(1)}`],['Margen proyectado',`${P.m>=0?G.h:G.a} por ${Math.abs(P.m).toFixed(1)}`],['Total proyectado',P.t.toFixed(1)],
 [`${G.h} gana · modelo / ESPN`,`${pct(pOver(P.m,P.sdM,0))} / ${G.wp!=null?pct(G.wp):'–'}`],['Tiempo restante',`${Math.floor(P.left/60)}:${String(Math.round(P.left%60)).padStart(2,'0')}`]].map(([a,b])=>`<div><small>${esc(a)}</small><b>${esc(b)}</b></div>`).join('')}

/* ---------- vista ---------- */
function shell(){APP.innerHTML=`<section class="sec g ev"><div class="wrap">
<div class="evtop"><h2>En vivo</h2><div class="evst"><span class="evdot" id="evDot"></span><span id="evEst">Conectando con ESPN…</span><span id="evNext"></span></div></div>
<div class="evgames" id="evGames"></div>
<div id="evBody"><div class="evempty">Buscando los partidos de la semana…</div></div>
<p class="evnote">Marcador y jugadas: ESPN, con unos segundos de atraso; se actualiza solo cada 15 segundos. La probabilidad suma lo que llevan y lo que falta: parte de la simulación de antes del juego y se ajusta al ritmo real conforme avanza. "Momio justo" es el que haría la apuesta pareja: si la casa paga más en vivo, hay valor. En verde, las que hoy pagan más que el justo con el momio de antes del juego. No toma en cuenta tiempos fuera ni que el que va perdiendo lance más. +18 · Juega con responsabilidad.</p>
</div></section>`}
function gamesHTML(){return (SB||[]).map(e=>{const live=e.state==='in';const t=e.state==='pre'?pacific(e.date):e.detail;
 return `<button type="button" class="evg${e.id===SEL?' on':''}" data-ev="${esc(e.id)}"><b>${esc(e.a)}</b><span>${e.state==='pre'?'':esc(e.sa)}</span><b>${esc(e.h)}</b><span>${e.state==='pre'?'':esc(e.sh)}</span><small class="${live?'live':''}">${live?'<span class="evdot on"></span>':''}${esc(t)}</small></button>`}).join('')}
function bodyShell(A,H){$('evBody').innerHTML=`<div class="evtrk"><div>
<div class="evboard"><div class="evtm">${logo(A)}<span class="ab" style="background:${esc(col(A))}">${esc(A)}</span><span class="sc" id="evSA">0</span><span class="evpos" id="evPA"></span></div>
<div class="evmid"><b id="evQ">Previa</b><span id="evDD"></span></div>
<div class="evtm r"><span class="evpos" id="evPH"></span><span class="sc" id="evSH">0</span><span class="ab" style="background:${esc(col(H))}">${esc(H)}</span>${logo(H)}</div></div>
<div class="evfield"><svg id="evFld" viewBox="0 0 1200 533" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Campo con la posición real del balón">${fBase(A,H)}</svg></div>
<div class="evfl"><span>${esc(nick(A))} atacan hacia la derecha, ${esc(nick(H))} hacia la izquierda</span><span id="evF2"></span></div>
</div><div class="evfeed"><h3>Narración</h3><ol id="evFeed"></ol></div></div>
<div class="evk" id="evK"></div><div id="evPicks"></div>`;fCur=null;prev={}}

async function tick(){
 if(!APP||!document.body.contains(APP)||!location.hash.startsWith('#envivo')){stop();return}
 try{
  if(!SB){try{await loadSB()}catch(e){SB=[]}}
  if(!SEL)SEL=(location.hash.split('-')[1])||pickDefault();
  $('evGames').innerHTML=gamesHTML();
  if(!SEL){$('evBody').innerHTML='<div class="evempty">ESPN no tiene partidos para esta semana todavía.</div>';throw 0}
  const s=await getJ(API+'summary?event='+encodeURIComponent(SEL));fails=0;
  const c=s.header.competitions[0],home=c.competitors.find(x=>x.homeAway==='home'),away=c.competitors.find(x=>x.homeAway==='away');
  const A=ab(away.team.abbreviation),H=ab(home.team.abbreviation),idAb={};c.competitors.forEach(x=>idAb[x.id]=ab(x.team.abbreviation));
  if(lastSel!==SEL){bodyShell(A,H);lastSel=SEL}
  const all=[],addD=d=>(d.plays||[]).forEach(p=>{p._d=d.id;p._ds=d.start?.yardLine!=null&&d.team?.abbreviation?(ab(d.team.abbreviation)===H?100-d.start.yardLine:d.start.yardLine):null;p._dt=d.team?.abbreviation?ab(d.team.abbreviation):null;all.push(p)});
  (s.drives?.previous||[]).forEach(addD);if(s.drives?.current)addD(s.drives.current);
  const seen=new Set(),pl=all.filter(p=>!seen.has(p.id)&&seen.add(p.id)).sort((x,y)=>+x.sequenceNumber-+y.sequenceNumber),last=pl[pl.length-1];
  const stt=c.status.type,state=stt.state,per=c.status.period??last?.period?.number??0,clk=c.status.displayClock??last?.clock?.displayValue;
  const wpa=s.winprobability||[],wl=wpa.length?wpa[wpa.length-1].homeWinPercentage:null;
  G={g:game(A,H),a:A,h:H,sa:+away.score||0,sh:+home.score||0,state,secs:state==='pre'?3600:per<=4?(4-per)*900+clockSecs(clk):0,wp:wl,stats:boxStats(s.boxscore),
   lastScore:!!last?.scoringPlay||/kickoff|extra point|two point/i.test(last?.type?.text||''),pos:last?.end?.team?.id?idAb[last.end.team.id]:null,yte:last?.end?.yardsToEndzone??null,dist:last?.end?.distance,dd:last?.end?.downDistanceText};
  $('evSA').textContent=G.sa;$('evSH').textContent=G.sh;
  $('evQ').textContent=state==='pre'?'Previa':state==='post'?'Final':(per>4?'Tiempo extra':per+'º cuarto')+' · '+(clk||'');
  $('evDD').textContent=state==='in'?(G.dd||stt.shortDetail||''):state==='pre'?pacific(s.header.competitions[0].date||''):'';
  const show=state==='in'&&G.pos&&G.yte!=null&&G.yte>=0&&G.yte<=100;
  $('evPA').style.visibility=show&&G.pos===A?'visible':'hidden';$('evPH').style.visibility=show&&G.pos===H?'visible':'hidden';
  if(show){const isH=G.pos===H;const tr=pl.filter(p=>p._d===last._d&&p.end?.yardsToEndzone!=null&&idAb[p.end?.team?.id]===G.pos).map(p=>fAbs(isH,p.end.yardsToEndzone));if(last._ds!=null&&last._dt===G.pos)tr.unshift(fAbs(isH,last._ds));
   fMove({tm:G.pos,home:isH,yte:G.yte,dist:G.dist,trail:tr});$('evF2').textContent=`${G.pos} a ${G.yte} yardas de anotar`}
  else{fMove(null);$('evF2').textContent=state==='post'?'Juego terminado':''}
  $('evFeed').innerHTML=pl.length?pl.slice(-40).reverse().map(p=>{const t=idAb[p.start?.team?.id]||'';const big=p.scoringPlay||p.isTurnover;return `<li class="${big?'big':''}${p.isTurnover?' to':''}"><i>${esc(p.period?.number)}º ${esc(p.clock?.displayValue)} · ${esc(t)}${p.start?.downDistanceText?' · '+esc(p.start.downDistanceText):''}</i><b>${esc(tipo(p.type?.text))}</b>${p.scoringPlay?` (${esc(A)} ${esc(p.awayScore)}-${esc(p.homeScore)} ${esc(H)})`:''}<br>${esc(p.text)}</li>`}).join(''):'<li><i>Previa</i>Aún no hay jugadas.</li>';
  $('evK').innerHTML=kpisHTML();if(!$('evPicks').contains(document.activeElement))$('evPicks').innerHTML=picksHTML();
  $('evDot').className='evdot'+(state==='in'?' on':'');$('evEst').textContent=(state==='in'?'En vivo':state==='post'?'Final':'Previa')+' · '+new Date().toLocaleTimeString('es-MX',{hour:'numeric',minute:'2-digit',second:'2-digit'});
 }catch(err){fails++;if(err){$('evEst').textContent=G?'Sin respuesta de ESPN, reintentando':'No se pudo conectar con ESPN, reintentando'}}
 schedule(G?.state==='post'?120:G?.state==='pre'?60:(fails>=2?30:15));
}
function schedule(s){clearTimeout(timer);nextAt=Date.now()+s*1000;timer=setTimeout(async()=>{try{await loadSB()}catch(e){}tick()},s*1000)}
function stop(){clearTimeout(timer);timer=null;nextAt=0}
setInterval(()=>{const el=$('evNext');if(el&&nextAt)el.textContent='· próxima en '+Math.max(0,Math.round((nextAt-Date.now())/1000))+' s'},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&timer&&nextAt&&Date.now()>nextAt-3000)tick()});
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.lo)return;const v=t.value.trim().replace(',','.');if(toDec(v))LO[loKey(t.dataset.lo)]=v;else delete LO[loKey(t.dataset.lo)];try{localStorage.setItem('ev_momios',JSON.stringify(LO))}catch(err){}if($('evPicks'))$('evPicks').innerHTML=picksHTML()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-ev]');if(!b)return;SEL=b.dataset.ev;lastSel=null;G=null;history.replaceState(null,'','#envivo-'+SEL);tick()});

/* ---------- pastilla "EN VIVO" en las demás pestañas ---------- */
async function pill(){try{if(!D)return;if(location.hash.startsWith('#envivo')){$('evPill')?.remove();return}await loadSB();const live=SB.filter(e=>e.state==='in');let p=$('evPill');
 if(!live.length){p?.remove();return}if(!p){p=document.createElement('a');p.id='evPill';p.className='evpill';document.body.appendChild(p)}
 p.href='#envivo-'+live[0].id;p.innerHTML='<span class="evdot on"></span>'+esc(live.map(e=>`${e.a} ${e.sa}-${e.sh} ${e.h}`).join(' · '))}catch(e){}}

window.EV={view(app,d,img){addCss();D=d;IMG=img||IMG;APP=app;const want=location.hash.split('-')[1];if(want&&want!==SEL){SEL=want;lastSel=null;G=null}
  $('evPill')?.remove();shell();lastSel=null;tick()},
 init(d,img){addCss();D=d;IMG=img||IMG;clearInterval(pillTimer);pill();pillTimer=setInterval(pill,60000)}};
})();
