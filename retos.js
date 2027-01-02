/* 4th & Pick · Retos (Reto escalera y Soñador). Solo versión pública; build_publico.py copia este archivo y retos.json
   (lo genera auto/retos.py) y agrega la vista #retos y la tarjeta de Inicio. Los picks los elige la página sola. */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=x=>x==null?'—':x>=.1?Math.round(x*100)+'%':x>=.001?(x*100).toFixed(1)+'%':'1 en '+Math.round(1/x).toLocaleString('es-MX');
const hora=iso=>{try{return new Date(iso).toLocaleString('es-MX',{timeZone:'America/Tijuana',weekday:'short',hour:'numeric',minute:'2-digit'})}catch(e){return ''}};
let R=null,IMG={t:{}},DD=null;
// foto del jugador o escudo del equipo en cada fila (23 dic, "ponle las imágenes de los jugadores o mínimo del equipo")
const cara=p=>{const x=p.jug&&DD&&DD.players.find(y=>y.n===p.jug),t=x?x.t:p.mercado==='ml'||p.mercado==='sp'?p.lado:null,l=(k,c)=>IMG.t&&IMG.t[k]?`<img class="${c}" src="${IMG.t[k]}" alt="">`:'';return x?`<img class="f" src="hd/${esc(x.id)}.webp" alt="" loading="lazy" onerror="this.remove()">`:t?l(t,'l'):l(p.a,'l a')+l(p.h,'l h')};
const logo=t=>IMG.t&&IMG.t[t]?`<img class="rt-lg" src="${IMG.t[t]}" alt="${esc(t)}">`:'';
const MK={ml:'Ganador',sp:'Hándicap',tot:'Total',prop:'Prop de jugador',td:'Anotador de TD'};
const EST={vivo:['En juego','var(--fd)'],completo:['¡Completado!','#3ddc84'],caido:['Se cayó','#ff5a6a'],incompleto:['Incompleto','var(--mut)']};
const COL={verde:['Fuerte','#3ddc84'],amarillo:['Intermedio','#f5b83d']};
const RES={G:['Ganado','#3ddc84'],P:['Perdido','#ff5a6a'],E:['Empate','#f5b83d']};
function css(){if(document.getElementById('rt-css'))return;const s=document.createElement('style');s.id='rt-css';s.textContent=`.rt-i{position:relative;width:54px;height:54px;border-radius:10px;overflow:hidden;background:linear-gradient(160deg,#2f6b4f,#12291f)}.rt-i .f{position:absolute;bottom:0;left:50%;transform:translateX(-50%);height:50px;width:auto;max-width:none}.rt-i .l{position:absolute;inset:8px;width:38px;height:38px;object-fit:contain}.rt-i .l.a{inset:4px auto auto 4px;width:25px;height:25px}.rt-i .l.h{inset:auto 4px 4px auto;width:25px;height:25px}
.rt-box{background:var(--p1);border:1px solid var(--line);border-radius:24px;padding:16px;margin-top:14px}
.rt-top{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.rt-top h3{margin:0;font:700 24px 'Barlow Condensed',system-ui,sans-serif;letter-spacing:.3px}
.rt-st{padding:4px 12px;border-radius:999px;font-weight:800;font-size:13px;color:#0c1613}
.rt-sum{display:flex;gap:18px;flex-wrap:wrap;margin:10px 0 4px;color:var(--mut);font-size:14px}.rt-sum b{color:var(--ink,#eef2f8);font-size:18px}
.rt-steps{display:grid;gap:10px;margin-top:12px}
.rt-step{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;background:var(--box);border:1px solid var(--line);border-radius:18px;padding:12px}
.rt-n{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--pill);color:var(--fd)}
.rt-step .rt-t{font-size:12px;color:var(--mut);text-transform:uppercase;letter-spacing:.6px}
.rt-step .rt-p{font:700 20px 'Barlow Condensed',system-ui,sans-serif}
.rt-step .rt-g{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--mut);flex-wrap:wrap}
.rt-lg{width:20px;height:20px;object-fit:contain}
.rt-r{text-align:right}.rt-r .rt-o{font:800 22px 'Barlow Condensed',system-ui,sans-serif}.rt-r small{display:block;color:var(--mut)}
.rt-tag{display:inline-block;margin-top:4px;padding:2px 9px;border-radius:999px;font-size:12px;font-weight:800;color:#0c1613}
.rt-prov{background:var(--pill);color:var(--mut)!important}
.rt-nota{color:var(--mut);font-size:13px;margin-top:10px}
.rt-home{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.rt-hc{display:block;text-decoration:none;color:inherit;background:var(--box);border:1px solid var(--line);border-radius:20px;padding:14px}
.rt-hc b{font:700 22px 'Barlow Condensed',system-ui,sans-serif}.rt-hc p{margin:6px 0 0;color:var(--mut);font-size:14px}`;document.head.appendChild(s)}
function paso(p,i,rodar){const r=p.res&&RES[p.res];const tag=r?`<span class="rt-tag" style="background:${r[1]}">${r[0]}</span>`:p.congelado?`<span class="rt-tag" style="background:var(--fd)">En juego</span>`:p.fijo?`<span class="rt-tag" style="background:#3ddc84">Final</span>`:`<span class="rt-tag rt-prov">Provisional</span>`;
 const cl=p.inclina?['Inclinación','#9fb3a8']:p.color&&COL[p.color];
 return `<div class="rt-step"${cl?` style="border-left:6px solid ${cl[1]}"`:''}><div class="rt-i">${cara(p)}</div><div><div class="rt-t">${esc(p.titulo||MK[p.mercado]||'')}${p.titulo?' · '+esc(MK[p.mercado]||''):''}</div><div class="rt-p">${esc(p.pick)}</div>
 <div class="rt-g">${logo(p.a)}${esc(p.a)} @ ${logo(p.h)}${esc(p.h)} · ${esc(hora(p.kickoff))}</div>${tag}${cl?` <span class="rt-tag" style="background:${cl[1]}">${cl[0]}</span>`:''}</div>
 <div class="rt-r"><div class="rt-o">${(+p.momio).toFixed(2)}</div>${p.p!=null?`<small>${pct(p.p)} prob.</small>`:''}${p.fuente&&(p.fuente!=='Novibet'||p.p==null)?`<small>${esc(p.fuente)}</small>`:''}${p.ref?`<small>${esc(p.ref)}</small>`:''}${rodar?`<small>$100 → $${Math.round(100*rodar)}</small>`:''}</div></div>`}
