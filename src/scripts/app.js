import {$,toast} from '../lib/dom.js';
import {NAMES,opp,fmt,esc,colorear} from '../lib/util.js';
import {ACT,newState,score,add,undo,result} from '../lib/motor.js';
import {genSim} from '../lib/simulador/generador.js';
import {escenariosPara} from '../lib/simulador/escenarios.js';
import {clasificar} from '../lib/simulador/comparar.js';
import {initEntrenador} from './entrenador.js';
import {initNotas} from './notas.js';
import {initPerfil,registrarSesionSim} from './perfil.js';
import {initRanking} from './ranking.js';
import {initPwa} from './pwa.js';
import {initAlegaciones,prepararReportes} from './alegaciones.js';
import {contextoFila} from '../lib/perfil/alegaciones.js';
import {initTema} from './tema.js';

/* ---------- Consola y combate simulado (interfaz) ---------- */
var S=newState(300);
var mode='free';

function buildCols(){
 var groups=[['Puntos',['T2','T3','FT','REV','SIDE','MOUNT','BACK','ATK','OUT']],['Sanciones a este competidor',['PAS','ILL','SIT','CHL','INJ']],['Final: sumisión, descalificación (slam, golpes, ojos) o lesión',['ENDSUB','ENDDQ','ENDINJ']]];
 var h='';
 ['R','B'].forEach(function(w){
  h+='<div class="col '+w.toLowerCase()+'"><h2>'+NAMES[w]+'</h2>';
  groups.forEach(function(g){
   h+='<h3>'+g[0]+'</h3><div class="grid">';
   g[1].forEach(function(c){
    var d=ACT[c],val=d.pen?(d.C?'C +1':'')+(d.pts?(d.C?' · ':'')+'+'+d.pts+' rival':''):(d.end?'':(c==='FT'?'+2':d.pts));
    h+='<button class="btn'+(d.pen?' pen':'')+(d.end?' end':'')+'" data-w="'+w+'" data-c="'+c+'"><span>'+d.lab+'</span>'+(val?'<b>'+val+'</b>':'')+'</button>';
   });
   if(g[0].indexOf('Sanciones')===0)h+='<button class="btn end" data-w="'+w+'" data-act="1"><span>Iniciar activity time de 15 s</span><b>pasivo</b></button>';
   h+='</div>';
  });
  h+='</div>';
 });
 $('#cols').innerHTML=h;
}

