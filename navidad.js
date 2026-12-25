/* 4th & Pick · Especial de Navidad (24 y 25 dic 2026). Solo versión pública: build_publico.py lo inyecta si existe navidad.json
   (auto/navidad.py). Vista #navidad + banner arriba de Inicio. Se quita solo cuando pasa "hasta". */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let N=null,IMG={t:{}},timer=0,live={};
const NOM={HOU:'Texans',PHI:'Eagles',GB:'Packers',CHI:'Bears',BUF:'Bills',DEN:'Broncos',LA:'Rams',SEA:'Seahawks'};
const st={get(k,d){try{return JSON.parse(localStorage.getItem('nav26_'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('nav26_'+k,JSON.stringify(v))}catch(e){}}};
const T=j=>new Date(j.kick).getTime();
const cuando=j=>new Date(j.kick).toLocaleString('es-MX',{weekday:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
const corto=j=>new Date(j.kick).toLocaleString('es-MX',{weekday:'short',hour:'numeric',minute:'2-digit'}).replace('.','');
const logo=(t,c)=>IMG.t&&IMG.t[t]?`<img class="${c||'nv-lg'}" src="${IMG.t[t]}" alt="">`:'';
const fin=j=>j.fin||(live[j.gid]&&live[j.gid].fin?live[j.gid].m:null);
const gano=j=>{const f=fin(j);return !f||f[0]===f[1]?null:f[0]>f[1]?j.a:j.h};
const activo=()=>N&&Date.now()<new Date(N.hasta).getTime();
const pct=x=>Math.round(x*100)+'%';
const luces=n=>`<div class="nv-luces" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i style="--c:${['#ff4d5e','#f5b83d','#3ddc84','#5fd4ff'][i%4]};--d:${(i%4)*.35}s"></i>`).join('')}</div>`;
function css(){if(document.getElementById('nv-css'))return;const s=document.createElement('style');s.id='nv-css';s.textContent=`
.xmas .nv-pk{background:var(--p2);border-color:var(--p2)}.xmas .nv-gb a{color:#fff;text-decoration:underline;text-underline-offset:4px}
.xmas{--r:#e5384a;--v:#2fae68;--o:#f5b83d;color:var(--ink)}
.nv-luces{display:flex;justify-content:space-between;height:16px;border-top:2px solid #2b3a50;padding:0 6px;overflow:hidden}
.nv-luces i{width:8px;height:12px;border-radius:3px 3px 6px 6px;background:var(--c);box-shadow:0 0 10px var(--c);animation:nvl 1.4s var(--d) infinite alternate ease-in-out}
@keyframes nvl{from{opacity:1}to{opacity:.35}}
.nv-ban{display:block;text-decoration:none;color:var(--ink);background:linear-gradient(120deg,#5c1220,#1c2b2a 48%,#0f4a31);border:1px solid #ffffff22;border-radius:24px;overflow:hidden;margin-top:16px}
.nv-bi{padding:14px 18px 18px}.nv-bt{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.xmas h1,.xmas h2,.xmas h3{font-family:var(--cond);font-weight:800;letter-spacing:.01em;margin:0;line-height:1;text-wrap:balance}
.nv-bt h2{font-size:34px}.xmas .nv-cta{background:#fff;color:#12202f;text-transform:none;letter-spacing:0;font:800 17px var(--cond);padding:10px 16px;border-radius:999px;white-space:nowrap}
.nv-ban p{margin:6px 0 0;color:#dbe4ef;font-size:15px}
.nv-mini{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:14px}
.nv-mini div{background:#0a0e1580;border-radius:14px;padding:9px 6px;text-align:center;font-size:12.5px;color:#dbe4ef}.nv-mini span{display:flex;justify-content:center;gap:5px;margin-bottom:4px}
.nv-lg{width:26px;height:26px;object-fit:contain}.nv-xl{width:54px;height:54px;object-fit:contain}
.nv-hero{position:relative;overflow:hidden;background:linear-gradient(135deg,#6a1424,#1c2b2a 46%,#0f5236);padding-bottom:26px}
.nv-hero canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.nv-hero .wrap{position:relative}
.nv-hero h1{font-size:clamp(46px,11vw,84px);margin-top:22px}.nv-hero p{font-size:17px;color:#e4ebf4;max-width:56ch;margin:10px 0 0}
.nv-cd{display:flex;gap:8px;align-items:flex-end;margin-top:18px;flex-wrap:wrap}.nv-cd b{font:800 34px var(--cond);background:#0a0e1599;border-radius:14px;padding:8px 12px;min-width:58px;text-align:center;font-variant-numeric:tabular-nums}.nv-cd b small{display:block;font:600 12px Manrope,system-ui,sans-serif;color:#c3cfdd}
.nv-cd span{font-size:15px;color:#e4ebf4;flex-basis:100%}
.nv-sw{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--p1);border:1px solid var(--line);border-radius:999px;padding:5px;margin-top:18px;max-width:520px}
.nv-sw button{border:0;background:none;color:var(--mut);font:800 18px var(--cond);padding:12px 8px;border-radius:999px;cursor:pointer}.nv-sw button.on{background:#fff;color:#12202f}
.xmas button:focus-visible,.xmas a:focus-visible,.xmas summary:focus-visible,.xmas input:focus-visible{outline:3px solid #5fd4ff;outline-offset:2px}
.nv-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:34px 0 4px}.nv-h h2{font-size:32px}.nv-sub{color:var(--mut);margin:4px 0 14px;font-size:15px;max-width:65ch}
.nv-gs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:14px}
.nv-g{background:var(--p1);border:1px solid var(--line);border-radius:24px;overflow:hidden;display:flex;flex-direction:column}
.nv-gt{position:relative;padding:18px;background:linear-gradient(100deg,color-mix(in srgb,var(--a) 62%,#0a0e15) 0 49%,color-mix(in srgb,var(--h) 62%,#0a0e15) 51%)}
.nv-gt h3{font-size:27px;text-align:center;text-shadow:0 1px 6px #0008}.nv-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;margin-top:12px}.nv-vs strong{display:block;font:800 21px var(--cond)}.nv-vs em{font:800 22px var(--cond);font-style:normal}
.nv-tv{text-align:center;margin-top:9px}
.nv-gt time{display:block;text-align:center;margin-top:10px;font-size:14px;font-weight:700}.nv-gt time::first-letter{text-transform:uppercase}
.nv-gb{padding:16px 18px 18px;display:grid;gap:12px;flex:1;align-content:start}.nv-gb p{margin:0;font-size:15.5px;line-height:1.45}.nv-gb p b{display:block;font:800 17px var(--cond);color:var(--o)}
.nv-gb details{background:var(--p2);border-radius:14px;padding:11px 14px;font-size:15px}.nv-gb summary{cursor:pointer;font-weight:700}.nv-gb details p{margin-top:6px}
.nv-pk{display:flex;justify-content:space-between;gap:10px;align-items:center;background:var(--p2);border:1px solid var(--blue);border-radius:16px;padding:12px 14px}.nv-pk b{font:800 20px var(--cond)}.nv-pk small{display:block;color:var(--mut);font-size:13px}.nv-pk .o{font:800 25px var(--cond)}
.nv-gb a{color:var(--cyan);font-weight:700;text-decoration:none;align-self:end;padding:6px 0}
.nv-box{background:var(--p1);border:1px solid var(--line);border-radius:24px;padding:16px}
.nv-q{display:grid;gap:10px}.nv-qr{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center}
.nv-qr button{display:flex;align-items:center;justify-content:center;gap:8px;min-height:54px;background:var(--p2);border:2px solid transparent;border-radius:16px;color:var(--ink);font:800 19px var(--cond);cursor:pointer;min-width:0}
.nv-qr button.on{border-color:var(--v);background:#143726}.nv-qr button.bad{border-color:var(--bad);background:#3a161b}.nv-qr button:disabled{cursor:default}.nv-qr button:disabled:not(.on):not(.bad){opacity:.55}
.nv-qr small{color:var(--mut);font-size:12.5px;text-align:center;min-width:52px}
.nv-qf{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px;font-size:15px}.nv-qf input{width:84px;background:var(--p2);border:1px solid var(--line);color:var(--ink);border-radius:12px;padding:10px;font:700 17px var(--cond);text-align:center}
.nv-bt2{background:var(--r);color:#fff;border:0;border-radius:999px;font:800 18px var(--cond);padding:13px 20px;cursor:pointer}.nv-bt2:disabled{background:var(--p2);color:var(--mut);cursor:default}
.nv-pb{margin-top:14px;padding:13px 15px;border-radius:16px;background:var(--p2);font-size:15px;line-height:1.5}.nv-pb b{color:var(--o)}
.nv-rt{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:14px}
@media(min-width:960px){.nv-rt>.tk:last-child:nth-child(odd){grid-column:1/-1}.nv-rt>.tk:last-child:nth-child(odd) .tk-l{display:grid;grid-template-columns:1fr 1fr;column-gap:36px}.nv-rt>.tk:last-child:nth-child(odd) .tk-r:nth-last-child(2){border-bottom:0}}.nv-rt h3{font-size:27px}.nv-rt .d{color:var(--mut);font-size:15px;margin:6px 0 12px}
.tk{--n:18px;position:relative;background:var(--p1);border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.tk-c{display:flex;height:132px;background:#10231c}
.tk-c>div{position:relative;flex:1;min-width:0;overflow:hidden;background:linear-gradient(180deg,color-mix(in srgb,var(--k) 88%,#fff),color-mix(in srgb,var(--k) 60%,#06110d));clip-path:polygon(var(--i,14px) 0,100% 0,calc(100% - var(--f,14px)) 100%,0 100%);margin-left:-11px}
.tk-c>div:first-child{--i:0px;margin-left:0}.tk-c>div:last-child{--f:0px}
.tk-c .f{position:absolute;bottom:0;left:50%;transform:translateX(-50%);height:118px;width:auto;max-width:none;filter:drop-shadow(0 4px 8px #0007)}
.tk-c .l{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(74px,72%);height:auto;filter:drop-shadow(0 3px 8px #0008)}
.tk-c .b{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:22px;height:22px;object-fit:contain;opacity:.95}
.tk-c .n36{position:absolute;inset:0;display:grid;place-content:center;text-align:center;color:#fff;font:800 38px/.9 var(--cond);text-shadow:0 2px 8px #0008}.tk-c .n36 small{display:block;font:800 14px var(--cond);margin-bottom:3px}
.tk-h{padding:16px 18px 14px}.tk-h .d{color:var(--mut);font-size:15px;line-height:1.45;margin:7px 0 0}
.tk-m{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;margin-top:14px}
.tk-m .p b{display:block;font:800 46px/.9 var(--cond);color:var(--o)}.tk-m small{color:var(--mut);font-size:13.5px}
.tk-m .q{text-align:right;font:800 22px/1.1 var(--cond)}.tk-m .q small{display:block;font:500 13.5px Manrope,system-ui,sans-serif}
.tk-cut{position:relative;height:0;border-top:2px dashed #ffffff3a;margin:0 16px;border-radius:0!important}.tk-cut::before,.tk-cut::after{content:"";position:absolute;top:calc(var(--n)/-2 - 1px);width:var(--n);height:var(--n);border-radius:50%!important;background:var(--bg)}.tk-cut::before{left:calc(-16px - var(--n)/2)}.tk-cut::after{right:calc(-16px - var(--n)/2)}
.tk-l{padding:4px 18px 10px;flex:1}
.tk-r{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line)}.tk-r:last-child{border-bottom:0}
.tk-i{position:relative;width:58px;height:58px;border-radius:10px;overflow:hidden;background:linear-gradient(160deg,color-mix(in srgb,var(--k) 90%,#fff),color-mix(in srgb,var(--k) 62%,#06110d))}
.tk-i .f{position:absolute;bottom:0;left:50%;transform:translateX(-50%);height:54px;width:auto;max-width:none}.tk-i .l{position:absolute;inset:9px;width:40px;height:40px;object-fit:contain}
.tk-i .l.a{inset:5px auto auto 5px;width:27px;height:27px}.tk-i .l.h{inset:auto 5px 5px auto;width:27px;height:27px}
.tk-r b{display:block;font:800 20px/1.1 var(--cond)}.tk-r .s{display:block;font-size:14.5px;line-height:1.35;margin-top:2px}.tk-r .w{display:block;color:var(--mut);font-size:13px;margin-top:2px}
.tk-r .o{text-align:right;font:800 23px/1 var(--cond)}.tk-r .o small{display:block;margin-top:4px;font:600 12.5px Manrope,system-ui,sans-serif;color:var(--mut)}
.tk-ps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,205px),1fr));gap:12px}
a.tk{text-decoration:none;color:inherit}a.tk .tk-c{height:96px}a.tk .tk-c .f{height:86px}a.tk .tk-c .n36{font-size:27px}a.tk .tk-c .n36 small{font-size:12px}a.tk .tk-c .l{width:min(52px,72%)}a.tk .tk-c .b{width:18px;height:18px;top:6px}
a.tk .tk-h{padding:12px 14px 14px}a.tk h3{font-size:23px}a.tk .tk-m{margin-top:8px}a.tk .tk-m .p b{font-size:32px}a.tk .tk-m .q{font-size:18px}a.tk .tk-m{gap:8px}a.tk .tk-m small{font-size:12px;white-space:nowrap}
.nv-tg{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:800;color:#0a0e15;margin-top:3px}
.nv-fin{color:var(--mut);font-size:13.5px;margin:22px 0 0;max-width:70ch}
.nv-gb a.full{grid-column:1/-1}
@media(max-width:480px){.tk-c{height:112px}.tk-c .f{height:99px}.tk-c .n36{font-size:29px}.tk-c .n36 small{font-size:12px}.tk-h,.tk-l{padding-left:14px;padding-right:14px}.nv-bt h2{font-size:30px}.nv-mini{gap:6px}.nv-mini div{font-size:11.5px;padding:8px 2px}.nv-lg{width:22px;height:22px}}
@media(prefers-reduced-motion:reduce){.nv-luces i{animation:none}}`;document.head.appendChild(s)}
const prox=()=>N.juegos.find(j=>!fin(j)&&Date.now()<T(j)+4*36e5);
function home(img){IMG=img||IMG;setTimeout(fillHome,0);return '<section class="g xmas" id="s-nav"><div class="wrap" id="nv-home"></div></section>'}
function fillHome(){const el=document.getElementById('nv-home');if(!el)return;if(!activo()){el.innerHTML='';return}css();
 el.innerHTML=`<a class="nv-ban" href="#navidad">${luces(18)}<div class="nv-bi"><div class="nv-bt"><h2>Navidad en 4 partidos</h2><span class="nv-cta">Abrir el especial</span></div>
 <p>Haz tu quiniela, reta a PICKBOT y conoce el reto navideño.</p><div class="nv-mini">${N.juegos.map(j=>{const f=fin(j);return `<div><span>${logo(j.a)}${logo(j.h)}</span>${f?`${f[0]}-${f[1]}`:esc(corto(j))}</div>`}).join('')}</div></div></a>`}
const Q=()=>st.get('q',{});
function quiniela(){const q=Q(),tot=st.get('tot','');let mia=0,bot=0,jug=0;const pb=Object.fromEntries(N.juegos.map(j=>[j.gid,j.gana]));
 const filas=N.juegos.map(j=>{const cerrado=Date.now()>=T(j),w=gano(j),f=fin(j);if(f){jug++;if(w&&q[j.gid]===w)mia++;if(w&&pb[j.gid]===w)bot++}
  const b=t=>{const on=q[j.gid]===t;return `<button type="button" data-g="${esc(j.gid)}" data-t="${t}" aria-pressed="${on}" class="${on?(f&&w&&w!==t?'bad':'on'):''}" ${cerrado?'disabled':''}>${logo(t)}${NOM[t]}</button>`};
  return `<div class="nv-qr">${b(j.a)}<small>${f?`${f[0]}-${f[1]}`:cerrado?'En juego':esc(corto(j))}</small>${b(j.h)}</div>`}).join('');
 const n=N.juegos.filter(j=>q[j.gid]).length,ult=N.juegos[3];
 const res=jug?`Van ${jug} de 4 partidos: tú llevas <b>${mia}</b> y PICKBOT <b>${bot}</b>.`:n===4?`PICKBOT va con ${N.juegos.map(j=>`<b>${NOM[j.gana]}</b>`).join(', ')}. ${(()=>{const d=N.juegos.filter(j=>q[j.gid]!==pb[j.gid]).length;return d?`No están de acuerdo en ${d}.`:'Piensan igual: se define con el desempate.'})()}`:'Elige los 4 ganadores y te enseñamos los de PICKBOT.';
 return `<div class="nv-q">${filas}</div><div class="nv-qf"><label for="nv-tot">Desempate: puntos en total de ${NOM[ult.a]} contra ${NOM[ult.h]}</label><input id="nv-tot" type="number" inputmode="numeric" min="0" max="120" value="${esc(tot)}" ${Date.now()>=T(ult)?'disabled':''}></div>
 <div class="nv-pb" aria-live="polite">${res}</div><div class="nv-qf"><button type="button" class="nv-bt2" id="nv-sh" ${n<4?'disabled':''}>${n<4?`Te faltan ${4-n}`:'Copiar mi quiniela'}</button><span id="nv-ok" role="status"></span></div>`}
function regalo(j){const ap=st.get('modo','ver')==='apostar',f=fin(j),l=live[j.gid];
 return `<article class="nv-g" style="--a:${esc(j.color[0])};--h:${esc(j.color[1])}"><div class="nv-gt"><h3>${esc(j.apodo)}</h3><div class="nv-vs"><div>${logo(j.a,'nv-xl')}<strong>${NOM[j.a]}</strong></div><em>${f?`${f[0]} - ${f[1]}`:l&&l.on?`${l.m[0]} - ${l.m[1]}`:'en'}</em><div>${logo(j.h,'nv-xl')}<strong>${NOM[j.h]}</strong></div></div><time datetime="${esc(j.kick)}">${f?'Final':l&&l.on?'En juego':esc(cuando(j))}</time>${!f&&window.TVMX&&TVMX(j.gid)?`<div class="nv-tv">${TVMX(j.gid)}</div>`:''}</div>
 <div class="nv-gb"><p><b>Qué está en juego</b>${esc(j.queda)}</p>${ap?(j.mejor?`<div class="nv-pk"><div><small>Mejor pick · confianza ${esc(j.mejor.conf)}</small><b>${esc(j.mejor.pick)}</b></div><span class="o">${(+j.mejor.momio).toFixed(2)}</span></div>`:'')
  :`<p><b>El duelo que lo decide</b>${esc(j.duelo)}</p><p><b>El dato</b>${esc(j.dato)}</p>`}
  <a href="#partido-${esc(j.gid)}">${ap?'Leer el análisis completo':'Ver más del partido'} →</a></div></article>`}
const EST={vivo:['Vivo','#efbf4f'],completo:['¡Completado!','#3ddc84'],caido:['Se cayó','#ff5a6a']},RES={G:['Ganado','#3ddc84'],P:['Perdido','#ff5a6a'],E:['Empate','#f5b83d']};
/* BOLETO con fotos (23 dic, Diego: "que se vea bonito, ponle las imágenes de los jugadores o mínimo del equipo"): franja con cada selección,
   ganancia grande, corte de boleto y una fila por pick. Jugador = foto; ganador = escudo; total = los dos escudos. */
const juego=p=>N.juegos.find(y=>y.gid===p.gid),col=(p,j)=>j.color[p.t===j.a?0:1];
const fondo=(p,j)=>p.t?`--k:${esc(col(p,j))}`:`background:linear-gradient(112deg,${esc(j.color[0])} 49.5%,${esc(j.color[1])} 50.5%)`;
const foto=p=>`<img class="f" src="hd/${esc(p.foto)}.webp" alt="" loading="lazy" onerror="this.remove()">`;
const texto=p=>p.jugador?[p.jugador,p.mercado==='td'?'Anota touchdown':p.pick.replace(/^[^:]+: /,'')]:p.mercado==='ml'?[p.pick,'Ganador del partido']:[p.pick,'Entre los dos equipos'];
function franja(x,n){const v=[...x.pasos].sort((a,b)=>!!b.foto-!!a.foto).slice(0,n||5);const o=x.pasos.filter(p=>v.includes(p));
 return `<div class="tk-c" aria-hidden="true">${o.map(p=>{const j=juego(p);return `<div style="${fondo(p,j)}">${p.foto?logo(p.t,'b')+foto(p):p.t?logo(p.t,'l'):`<span class="n36"><small>${esc(p.lado)} de</small>${esc(p.linea)}</span>`}</div>`}).join('')}</div>`}
const paga=x=>`<div class="tk-m"><div class="p"><small>Con $100 cobras</small><b>$${Math.round(100*x.cuota).toLocaleString('es-MX')}</b></div><div class="q">${x.prob==null?'':`${pct(x.prob)}<small>de que salga</small>`}</div></div>`;
function boleto(x,tit,desc,rodar){const e=EST[x.estado];let c=1;return `<article class="tk">${franja(x)}<div class="tk-h"><div class="nv-bt"><h3>${tit}</h3>${x.estado==='vivo'?'':`<span class="nv-tg" style="background:${e[1]}">${e[0]}</span>`}</div><p class="d">${desc}</p>${paga(x)}</div><div class="tk-cut"></div>
 <div class="tk-l">${x.pasos.map(p=>{const j=juego(p);if(p.res!=='E')c*=p.momio;const r=RES[p.res],cor=Date.now()>=T(j),[a,b]=texto(p);
  const est=r||(cor?['En juego','#5fd4ff']:p.fijo?['Final','#3ddc84']:null);
  return `<div class="tk-r"><div class="tk-i" style="${fondo(p,j)}">${p.foto?foto(p):p.t?logo(p.t,'l'):logo(j.a,'l a')+logo(j.h,'l h')}</div><div><b>${esc(a)}</b><span class="s">${esc(b)}</span><span class="w">${NOM[j.a]} en ${NOM[j.h]}, ${esc(corto(j))}</span>${est?`<span class="nv-tg" style="background:${est[1]}">${est[0]}</span>`:''}</div><div class="o">${(+p.momio).toFixed(2)}<small>${rodar?`llevas $${Math.round(100*c).toLocaleString('es-MX')}`:pct(p.p)}</small></div></div>`}).join('')}</div></article>`}
const mini=()=>`<div class="tk-ps">${BOL.filter(b=>N[b[0]]).map(b=>{const x=N[b[0]],e=EST[x.estado];return `<a class="tk" href="#retos">${franja(x,4)}<div class="tk-h"><div class="nv-bt"><h3>${b[1]}</h3>${x.estado==='vivo'?'':`<span class="nv-tg" style="background:${e[1]}">${e[0]}</span>`}</div>${paga(x)}</div></a>`}).join('')}</div>`;
const BOL=[['escalera','Escalera navideña','Derecha tras derecha: lo que cobras en una lo metes completo a la siguiente. Si una falla, se cae.',1],
 ['trineo','El trineo','Uno por partido: una prop, un ganador, un anotador y otra prop.',0],
 ['td','TD navideño','Tres anotadores. En Houston contra Philadelphia no metimos a nadie: ninguno pasa de 36%.',0],
 ['props','Props navideñas','Una prop por partido, revisadas el jueves con los inactivos de Houston contra Philadelphia. En Chicago el viento no nos dejó ninguna.',0],
 ['sonador','Soñador navideño','Ocho picks desde 1.50 que cuentan la misma historia. Lleva varios del mismo partido, así que Novibet puede pagar distinto.',0]];
function boletos(){return `<div class="nv-rt">${BOL.filter(b=>N[b[0]]).map(b=>boleto(N[b[0]],b[1],b[2],b[3])).join('')}</div>
 <p class="nv-fin">Momios de Novibet${N.nvAt?` leídos el ${esc(N.nvAt.slice(8,10)+"/"+N.nvAt.slice(5,7)+" a las "+N.nvAt.slice(11))} (hora de Tijuana)`:''}; pueden cambiar. En los parlays, cuando una selección queda en Final se cierra todo el boleto: ya no cambian selecciones, líneas ni momios, aunque el análisis cambie después. En la escalera cada paso se confirma el día de su partido. La probabilidad supone que un resultado no afecta a otro. Lo más probable es que ninguno se complete: juega solo lo que gastarías en la cena. +18.</p>`}
function retos(){return `<div class="nv-h"><h2>Retos navideños</h2></div><p class="nv-sub">Cinco boletos, solo con picks que salen del análisis de cada partido.</p>${boletos()}`}
/* Sección Retos (23 dic, Diego: "quita este por ahora y pon los de navidad"): hasta retos_hasta, #retos e Inicio muestran estos; luego vuelven los de la semana */
const conRetos=()=>N&&N.retos_hasta&&Date.now()<new Date(N.retos_hasta).getTime();
function enRetos(img){IMG=img||IMG;css();return `<div class="xmas"><p class="nv-sub">Cinco boletos con los partidos del 24 y 25, solo con picks que salen del análisis. Los retos de la semana vuelven el sábado 26.</p>${boletos()}</div>`}
const tarjetas=img=>{if(img&&img.t&&Object.keys(img.t).length)IMG=img;css();return `<div class="xmas">${mini()}</div>`};
function pinta(){const m=document.getElementById('nv-main');if(!m)return;const ap=st.get('modo','ver')==='apostar';
 const qn=`<div class="nv-h"><h2>Tu quiniela contra PICKBOT</h2></div><p class="nv-sub">Sin dinero y sin saber de fútbol americano. Cada partido se cierra cuando arranca y tus respuestas se guardan en este teléfono.</p><div class="nv-box" id="nv-q">${quiniela()}</div>`;
 const js=`<div class="nv-h"><h2>Los cuatro regalos</h2></div><p class="nv-sub">${ap?'Un pick por partido, con el análisis completo a un toque.':'Qué se juega cada equipo y el duelo que decide el partido.'}</p><div class="nv-gs">${N.juegos.map(regalo).join('')}</div>`;
 m.innerHTML=`<div class="nv-sw" role="group" aria-label="Cómo lo quieres ver"><button type="button" data-m="ver" aria-pressed="${!ap}" class="${ap?'':'on'}">Solo quiero verlos</button><button type="button" data-m="apostar" aria-pressed="${ap}" class="${ap?'on':''}">También apuesto</button></div>${ap?retos()+js+qn:js+qn}`}
function reloj(){const el=document.getElementById('nv-cd');if(!el){clearInterval(timer);timer=0;return}const j=prox();if(!j){el.innerHTML='<span>Se acabaron los partidos de Navidad. ¡Felices fiestas!</span>';return}
 let s=Math.floor((T(j)-Date.now())/1000);if(s<=0){el.innerHTML=`<span>En juego: ${NOM[j.a]} en casa de ${NOM[j.h]}</span>`;return}
 const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);s%=60;const c=(v,t)=>`<b>${String(v).padStart(2,'0')}<small>${t}</small></b>`;
 el.innerHTML=`<span>Faltan para ${NOM[j.a]} en casa de ${NOM[j.h]}</span>${d?c(d,d===1?'día':'días'):''}${c(h,'horas')}${c(m,'min')}${d?'':c(s,'seg')}`}
function nieve(){const c=document.getElementById('nv-sn');if(!c||matchMedia('(prefers-reduced-motion:reduce)').matches)return;const x=c.getContext('2d'),w=c.width=c.clientWidth,h=c.height=c.clientHeight;
 const P=Array.from({length:Math.min(70,w/9|0)},()=>[Math.random()*w,Math.random()*h,1+Math.random()*2.2,.25+Math.random()*.6]);
 (function f(){if(!c.isConnected)return;x.clearRect(0,0,w,h);x.fillStyle='#ffffff66';for(const p of P){p[1]+=p[3];p[0]+=Math.sin(p[1]/38)*.3;if(p[1]>h){p[1]=-4;p[0]=Math.random()*w}x.beginPath();x.arc(p[0],p[1],p[2],0,7);x.fill()}requestAnimationFrame(f)})()}
function clic(e){const m=e.target.closest('[data-m]');if(m){st.set('modo',m.dataset.m);pinta();const b=document.querySelector(`.nv-sw [data-m="${m.dataset.m}"]`);if(b)b.focus({preventScroll:true});return}
 const b=e.target.closest('#nv-q [data-t]');if(b&&!b.disabled){const j=N.juegos.find(y=>y.gid===b.dataset.g);if(Date.now()<T(j)){const q=Q();q[b.dataset.g]=b.dataset.t;st.set('q',q)}document.getElementById('nv-q').innerHTML=quiniela();const nb=document.querySelector(`#nv-q [data-g="${b.dataset.g}"][data-t="${b.dataset.t}"]`);if(nb)nb.focus({preventScroll:true});return}
 if(e.target.closest('#nv-sh')){const q=Q(),t=st.get('tot','');const tx='Mi quiniela de Navidad de la NFL:\n'+N.juegos.map(j=>`${NOM[j.a]} en ${NOM[j.h]}: ${NOM[q[j.gid]]}`).join('\n')+(t?`\nDesempate: ${t} puntos`:'')+'\n¿Cuál es la tuya?';
  const ok=s=>{const o=document.getElementById('nv-ok');if(o)o.textContent=s};navigator.clipboard?navigator.clipboard.writeText(tx).then(()=>ok('Copiada. Pégala en tu grupo.'),()=>ok('No se pudo copiar.')):ok('Tu navegador no deja copiar.')}}
let arg=null;
function view(app,D,img){css();IMG=img||IMG;arg=[app,D,img];if(!N){app.innerHTML='<section class="sec g"><div class="wrap"><p>Cargando el especial de Navidad…</p></div></section>';return}
 if(!activo()){location.hash='inicio';return}
 app.innerHTML=`<div class="xmas"><section class="nv-hero g">${luces(24)}<canvas id="nv-sn" aria-hidden="true"></canvas><div class="wrap"><h1>Navidad en 4 partidos</h1><p>Uno en Nochebuena y tres el 25, casi uno tras otro. Aquí está lo que necesitas, apuestes o no.</p><div class="nv-cd" id="nv-cd"></div></div></section><section class="g"><div class="wrap" id="nv-main" style="padding-bottom:40px"></div></section></div>`;
 pinta();reloj();nieve();clearInterval(timer);timer=setInterval(reloj,1000);const m=document.getElementById('nv-main');m.addEventListener('click',clic);m.addEventListener('input',e=>{if(e.target.id==='nv-tot')st.set('tot',e.target.value.replace(/\D/g,'').slice(0,3))})}
// marcador en vivo (ESPN, igual que la pestaña En vivo); si no responde, la página sigue con lo publicado
function vivo(){if(!activo()||!N.juegos.some(j=>Date.now()>T(j)&&!j.fin))return;const ab=t=>t==='LAR'?'LA':t;
 Promise.all(['20261224','20261225'].map(d=>fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates='+d).then(r=>r.json()).catch(()=>({})))).then(L=>{let ch=0;for(const o of L)for(const e of o.events||[]){const c=e.competitions[0].competitors,h=c.find(x=>x.homeAway==='home'),a=c.find(x=>x.homeAway==='away'),j=N.juegos.find(y=>y.a===ab(a.team.abbreviation)&&y.h===ab(h.team.abbreviation)),s=e.status.type;
  if(!j||s.state==='pre')continue;const v={m:[+a.score,+h.score],on:s.state==='in',fin:!!s.completed};if(JSON.stringify(v)!==JSON.stringify(live[j.gid])){live[j.gid]=v;ch=1}}
  if(ch){fillHome();if(document.activeElement?.id!=='nv-tot')pinta()}}).catch(()=>{})}
let listo=false;const aviso=()=>{listo=true;if(window.RT&&RT.re)RT.re()};
fetch('navidad.json?t='+Date.now()).then(r=>r.ok?r.json():null).then(d=>{N=d;aviso();if(!N)return;fillHome();if(location.hash==='#navidad'&&arg)view(...arg);vivo();setInterval(vivo,60000)}).catch(aviso);
window.NAV={view,home,conRetos,enRetos,tarjetas,listo:()=>listo};
})();
