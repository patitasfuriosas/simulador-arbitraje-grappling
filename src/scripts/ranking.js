import NOMBRES from '../data/secuencias_nombres.json';
import {$} from '../lib/dom.js';
import {esc} from '../lib/util.js';
import {compararLista,marcador,ordenarRanking,resumen} from '../lib/perfil/ranking.js';
import {fotoHtml} from '../lib/perfil/cinturon.js';
import {contexto,versionConsentimiento,sincronizarYa} from './perfil.js';

var lista=[],fotos={},yo=null,cargando=false;

function ini(n){return esc((n||'?').trim().charAt(0).toUpperCase()||'?')}
function av(r,cls){var f=fotos[r.user_id];return fotoHtml(f?'<img alt="" src="'+esc(f)+'">':'<span>'+ini(r.display_name)+'</span>',r.belt,r.stripes,cls||'sm')}
function estado(h){$('#vs-estado').innerHTML=h}

async function cargar(){
  if(cargando)return;cargando=true;
  var c=contexto();
  $('#vs-ranking').innerHTML='';$('#vs-duelo').innerHTML='';
  try{
    if(!c.nube||!c.nube.configurada()){estado('<div class="card"><p class="muted">La comparación necesita la copia en la nube, que no está configurada.</p></div>');return}
    var u=c.usuario||await c.nube.usuario();
    if(!u){estado('<div class="card"><h2>Ranking</h2><p>Para compararte con otros árbitros, inicia sesión o crea una cuenta en la pestaña <a href="#perfil">Perfil</a>.</p></div>');return}
    yo=u.id;
    if(!(await c.nube.consentido())){
      estado('<div class="card"><h2>Ranking</h2><p>Para ver y comparar a otros árbitros, tus datos de rendimiento (aciertos, estadísticas del simulador, nombre y foto) tienen que ser visibles para el resto de usuarios registrados.</p><button class="btn pri" id="vs-acepto">Acepto que mis datos sean visibles</button> <span class="muted" id="vs-msg"></span></div>');return}
    estado('<p class="muted">Cargando…</p>');
    await sincronizarYa();
    lista=ordenarRanking(await c.nube.ranking());
    await Promise.all(lista.filter(function(r){return r.avatar_path&&!fotos[r.user_id]}).map(async function(r){try{fotos[r.user_id]=await c.nube.foto(r.avatar_path)}catch(e){}}));
    estado('<p class="muted">Visibles para otros árbitros. <button class="btn sm" id="vs-retiro">Retirar mi consentimiento</button></p>');
    pintarRanking();
  }catch(e){estado('<div class="card"><p>No se pudo cargar: '+esc(e.message)+'</p></div>')}
  finally{cargando=false}
}

function pintarRanking(){
  if(!lista.length){$('#vs-ranking').innerHTML='<div class="card"><p class="muted">Aún no hay árbitros visibles.</p></div>';return}
  var h='<div class="card"><h2>Ranking de árbitros</h2>';
  lista.forEach(function(r,i){
    var s=resumen(r),mio=r.user_id===yo;
    h+='<div class="rk'+(mio?' yo':'')+'"><span class="pos">'+(i+1)+'</span>'+av(r)+'<span class="nm">'+esc(r.display_name)+(mio?' <i class="muted">(tú)</i>':'')+'</span><span class="rn">'+(s.pct===null?'—':s.pct+'%')+'<small>'+s.preguntas+' preg.</small></span>'+(mio?'':'<button class="btn sm" data-vs="'+esc(r.user_id)+'">Comparar</button>')+'</div>';
  });
  $('#vs-ranking').innerHTML=h+'</div>';
}

function tarjeta(r,cls){
  var s=resumen(r);
  return '<div class="vs-card '+cls+'">'+av(r,'lg')+'<div class="vs-nm">'+esc(r.display_name)+'</div>'+
   '<div class="vs-k"><b>'+(s.pct===null?'—':s.pct+'%')+'</b><span>aciertos</span></div>'+
   '<div class="vs-k"><b>'+s.preguntas+'</b><span>preguntas</span></div>'+
   '<div class="vs-k"><b>'+(s.seqPct===null?'—':s.seqPct+'%')+'</b><span>secuencias</span></div>'+
   '<div class="vs-k"><b>'+s.sesiones+'</b><span>combates</span></div></div>';
}
function filas(rows,etq){
  if(!rows.length)return '<p class="muted">Todavía no tenéis datos en común.</p>';
  return rows.map(function(r){
    return '<div class="vs-row"><span class="va'+(r.win==='a'?' w':'')+'">'+r.a.pct+'%<small>'+r.a.n+'</small></span><span class="vm">'+esc(etq(r.key))+'</span><span class="vb'+(r.win==='b'?' w':'')+'">'+r.b.pct+'%<small>'+r.b.n+'</small></span></div>';
  }).join('');
}
async function duelo(uid){
  var c=contexto(),A=lista.find(function(r){return r.user_id===yo}),B=lista.find(function(r){return r.user_id===uid});
  if(!A||!B)return;
  $('#vs-duelo').innerHTML='<div class="card"><p class="muted">Cargando comparación…</p></div>';
  try{
    var da=await c.nube.detalle(yo),db=await c.nube.detalle(uid);
    var t=compararLista(da.temas,db.temas,'topic'),q=compararLista(da.secuencias,db.secuencias,'sequence_id');
    var mt=marcador(t),mq=marcador(q);
    $('#vs-duelo').innerHTML='<div class="card"><div class="vs-cab">'+tarjeta(A,'r')+'<div class="vs-x">VS</div>'+tarjeta(B,'b')+'</div>'+
      '<h3>Preguntas por tema</h3><p class="vs-marc"><b class="r">'+mt.a+'</b> – <b class="b">'+mt.b+'</b> <span class="muted">(empates '+mt.t+')</span></p>'+filas(t,function(k){return k})+
      '<h3 style="margin-top:14px">Secuencias del simulador</h3><p class="vs-marc"><b class="r">'+mq.a+'</b> – <b class="b">'+mq.b+'</b> <span class="muted">(empates '+mq.t+')</span></p>'+filas(q,function(k){return NOMBRES[k]||k})+
      '<p class="muted" style="margin-top:10px">Solo se comparan temas y secuencias que ambos habéis trabajado. En cada fila, el número pequeño es el nº de intentos.</p></div>';
    $('#vs-duelo').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){$('#vs-duelo').innerHTML='<div class="card"><p>No se pudo comparar: '+esc(e.message)+'</p></div>'}
}

export function initRanking(){
  document.querySelector('#tabs').addEventListener('click',function(e){var t=e.target.closest('.tab');if(t&&t.dataset.v==='ranking')cargar()});
  window.addEventListener('hashchange',function(){if(location.hash==='#ranking')cargar()});
  if(location.hash==='#ranking')setTimeout(cargar,300);
  $('#v-ranking').addEventListener('click',async function(e){
    var c=contexto(),b=e.target.closest('[data-vs]');
    if(b){duelo(b.dataset.vs);return}
    if(e.target.id==='vs-acepto'){
      try{await c.nube.aceptarConsentimiento(versionConsentimiento());cargar()}catch(err){$('#vs-msg').textContent=err.message}
    }
    if(e.target.id==='vs-retiro'){
      if(!confirm('Dejarás de aparecer para los demás y de poder verlos. ¿Continuar?'))return;
      try{await c.nube.retirarConsentimiento();cargar()}catch(err){estado('<p>'+esc(err.message)+'</p>')}
    }
  });
}