function hueco(p,i,txt){return `<div class="rt-step" style="opacity:.55"><div class="rt-n">${i+1}</div><div><div class="rt-t">${esc(p.titulo)}</div><div class="rt-p">${txt}</div></div><div></div></div>`}
function verdes(x){if(x.pasos.some(p=>p.inclina))return '';const v=x.pasos.filter(p=>p.color==='verde'&&p.res!=='P');if(!v.length)return '<p class="rt-nota">Hoy no hay selecciones en verde.</p>';
 let c=1,pr=1;v.forEach(p=>{if(p.res!=='E')c*=p.momio;if(!p.res&&p.p!=null)pr*=p.p});
 return `<div class="rt-sum" style="background:rgba(61,220,132,.10);border:1px solid #3ddc84;border-radius:14px;padding:8px 12px;margin:10px 0 4px"><span>🟢 Parlay corto, solo verdes (${v.length})</span><span>Cuota <b>${c.toFixed(2)}</b></span><span>Probabilidad <b>${pct(pr)}</b></span><span>$100 → <b>$${Math.round(100*c).toLocaleString('es-MX')}</b></span></div>`}
function bloque(x,tit,desc,escalera){if(!x)return '';if(x.prox)return `<div class="rt-box" style="opacity:.7"><div class="rt-top"><h3>${tit}</h3><span class="rt-st" style="background:var(--mut)">Próximamente</span></div><p class="rt-nota">Boleto de cuota muy alta con los partidos de domingo a lunes. Muy pronto.</p></div>`;if(!escalera&&!x.pasos.some(p=>p.pick))return `<div class="rt-box" style="opacity:.7"><div class="rt-top"><h3>${tit}</h3><span class="rt-st" style="background:var(--mut)">Próximamente</span></div><p class="rt-nota">Sale cuando estén los análisis de los partidos.</p></div>`;const e=EST[x.estado]||EST.vivo;let c=1;
 const pasos=x.pasos.map((p,i)=>{if(p.prox)return hueco(p,i,x.estado==='caido'?'—':'Próximamente');if(p.sin)return hueco(p,i,'Ya pasó (el reto arrancó tarde)');if(p.res!=='E')c*=p.momio;return paso(p,i,escalera?c:0)}).join('');
 return `<div class="rt-box"><div class="rt-top"><h3>${tit}</h3><span class="rt-st" style="background:${e[1]}">${e[0]}</span></div>
 <div class="rt-sum"><span>Cuota total <b>${x.cuota.toFixed(2)}</b></span>${x.prob!=null?`<span>Probabilidad de completarlo <b>${pct(x.prob)}</b></span>`:''}<span>$100 → <b>$${Math.round(100*x.cuota)}</b></span></div>
 ${escalera?`<p class="rt-nota">${desc}</p>`:verdes(x)}${x.pasos.some(p=>p.inclina)?'<p class="rt-nota">Es el lado que preferimos en cada partido. Solos no los recomendamos: pagan un poco menos de lo que deberían.</p>':''}<div class="rt-steps">${pasos||'<p class="rt-nota">Todavía no hay partidos con momio para este reto.</p>'}</div></div>`}