function renderLive(){
 var sc=score(S);
 $('#p-R').textContent=sc.R;$('#p-B').textContent=sc.B;
 ['R','B'].forEach(function(w){var h='';for(var i=0;i<4;i++)h+='<span class="pip'+(i<sc.C[w]?' on':'')+'"></span>';$('#c-'+w).innerHTML='<span style="display:inline-flex;gap:5px">'+h+'</span>'}.bind(null));
 var ck=$('#clock');ck.textContent=fmt(S.remaining);ck.classList.toggle('low',S.remaining<=30&&S.remaining>0);
 $('#act').textContent=S.act?'Activity time '+NAMES[S.act.who]+': '+Math.max(0,Math.ceil(S.act.left))+' s':'';
 $('#b-act-cancel').hidden=!S.act;
}
function renderLog(){
 var run={R:0,B:0},lastId=null;
 S.ev.forEach(function(e){if(e.tech&&e.pts>0)lastId=e.id});
 var rows='';
 S.ev.forEach(function(e){
  if(e.to)run[e.to]+=e.pts;
  var d=ACT[e.code],txt=esc(d.lab)+(e.auto?' (automático)':'');
  if(d.pen)txt+=(d.C?' (C)':'')+' · +'+d.pts+' '+NAMES[opp(e.who)];
  else if(d.pts&&e.to)txt+=' · +'+d.pts;
  rows+='<tr'+(e.id===lastId?' class="last"':'')+'><td class="n">'+fmt(e.t)+'</td><td>'+(d.rst?'<span class="muted">—</span>':'<span class="chip '+e.who+'">'+NAMES[e.who]+'</span>')+'</td><td>'+txt+'</td><td class="n">'+run.R+' - '+run.B+'</td></tr>';
 });
 $('#logbox').innerHTML=S.ev.length?'<table><tr><th class="n">Tiempo</th><th>Competidor</th><th>Acción</th><th class="n">Rojo - Azul</th></tr>'+rows+'</table><p class="muted" style="margin-top:8px">La fila marcada es el último punto técnico. Quien lo anotó defiende en la prórroga.</p>':'<p class="muted">Sin acciones todavía. Anota con los botones de cada competidor.</p>';
}
function renderRes(){
 var r=result(S),sc=score(S),h='';
 if(!r){
  var diff=Math.abs(sc.R-sc.B);
  h='<div class="card res run"><span class="pill">En curso</span> <b>'+fmt(S.remaining)+'</b> restantes. Diferencia '+diff+' de 15 para superioridad técnica.</div>';
 }else if(r.pending){
  var d=r.defender,a=d?opp(d):null;
  h='<div class="card res pend"><div class="big">Empate a '+sc.R+' puntos: prórroga</div>'+r.lines.map(function(l){return '<p class="muted">'+esc(l)+'</p>'}).join('');
  if(d){
   h+='<p>Último punto técnico: '+NAMES[d]+'. Por eso defiende <b>'+NAMES[d]+'</b> y debe someter <b>'+NAMES[a]+'</b>, en 1 minuto y solo por sumisión. Elige la posición de inicio (montada trasera o armbar).</p>'
    +'<div class="row"><button class="btn" data-w="'+d+'" data-c="ENDPRO">'+NAMES[d]+' resiste 1 min y gana</button><button class="btn" data-w="'+a+'" data-c="ENDPSUB">'+NAMES[a]+' somete y gana</button></div>';
  }else{
   h+='<p>Nadie anotó puntos técnicos. Una moneda decide quién debe someter. Registra el resultado:</p><div class="row"><button class="btn" data-w="R" data-c="ENDPRO">Gana Rojo</button><button class="btn" data-w="B" data-c="ENDPRO">Gana Azul</button></div>';
  }
  h+='</div>';
 }else{
  var w=r.winner,l=opp(w);
  h='<div class="card res"><div class="big"><span class="chip '+w+'">'+NAMES[w]+'</span> '+r.title+'</div><p>Puntos de clasificación: Rojo '+r.cls.R+', Azul '+r.cls.B+'. Marcador '+sc.R+' - '+sc.B+'.</p>'
   +r.lines.map(function(x){return '<p class="muted">'+esc(x)+'</p>'}).join('');
  if(r.method==='SUP')h+='<p class="muted">El árbitro espera a que termine la acción (ataque, contraataque o sumisión) antes de parar.</p>';
  h+='</div>';
 }
 $('#resbox').innerHTML=h;
}
function renderSim(){
 var box=$('#simbox');
 if(!S.sim){box.hidden=true;box.innerHTML='';document.body.classList.remove('sim-bar');return}
 box.hidden=false;
 var sm=S.sim,h='<h2>Combate simulado · '+esc(sm.title)+'</h2><p class="muted">Solo se describe lo que pasa en el tapiz. Decide como equipo arbitral si hay que puntuar, sancionar o no hacer nada, y anótalo en la consola. Algunas acciones no puntúan. El reloj no corre en este modo. Tú decides cuándo iniciar el activity time pulsando su botón; la descripción te dirá después si el competidor reaccionó o no en esos 15 s. Pulsa Comprobar al final. Duración '+fmt(S.limit)+', '+sm.items.length+' secuencias.</p>';
 if(!sm.checked)h+='<div class="evlist" id="evlist">';
 for(var i=0;i<=sm.idx&&!sm.checked;i++){var it=sm.items[i];h+='<div class="ev'+(i===sm.idx?' new':'')+'"><span class="t">'+fmt(it.t)+'</span>'+colorear(esc(it.text))+'</div>'}
 if(!sm.checked)h+='</div>';
 if(!sm.checked){h+='<div class="simbar">';
  if(sm.stopIdx!=null)h+='<p class="muted">Has dado el combate por terminado, así que no se muestran más acciones.</p><button class="btn pri" id="s-check">Comprobar mi planilla</button>';
  else if(sm.idx<sm.items.length-1){if(sm.pend)h+='<p class="muted">Has iniciado el activity time a '+NAMES[sm.pend.who]+'. Pasa a la siguiente acción para ver cómo continúa.</p>';h+='<button class="btn pri" id="s-next">Siguiente acción</button>'}
  else h+='<button class="btn pri" id="s-check">Fin del tiempo y comprobar mi planilla</button>';
  h+='</div>';
 }else h+=compareHtml();
 box.innerHTML=h;
 document.body.classList.toggle('sim-bar',!sm.checked);
 var el=$('#evlist');if(el)el.scrollTop=el.scrollHeight;
}
function render(){
 renderLive();renderLog();renderRes();renderSim();
 var over=!!S.end||S.remaining<=0;
 document.querySelectorAll('#cols button[data-c]').forEach(function(b){b.disabled=over});
 document.querySelectorAll('#cols button[data-act]').forEach(function(b){b.disabled=over||!!S.act});
 $('#b-rst').disabled=over;
 var sim=!!S.sim;
 $('#b-run').hidden=sim;$('#b-run').textContent=S.running?'Pausar':'Iniciar';$('#b-run').disabled=over;
 $('#dur').disabled=false;
}

