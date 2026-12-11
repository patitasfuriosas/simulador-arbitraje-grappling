import NOMBRES from '../data/secuencias_nombres.json';
import {$,toast} from '../lib/dom.js';
import {esc,colorear} from '../lib/util.js';
import {nuevaAlegacion,crearBuzon,vaciarBuzon,contar,sinVer,filtrarAdmin,TIPOS,CLAVE_VISTAS,MAX_COMENTARIO} from '../lib/perfil/alegaciones.js';
import {contexto} from './perfil.js';

function almacen(){try{var s=window.localStorage;s.setItem('__t','1');s.removeItem('__t');return s}catch(e){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)}}}}
var LS=almacen(),buzon=crearBuzon(LS);
var filas=[],mias=[],admin=null,filtro='pendientes',cargando=false;

function fecha(iso){try{return new Date(iso).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'})}catch(e){return ''}}
function vistas(){try{return JSON.parse(LS.getItem(CLAVE_VISTAS)||'[]')}catch(e){return []}}
function marcarVistas(l){try{var v=vistas();l.forEach(function(a){if(a.estado==='contestada'&&v.indexOf(a.id)<0)v.push(a.id)});LS.setItem(CLAVE_VISTAS,JSON.stringify(v.slice(-500)))}catch(e){}}
function nombreSeq(id){return id?(NOMBRES[id]||id):'Acción del combate'}
function insignia(n){var t=document.querySelector('.tab[data-v="alegaciones"]');if(!t)return;var b=t.querySelector('.badge');if(!n){if(b)b.remove();return}if(!b){b=document.createElement('span');b.className='badge';t.appendChild(b)}b.textContent=n>9?'9+':String(n);b.title=n+' novedad(es)'}

/* ---------- Enviar desde el resultado del combate simulado ---------- */
export function prepararReportes(reps){filas=reps||[]}

async function enviar(a){var c=contexto();if(!c.nube||!c.nube.configurada())throw new Error('La nube no está configurada.');return c.nube.enviarAlegacion(a)}
export async function enviarBuzon(){
  if(buzon.vacio())return;
  var c=contexto();if(!c.nube||!c.nube.configurada())return;
  try{if(!(c.usuario||await c.nube.usuario()))return}catch(e){return}
  var r=await vaciarBuzon(buzon,enviar);
  if(r.enviadas)toast(r.enviadas===1?'Alegación pendiente enviada.':r.enviadas+' alegaciones pendientes enviadas.');
}

function formulario(ix){
  return '<label class="muted" for="rep-t-'+ix+'">Tipo</label> <select id="rep-t-'+ix+'"><option value="duda">Duda: no estoy seguro de la solución</option><option value="queja">Queja: creo que la solución está mal</option></select>'+
   '<textarea id="rep-c-'+ix+'" rows="3" maxlength="'+MAX_COMENTARIO+'" placeholder="Explica tu duda o por qué crees que la solución no es correcta. Si puedes, cita el artículo del reglamento."></textarea>'+
   '<div class="row"><button class="btn pri sm" type="button" data-rep-send="'+ix+'">Enviar</button><button class="btn sm" type="button" data-rep-cancel="'+ix+'">Cancelar</button><span class="muted" id="rep-m-'+ix+'">Solo la verá el administrador. Podrás seguirla en la pestaña Alegaciones.</span></div>';
}

async function pulsarEnviar(ix){
  var f=filas[ix],m=$('#rep-m-'+ix);if(!f)return;
  var v=nuevaAlegacion({tipo:$('#rep-t-'+ix).value,comentario:$('#rep-c-'+ix).value,sequence_id:f.sequence_id,situacion:f.situacion,solucion:f.solucion,mi_respuesta:f.mi_respuesta});
  if(!v.ok){m.textContent=v.error;return}
  var c=contexto();
  if(!c.nube||!c.nube.configurada()){m.innerHTML='Las alegaciones necesitan la nube, que no está configurada.';return}
  var u=null;try{u=c.usuario||await c.nube.usuario()}catch(e){}
  if(!u){m.innerHTML='Para enviar alegaciones, inicia sesión en la pestaña <a href="#perfil">Perfil</a>. Tu texto sigue aquí.';return}
  var caja=$('#rep-'+ix),btn=caja.querySelector('[data-rep-send]');btn.disabled=true;m.textContent='Enviando…';
  try{await enviar(v.alegacion);caja.innerHTML='<p class="rep-ok">✓ Enviada. Te avisaremos aquí cuando esté contestada: pestaña <a href="#alegaciones">Alegaciones</a>.</p>'}
  catch(e){
    buzon.añadir(v.alegacion);   // sin red o fallo temporal: se guarda y se reintenta sola
    caja.innerHTML='<p class="rep-ok">Guardada en este dispositivo. Se enviará sola cuando haya conexión ('+esc(e.message)+').</p>';
  }
}

/* ---------- Pestaña Alegaciones ---------- */
function tarjetaMia(a){
  var c=a.estado==='contestada';
  return '<div class="al '+(c?'al-ok':'al-pend')+'"><div class="al-h"><span class="chip">'+esc(TIPOS[a.tipo]||'Duda')+'</span><b>'+esc(nombreSeq(a.sequence_id))+'</b><span class="muted">'+esc(fecha(a.created_at))+'</span><span class="st-chip '+(c?'ok':'pend')+'">'+(c?'Contestada':'Pendiente de revisar')+'</span></div>'+
   '<details><summary>Ver la situación y la solución</summary><p>'+colorear(esc(a.situacion))+'</p>'+(a.solucion?'<p class="muted"><b>Solución de la app:</b> '+colorear(esc(a.solucion))+'</p>':'')+(a.mi_respuesta?'<p class="muted"><b>Tu planilla:</b> '+esc(a.mi_respuesta)+'</p>':'')+'</details>'+
   '<p class="al-c"><b>Tu comentario:</b> '+esc(a.comentario)+'</p>'+
   (c?'<div class="al-r"><b>Respuesta'+(a.respondida_en?' ('+esc(fecha(a.respondida_en))+')':'')+':</b> '+esc(a.respuesta||'')+'</div>':'<button class="btn sm" type="button" data-al-del="'+esc(a.id)+'">Retirar alegación</button>')+'</div>';
}
function tarjetaSinEnviar(a){
  return '<div class="al al-pend"><div class="al-h"><span class="chip">'+esc(TIPOS[a.tipo]||'Duda')+'</span><b>'+esc(nombreSeq(a.sequence_id))+'</b><span class="muted">'+esc(fecha(a.created_at))+'</span><span class="st-chip sin">Sin enviar</span></div><p class="al-c">'+esc(a.comentario)+'</p><p class="muted">Se enviará sola cuando haya conexión y sesión iniciada.</p></div>';
}
function pintarMias(){
  var n=contar(mias),sin=buzon.lista();
  var h='<div class="card"><h2>Mis alegaciones</h2><div class="tally"><span class="t-part">'+n.pendientes+' pendientes de revisar</span><span class="t-ok">'+n.contestadas+' contestadas</span>'+(sin.length?'<span class="t-bad">'+sin.length+' sin enviar</span>':'')+'</div>';
  if(!mias.length&&!sin.length)h+='<p class="muted">Aún no has enviado ninguna. Al terminar un combate simulado, cada acción tiene un botón «Reportar o preguntar sobre esta acción».</p>';
  h+=sin.map(tarjetaSinEnviar).join('')+mias.map(tarjetaMia).join('')+'</div>';
  $('#al-mias').innerHTML=h;
}
function tarjetaAdmin(a){
  var c=a.estado==='contestada';
  return '<div class="al '+(c?'al-ok':'al-pend')+'"><div class="al-h"><span class="chip">'+esc(TIPOS[a.tipo]||'Duda')+'</span><b>'+esc(nombreSeq(a.sequence_id))+'</b><span class="muted">de '+esc(a.nombre)+' · '+esc(fecha(a.created_at))+'</span><span class="st-chip '+(c?'ok':'pend')+'">'+(c?'Contestada':'Pendiente')+'</span></div>'+
   '<p>'+colorear(esc(a.situacion))+'</p>'+(a.solucion?'<p class="muted"><b>Solución de la app:</b> '+colorear(esc(a.solucion))+'</p>':'')+(a.mi_respuesta?'<p class="muted"><b>Su planilla:</b> '+esc(a.mi_respuesta)+'</p>':'')+
   '<p class="al-c"><b>Comentario:</b> '+esc(a.comentario)+'</p>'+
   '<textarea rows="2" maxlength="2000" id="al-r-'+esc(a.id)+'" placeholder="Tu respuesta">'+esc(a.respuesta||'')+'</textarea>'+
   '<div class="row"><button class="btn pri sm" type="button" data-al-resp="'+esc(a.id)+'">'+(c?'Actualizar respuesta':'Contestar')+'</button><span class="muted" id="al-m-'+esc(a.id)+'"></span></div></div>';
}
function pintarAdmin(){
  if(admin===null){$('#al-admin').innerHTML='';return}
  var np=admin.filter(function(a){return a.estado!=='contestada'}).length;
  var l=filtrarAdmin(admin,filtro);
  var h='<div class="card"><h2>Panel de administración</h2><p class="muted">Ves las alegaciones de todos los usuarios. Al contestar, el usuario ve tu respuesta en su pestaña.</p>'+
   '<div class="seg" role="group" aria-label="Filtro">'+[['pendientes','Pendientes ('+np+')'],['contestadas','Contestadas ('+(admin.length-np)+')'],['todas','Todas ('+admin.length+')']].map(function(f){return '<button type="button" data-al-f="'+f[0]+'" aria-pressed="'+(filtro===f[0])+'">'+f[1]+'</button>'}).join('')+'</div>';
  h+=l.length?l.map(tarjetaAdmin).join(''):'<p class="muted">Nada en esta lista.</p>';
  $('#al-admin').innerHTML=h+'</div>';
}

async function cargar(){
  if(cargando)return;cargando=true;
  var c=contexto();
  try{
    if(!c.nube||!c.nube.configurada()){$('#al-estado').innerHTML='<div class="card"><p class="muted">Las alegaciones necesitan la copia en la nube, que no está configurada.</p></div>';return}
    var u=c.usuario||await c.nube.usuario();
    if(!u){mias=[];admin=null;$('#al-estado').innerHTML='<div class="card"><h2>Alegaciones</h2><p>Para enviar quejas o dudas y ver su estado, inicia sesión o crea una cuenta en la pestaña <a href="#perfil">Perfil</a>.</p></div>';$('#al-admin').innerHTML='';pintarMias();return}
    $('#al-estado').innerHTML='<p class="muted">Cargando…</p>';
    await enviarBuzon();
    mias=await c.nube.misAlegaciones();
    $('#al-estado').innerHTML='';pintarMias();
    marcarVistas(mias);
    var esAdm=await c.nube.esAdmin();
    admin=esAdm?await c.nube.alegacionesAdmin():null;pintarAdmin();
    insignia(esAdm?admin.filter(function(a){return a.estado!=='contestada'}).length:0);
  }catch(e){$('#al-estado').innerHTML='<div class="card"><p>No se pudo cargar: '+esc(e.message)+'</p></div>'}
  finally{cargando=false}
}

/* Globo en la pestaña: respuestas nuevas (usuario) o alegaciones pendientes (administrador). */
async function actualizarInsignia(){
  var c=contexto();
  try{
    if(!c.nube||!c.nube.configurada())return;
    var u=c.usuario||await c.nube.usuario();if(!u)return;
    var l=await c.nube.misAlegaciones();
    var esAdm=await c.nube.esAdmin();
    if(esAdm){var ad=await c.nube.alegacionesAdmin();insignia(ad.filter(function(a){return a.estado!=='contestada'}).length)}
    else insignia(sinVer(l,vistas()).length);
  }catch(e){}
}

export function initAlegaciones(){
  var tabs=document.querySelector('#tabs');
  tabs.addEventListener('click',function(e){var t=e.target.closest('.tab');if(t&&t.dataset.v==='alegaciones')cargar()});
  window.addEventListener('hashchange',function(){if(location.hash==='#alegaciones')cargar()});
  if(location.hash==='#alegaciones')setTimeout(cargar,300);
  else setTimeout(actualizarInsignia,3000);
  window.addEventListener('online',function(){enviarBuzon()});
  setTimeout(enviarBuzon,4000);

  // formulario dentro del resultado del combate simulado
  $('#simbox').addEventListener('click',function(e){
    var b=e.target.closest('[data-rep]');
    if(b){var caja=$('#rep-'+b.dataset.rep);if(caja.hidden){caja.innerHTML=formulario(b.dataset.rep);caja.hidden=false;var t=caja.querySelector('textarea');if(t)t.focus()}else caja.hidden=true;return}
    var s=e.target.closest('[data-rep-send]');if(s){pulsarEnviar(s.dataset.repSend);return}
    var x=e.target.closest('[data-rep-cancel]');if(x){$('#rep-'+x.dataset.repCancel).hidden=true}
  });

  $('#v-alegaciones').addEventListener('click',async function(e){
    var c=contexto();
    var d=e.target.closest('[data-al-del]');
    if(d){if(!confirm('¿Retirar esta alegación?'))return;try{await c.nube.retirarAlegacion(d.dataset.alDel);cargar()}catch(err){toast(err.message)}return}
    var f=e.target.closest('[data-al-f]');
    if(f){filtro=f.dataset.alF;pintarAdmin();return}
    var r=e.target.closest('[data-al-resp]');
    if(r){
      var id=r.dataset.alResp,txt=$('#al-r-'+id).value,m=$('#al-m-'+id);
      if(!txt.trim()){m.textContent='Escribe una respuesta.';return}
      r.disabled=true;m.textContent='Enviando…';
      try{await c.nube.responderAlegacion(id,txt);admin=await c.nube.alegacionesAdmin();pintarAdmin();toast('Respuesta enviada.')}
      catch(err){m.textContent=err.message;r.disabled=false}
    }
  });
}