const x_n=x=>['','Un','Dos','Tres','Cuatro','Cinco','Seis'][x.pasos.length]||x.pasos.length;
const nav=()=>window.NAV&&NAV.conRetos&&NAV.conRetos(),espera=()=>window.NAV&&NAV.listo&&!NAV.listo();
function contenido(){if(nav())return NAV.enRetos(IMG);if(!R||espera())return '<p class="rt-nota">Cargando retos…</p>';
 return bloque(R.escalera,'Reto escalera'+(R.escalera.reto?' · Semana '+R.escalera.reto:''),`${x_n(R.escalera)} escalones con la ganancia rodando: domingo temprano, domingo mediodía, prime time (SNF) y cierra el lunes (MNF). Va por pasos: solo se revela el escalón actual y el siguiente sale cuando se gana el anterior. La página elige sola el pick del análisis con más probabilidad: una línea, una prop o el mismo pick con un hándicap o total alternativo (1.50 o más). Si un escalón falla, se cae.`,true)+
  (R.sonador?bloque(R.sonador,'Soñador',`Boleto de cuota muy alta: una selección en cada partido de domingo a lunes, momio entre ${R.son_rango[0].toFixed(2)} y ${R.son_rango[1].toFixed(2)}: solo el pick del análisis de cada partido. Los que aún no tienen análisis salen como Próximamente.<br>🟢 Verde = más probable (55% o más) · 🟡 Amarillo = intermedio (52-55%). Los picks débiles (rojo, menos de 52%) se quitan.`,false):'')+
  (R.sonador_dom&&R.sonador_dom.pasos.length?bloque(R.sonador_dom,'Soñador del domingo','',false):'')+
  (R.sonador_props?bloque(R.sonador_props,'Soñador de props',`Una prop de jugador por partido, de domingo a lunes, momio entre ${R.son_rango[0].toFixed(2)} y ${R.son_rango[1].toFixed(2)}: la prop del análisis de cada partido (argumentada por el cruce y en la misma dirección que su postura). Los partidos que todavía no tienen props salen como Próximamente.<br>🟢 Verde = más probable (55% o más) · 🟡 Amarillo = intermedio (52-55%). Los picks débiles (rojo, menos de 52%) se quitan.`,false):'')+
  (R.sonador_mixto?bloque(R.sonador_mixto,'Soñador mixto',`Una selección por partido: entre la línea y la prop del análisis, entra la de más probabilidad.<br>🟢 Verde = más probable (55% o más) · 🟡 Amarillo = intermedio (52-55%). Los picks débiles (rojo, menos de 52%) se quitan.`,false):'')+
  (R.sonador_td?bloque(R.sonador_td,'Soñador de TD',`Un anotador de touchdown por partido, de domingo a lunes: solo anotadores que el análisis del partido respalda y que paguen 1.50 o más. Los partidos sin análisis salen como Próximamente.<br>🟢 Verde = más probable (55% o más) · 🟡 Amarillo = intermedio (52-55%). Los débiles (menos de 52%) se quitan.`,false):'')+
  `<p class="rt-nota">Final = pick fijo del día del partido. Cada Soñador se cierra completo cuando arranca su primer partido; antes todavía puede cambiar. Provisional = previa de días antes; el día del partido queda fijo. Solo picks con análisis. ${R.otra?'Un momio con el nombre de otra casa no es de Novibet: revisa el tuyo antes de apostar. ':''}${R.nv?`Momios de Novibet leídos el ${esc(new Date(R.nv.replace(' ','T')).toLocaleString('es-MX',{weekday:'long',day:'numeric',hour:'numeric',minute:'2-digit'}))} (Tijuana). `:''}Actualizado ${esc(hora(R.at.replace(' UTC','Z').replace(' ','T')))}.</p>`}