function startSim(){
 var limit=parseInt($('#dur').value,10);
 S=newState(limit);S.sim=genSim(limit,$('#scen').value,$('#cat').value);render();
}
function sceneKey(e){return e.who+':'+e.code}
function compareHtml(){
 var sm=S.sim,exp=sm.exp;
 var stop=sm.stopIdx!=null?sm.stopIdx:null,cut=stop!==null?sm.items[stop].t:null;
 var ENDLAB={SUB:'Gana por sumisión',DQ:'Gana por descalificación del rival',INJ:'Gana por lesión del rival',PRO:'Gana la prórroga'};
 var lab=function(k){var p=k.split(':'),c=p[1];return NAMES[p[0]]+': '+(c.indexOf('END')===0?ENDLAB[c.slice(3)]:ACT[c].lab)};
 var cl=clasificar(sm.items,S.ev,stop),rows='',reps=[];
 sm.items.forEach(function(it,ix){
  var r=cl.rows[ix],st=r.st,msg,det=[];
  if(st==='unseen')msg='No llegaste a verla.';
  else if(st==='bad')msg='✗ Fallo.';
  else if(st==='part')msg='! Incompleto.';
  else msg='✓ Correcto'+(r.expected.length?'.':': no había que anotar nada.');
  if(st!=='unseen'){
   if(r.miss.length)det.push('Te faltó anotar: '+r.miss.map(lab).join('; ')+'.');
   if(r.extra.length)det.push((r.expected.length?'Anotaste de más: ':'No había que anotar: ')+r.extra.map(lab).join('; ')+'.');
   if(!r.done.length&&r.expected.length)det.push('No anotaste nada.');
  }
  var a=it.aw.filter(function(x){return x.who!=='*'}).map(function(x){var d=ACT[x.code];return NAMES[x.who]+': '+d.lab+(d.pen?' (a '+NAMES[x.who]+', puntos al rival)':'')});
  reps[ix]=contextoFila(it,r,a.join(' + '));
  rows+='<div class="ev '+st+'"><span class="t">'+fmt(it.t)+'</span>'+colorear(esc(it.text))+'<span class="st">'+colorear(esc(msg+(det.length?' '+det.join(' '):'')))+'</span><span class="muted">Solución: '+(a.length?colorear(esc(a.join(' + '))):'sin puntos')+'. '+colorear(esc(it.why))+'</span>'+(st!=='unseen'?'<button class="btn sm rep-b" type="button" data-rep="'+ix+'">Reportar o preguntar sobre esta acción</button><div class="rep-f" id="rep-'+ix+'" hidden></div>':'')+'</div>';
 });
 prepararReportes(reps);
 var h='<h3>Resultado de la comprobación</h3>';
 h+='<div class="tally"><span class="t-ok">✓ '+cl.ok+' correctas</span><span class="t-part">! '+cl.part+' incompletas</span><span class="t-bad">✗ '+cl.bad+' con fallo</span></div>';
 var re=result(exp),ru=result(S);
 var desc=function(r){return !r?'sin resultado':(r.pending?'empate, prórroga (defiende '+(r.defender?NAMES[r.defender]:'quien decida la moneda')+')':NAMES[r.winner]+', '+r.title.toLowerCase()+' ('+r.cls.R+'-'+r.cls.B+')')};
 var expEndT=exp.end?exp.ev[exp.ev.length-1].t:null;
 if(cut!==null&&!(exp.end&&expEndT>=cut))h+='<p><b>Diste el combate por terminado a las '+fmt(cut)+'</b> ('+colorear(esc(desc(ru)))+'), pero en ese momento el combate seguía en curso. Al final del combate completo el resultado era: <b>'+colorear(esc(desc(re)))+'</b>. Las acciones que no llegaste a ver no se cuentan como falladas.</p>';
 var sE=score(exp),sU=score(S);
 var igual=sE.R===sU.R&&sE.B===sU.B&&sE.C.R===sU.C.R&&sE.C.B===sU.C.B&&desc(re)===desc(ru);
 var caja=function(tit,sc,r,cls){return '<div class="cmp-c '+cls+'"><span class="cmp-h">'+tit+'</span><b class="cmp-m"><span class="cn cr">Rojo</span> '+sc.R+' – '+sc.B+' <span class="cn cb">Azul</span></b><span>Amonestaciones: Rojo '+sc.C.R+' · Azul '+sc.C.B+'</span><span>'+colorear(esc(desc(r)))+'</span></div>'};
 h+='<div class="cmp">'+caja('Debería haber sido',sE,re,'cok')+caja('Tu marcador',sU,ru,igual?'cok':'cko')+'</div>';
 if(igual)h+='<p class="muted">Tu marcador coincide con el correcto.</p>';
 h+='<h3 style="margin-top:12px">Secuencia a secuencia</h3>'+rows;
 h+='<button class="btn pri" id="s-again">Generar otro combate</button>';
 return h;
}