function home(){setTimeout(fillHome,0);return '<section class="sec g" id="s-retos"><div class="wrap"><div class="shead"><h2>Retos de la semana</h2><a class="more" href="#retos">Ver retos →</a></div><div id="rt-home"></div></div></section>'}
function fillHome(){const el=document.getElementById('rt-home');if(!el||espera()||!R&&!nav())return;css();const nv=nav(),h2=document.querySelector('#s-retos h2');if(h2)h2.textContent=nv?'Retos navideños':'Retos de la semana';
 const c=(x,t,href)=>{if(x.prox||!x.pasos.some(p=>p.pick))return `<a class="rt-hc" href="${href}" style="opacity:.7"><div class="rt-top"><b>${t}</b><span class="rt-st" style="background:var(--mut)">Próximamente</span></div><p>Sale cuando estén los análisis de los partidos.</p></a>`;const e=EST[x.estado]||EST.vivo;const sig=x.pasos.find(p=>p.pick&&!p.res);return `<a class="rt-hc" href="${href}"><div class="rt-top"><b>${t}</b><span class="rt-st" style="background:${e[1]}">${e[0]}</span></div><p>${x.pasos.filter(p=>p.pick).length} selección(es) · cuota ${x.cuota.toFixed(2)}${x.prob!=null?' · '+pct(x.prob)+' de completarlo':''}</p>${sig?`<p>Sigue: <b style="font-size:16px">${esc(sig.pick)}</b> (${(+sig.momio).toFixed(2)})</p>`:''}</a>`};
 if(nv){el.innerHTML=NAV.tarjetas(IMG);return}
 el.innerHTML=`<div class="rt-home">${c(R.escalera,'🪜 Reto escalera','#retos')}${R.sonador?c(R.sonador,'✨ Soñador','#retos'):''}${R.sonador_dom&&R.sonador_dom.pasos.length?c(R.sonador_dom,'☀️ Soñador del domingo','#retos'):''}${R.sonador_props?c(R.sonador_props,'🎯 Soñador de props','#retos'):''}${R.sonador_mixto?c(R.sonador_mixto,'🔀 Soñador mixto','#retos'):''}${R.sonador_td?c(R.sonador_td,'🏈 Soñador de TD','#retos'):''}</div>`}
function view(app,D,img){DD=D||DD;css();IMG=img||IMG;
 app.innerHTML=`<section class="sec g"><div class="wrap"><div class="shead"><h2>Retos</h2></div><div id="rt-main">${contenido()}</div></div></section>`}
// en la privada los datos llegan dentro de datos_nfl.json (D.retos, privada_retos.py) y no se pide retos.json
const datos=d=>{R=d||null;/* un soñador con menos de 3 picks no es soñador; el mixto sobra si sale igual al de props */if(R){if(R.sonador&&R.sonador.pasos.length<3)R.sonador=null;if(R.sonador_mixto&&R.sonador_props&&R.sonador_mixto.cuota===R.sonador_props.cuota)R.sonador_mixto=null}if(!R&&!nav()){const h=document.getElementById('s-retos');if(h)h.remove();return}fillHome();const m=document.getElementById('rt-main');if(m)m.innerHTML=contenido()};
if(!window.RT_LOCAL)fetch('retos.json?t='+Date.now()).then(r=>r.ok?r.json():null).then(datos).catch(()=>{});
window.RT={view,home,datos,re:()=>{fillHome();const m=document.getElementById('rt-main');if(m)m.innerHTML=contenido()},setImg:i=>{IMG=i||IMG}};
})();