/* ---------- Eventos ---------- */
$('#tabs').addEventListener('click',function(e){var b=e.target.closest('.tab');if(b)showView(b.dataset.v)});
function showView(v){
 if(['consola','entrenador','referencia','ranking','alegaciones','perfil','faq'].indexOf(v)<0)v='consola';
 document.querySelectorAll('.tab').forEach(function(t){t.setAttribute('aria-selected',t.dataset.v===v?'true':'false')});
 ['consola','entrenador','referencia','ranking','alegaciones','perfil','faq'].forEach(function(x){$('#v-'+x).hidden=x!==v});
 if(location.hash!=='#'+v){try{history.replaceState(null,'','#'+v)}catch(e){location.hash=v}}
}
window.addEventListener('hashchange',function(){showView(location.hash.slice(1))});
$('#cols').addEventListener('click',function(e){
 var b=e.target.closest('button');if(!b)return;
 var w=b.dataset.w;
 if(b.dataset.act&&S.sim&&!S.sim.checked){
  var cur=S.sim.items[S.sim.idx];
  if(!cur){toast('Todavía no hay ninguna acción en el tapiz.');return}
  if(cur.atStart){
   if(S.sim.pend)toast('Ya has iniciado el activity time. Pasa a la siguiente acción para ver cómo continúa.');
   else{S.sim.pend={who:w};toast('Activity time iniciado a '+NAMES[w]+'. Pasa a la siguiente acción para ver cómo continúa.')}
   render();return}
  if(cur.atEnd){toast('Aquí ya no se puede iniciar el activity time: tenía que empezar en la acción anterior.');return}
  var needs=cur.at&&cur.aw.some(function(x){return x.who===w&&x.code==='PAS'});
  var done=S.ev.some(function(e){return e.t===cur.t&&e.code==='PAS'&&e.who===w});
  if(done)toast('Ya anotaste la pasividad de '+NAMES[w]+' en esta acción.');
  else if(needs){add(S,w,'PAS');toast('Activity time a '+NAMES[w]+': según la descripción no reacciona en los 15 s siguientes. Se anota pasividad (C y 1 punto al rival).')}
  else toast('Activity time a '+NAMES[w]+': según la descripción actúa antes de que se agoten los 15 s. No se anota nada.');
  render();return}
 if(b.dataset.act){S.act={who:w,left:15};if(!S.running&&!S.sim&&S.remaining>0){S.running=true;lastTick=Date.now()}toast('Activity time de 15 s para '+NAMES[w]+'. Si no actúa, se anota pasividad.');render();return}
 if(b.dataset.c)doAdd(w,b.dataset.c);
});
$('#resbox').addEventListener('click',function(e){var b=e.target.closest('button[data-c]');if(b)doAdd(b.dataset.w,b.dataset.c)});
function doAdd(w,c){
 var r=add(S,w,c);
 if(!r.ok)toast(r.msg);
 else if(S.end&&!ACT[c].end){var m=S.end.method;toast(m==='SUP'?'Diferencia de 15 puntos: superioridad técnica. El árbitro espera a que termine la acción.':'Cuarta amonestación: el combate termina.');S.running=false}
 else if(S.end)S.running=false;
 if(r.ok&&S.end&&S.sim&&!S.sim.checked&&S.sim.stopIdx==null&&S.sim.idx>=0)S.sim.stopIdx=S.sim.idx;
 render();
}
function setSide(w){$('#cols').dataset.side=w;$('#sw-R').setAttribute('aria-pressed',w==='R');$('#sw-B').setAttribute('aria-pressed',w==='B')}
$('#sw-R').addEventListener('click',function(){setSide('R')});
$('#sw-B').addEventListener('click',function(){setSide('B')});
setSide('R');
$('#b-rst').addEventListener('click',function(){doAdd('R','RST')});
$('#b-act-cancel').addEventListener('click',function(){S.act=null;toast('Activity time cancelado: el competidor mostró actividad.');renderLive()});
var lastTick=Date.now();
$('#b-run').addEventListener('click',function(){S.running=!S.running;lastTick=Date.now();render()});
$('#b-undo').addEventListener('click',function(){undo(S);render()});
$('#b-new').addEventListener('click',function(){mode==='sim'?startSim():(S=newState(parseInt($('#dur').value,10)),render())});
$('#scen').addEventListener('change',function(){if(mode==='sim')startSim()});
$('#cat').addEventListener('change',function(){
 var kids=this.value==='kids';
 $('#scen').innerHTML='<option value="">Aleatorio</option>'+escenariosPara(this.value).map(function(e){return '<option value="'+e[0]+'">'+esc(e[1].label)+'</option>'}).join('');
 $('#dur').value=kids?'240':'300';
 mode==='sim'?startSim():(S=newState(parseInt($('#dur').value,10)),render());
});
$('#dur').addEventListener('change',function(){mode==='sim'?startSim():(S=newState(parseInt($('#dur').value,10)),render())});
function setMode(m){mode=m;$('#scen-wrap').hidden=(m!=='sim');$('#m-free').setAttribute('aria-pressed',m==='free');$('#m-sim').setAttribute('aria-pressed',m==='sim');if(m==='sim')startSim();else{S=newState(parseInt($('#dur').value,10));render()}}
$('#m-free').addEventListener('click',function(){setMode('free')});
$('#m-sim').addEventListener('click',function(){setMode('sim')});
$('#simbox').addEventListener('click',function(e){
 var id=e.target.id;
 if(id==='s-next'){var sm=S.sim,prev=sm.items[sm.idx];
  if(prev&&!S.end&&prev.aw.some(function(x){return x.who==='*'}))add(S,'R','RST',{auto:true});
  sm.idx++;S.remaining=sm.items[sm.idx].t;
  if(sm.pend){var p=sm.pend,it2=sm.items[sm.idx];sm.pend=null;
   if(it2.atEnd&&it2.aw.some(function(x){return x.who===p.who&&x.code==='PAS'})){add(S,p.who,'PAS');toast('Activity time a '+NAMES[p.who]+': no reacciona en los 15 s. Se anota pasividad (C y 1 punto al rival).')}
   else if(it2.atEnd)toast('Activity time a '+NAMES[p.who]+': según la descripción actúa antes de que se agoten los 15 s. No se anota nada.');
   else toast('El activity time iniciado se da por cancelado: la situación cambió.')}
  render()}
 else if(id==='s-check'){S.remaining=0;S.running=false;S.sim.checked=true;registrarSesionSim(S.sim,clasificar(S.sim.items,S.ev,S.sim.stopIdx!=null?S.sim.stopIdx:null));render()}
 else if(id==='s-again')startSim();
});

setInterval(function(){
 var now=Date.now(),dt=(now-lastTick)/1000;lastTick=now;
 if(!S.running)return;
 S.remaining=Math.max(0,S.remaining-dt);
 if(S.act){
  S.act.left-=dt;
  if(S.act.left<=0){var w=S.act.who;S.act=null;var r=add(S,w,'PAS');if(r.ok)toast('Se agotó el activity time: pasividad a '+NAMES[w]+' (C y 1 punto al rival).');render()}
 }
 if(S.remaining<=0){S.running=false;S.act=null;render()}else renderLive();
},200);


buildCols();initEntrenador();initNotas();initPerfil();initRanking();initTema();initPwa();initAlegaciones();render();
showView(location.hash.slice(1)||'consola');
