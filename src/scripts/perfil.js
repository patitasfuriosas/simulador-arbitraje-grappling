import Q from '../data/preguntas.json';
import NOMBRES from '../data/secuencias_nombres.json';
import {$,toast} from '../lib/dom.js';
import {esc,hash53} from '../lib/util.js';
import {crearStore} from '../lib/perfil/store.js';
import {crearNube} from '../lib/perfil/nube.js';
import {totales,porTema,temasDebiles,seleccionRepaso,porSecuencia,racha,separar} from '../lib/perfil/stats.js';
import {PREFIJO} from '../lib/simulador/realista.js';
import {PREFIJO as PREFIJO_IB,PREFIJO_SEQ} from '../lib/ibjjf/registro.js';
import {quesito} from '../lib/perfil/graficas.js';
import {redimensionarAvatar} from '../lib/perfil/imagen.js';
import {fotoHtml,etiqueta} from '../lib/perfil/cinturon.js';
import {iniciarRepaso} from './entrenador.js';

/* La clave "publishable" de Supabase es pública por diseño; la seguridad la dan las políticas RLS.
   La URL del proyecto llega por PUBLIC_SUPABASE_URL en la compilación. */
var SB_URL=(import.meta.env&&import.meta.env.PUBLIC_SUPABASE_URL)||'https://dceibddbmfngkcqufzoj.supabase.co';
var SB_KEY=(import.meta.env&&import.meta.env.PUBLIC_SUPABASE_KEY)||'sb_publishable_33mCOn29uY6ve5a_K9jPzw__ujOd-Sh';

var store=null,nube=null,usuario=null,timer=null,ocupado=false,modoCuenta='entrar',consent=null;
var GLOGO='<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg> ';
var sesionComprobada=false;
var FLAG_VOLVER='grappling-referee.volver.perfil';
var FLAG_CONSENT='grappling-referee.consent.pendiente';
var VERSION_CONSENTIMIENTO='1';
var keyOf=function(q){return hash53(q.q)};

function almacenamiento(){try{var s=window.localStorage;s.setItem('__t','1');s.removeItem('__t');return s}catch(e){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=v}}}}
function getStore(){return store||(store=crearStore(almacenamiento()))}

export function registrarRespuesta(q,elegida,mode){
  getStore().registrarRespuesta({key:keyOf(q),topic:q.t,correct:elegida===q.a,chosen:elegida,mode:mode||'practice'});
  programarSync();pintarSiVisible();
}
/* tipo: true o 'real' (combate realista), 'ibjjf' (reglamento IBJJF) o vacío (combate simulado FELODA). */
export function registrarSesionSim(sim,cl,tipo){
  var res=[],ib=tipo==='ibjjf',pre=ib?PREFIJO_IB:((tipo===true||tipo==='real')?PREFIJO:'');
  sim.items.forEach(function(it,i){var r=cl.rows[i];if(r&&r.st!=='unseen'&&it.id)res.push({seq:(ib?PREFIJO_SEQ:'')+it.id,status:r.st})});
  getStore().registrarSesion({scenario:pre+(sim.scenId||'random'),early:sim.stopIdx!=null,ok:cl.ok,part:cl.part,bad:cl.bad,results:res});
  programarSync();pintarSiVisible();
}

function programarSync(){
  if(!usuario||!nube)return;
  clearTimeout(timer);timer=setTimeout(function(){sync(true)},3000);
}
var fallo=false,reintentos=0,estadoTxt='';
var ultimaSync=0;
async function sync(silencioso){
  if(ocupado||!nube||!usuario)return;
  if(consent===false){estado('Acepta la visibilidad de tus datos para sincronizar.');return}
  ocupado=true;ultimaSync=Date.now();estado('Sincronizando…');
  try{var r=await nube.sincronizar();fallo=false;reintentos=0;
    estado('Todo sincronizado'+(r.subidas?' · '+r.subidas+' subidas':'')+(r.bajadas?' · '+r.bajadas+' descargadas':'')+'.');pintar()}
  catch(e){fallo=true;
    /* reintento automático con espera creciente (30 s, 60 s, 120 s…) hasta 5 veces; también al volver la conexión */
    if(reintentos<5){clearTimeout(timer);timer=setTimeout(function(){sync(true)},30000*Math.pow(2,reintentos++))}
    estado('No se pudo sincronizar: '+e.message+' Se reintentará automáticamente.');pintarCuenta()}
  ocupado=false;
}
function estado(t){estadoTxt=t;var e=$('#p-cuenta-estado');if(e)e.textContent=t}
function msg(t){$('#p-msg').textContent=t||''}

export function contexto(){return {nube:nube,usuario:usuario}}
export function versionConsentimiento(){return VERSION_CONSENTIMIENTO}
export function sincronizarYa(){return sync(true)}

function pintarSiVisible(){var v=$('#v-perfil');if(v&&!v.hidden)pintar()}

function pintar(){
  var d=getStore().datos(),p=d.profile;
  $('#p-nombre').value!==p.name&&document.activeElement!==$('#p-nombre')&&($('#p-nombre').value=p.name);
  var inner=p.avatar?'<img alt="" src="'+esc(p.avatar)+'">':'<span>'+esc((p.name||'?').trim().charAt(0).toUpperCase()||'?')+'</span>';
  $('#p-avw').innerHTML=fotoHtml(inner,p.belt,p.stripes,'lg');
  $('#p-cinturon').value=p.belt||'';
  $('#p-grados').hidden=!p.belt;
  Array.prototype.forEach.call(document.querySelectorAll('#p-grados button'),function(b){b.setAttribute('aria-pressed',String(parseInt(b.dataset.g,10)===(p.stripes|0)))});
  $('#p-foto-del').hidden=!p.avatar;
  var sep=separar(d.sessions),t=totales(d.attempts,sep.normal),tr=totales([],sep.real),ti=totales([],sep.ibjjf),r=racha(d.attempts.concat(d.sessions));
  $('#p-racha').textContent=r?((r===1?'Racha: 1 día entrenando.':'Racha: '+r+' días seguidos entrenando.')):'Entrena hoy para empezar una racha.';

  var ts=totales([],sep.normal);
  var h='<div class="quesitos">'+
   quesito([{v:t.aciertos,cls:'s-g',label:'Aciertos'},{v:t.preguntas-t.aciertos,cls:'s-r',label:'Fallos'}],{titulo:'Entrenador',centro:t.pct===null?'—':t.pct+'%',sub:t.preguntas+' preguntas'})+
   quesito([{v:ts.seqOk,cls:'s-g',label:'Correctas'},{v:ts.seqPart,cls:'s-a',label:'Incompletas'},{v:ts.seqBad,cls:'s-r',label:'Con fallo'}],{titulo:'Combate simulado',centro:ts.seqPct===null?'—':ts.seqPct+'%',sub:ts.sesiones+(ts.sesiones===1?' combate':' combates')})+
   quesito([{v:tr.seqOk,cls:'s-g',label:'Correctas'},{v:tr.seqPart,cls:'s-a',label:'Incompletas'},{v:tr.seqBad,cls:'s-r',label:'Con fallo'}],{titulo:'Combate realista',centro:tr.seqPct===null?'—':tr.seqPct+'%',sub:tr.sesiones+(tr.sesiones===1?' combate':' combates')})+
   quesito([{v:ti.seqOk,cls:'s-g',label:'Correctas'},{v:ti.seqPart,cls:'s-a',label:'Incompletas'},{v:ti.seqBad,cls:'s-r',label:'Con fallo'}],{titulo:'Combate IBJJF',centro:ti.seqPct===null?'—':ti.seqPct+'%',sub:ti.sesiones+(ti.sesiones===1?' combate':' combates')})+
   '</div>';
  var temas=porTema(d.attempts);
  h+='<h3 style="margin-top:14px">Entrenador por tema</h3>';
  h+=temas.length?temas.map(function(x){return '<div class="barra"><span class="bl">'+esc(x.topic)+'</span><span class="bt"><i class="'+(x.pct>=80?'g':x.pct>=50?'a':'r')+'" style="width:'+x.pct+'%"></i></span><span class="bn">'+x.pct+'% · '+x.n+'</span></div>'}).join(''):'<p class="muted">Aún no has respondido preguntas.</p>';
  var seqs=porSecuencia(sep.normal).filter(function(x){return x.n>=2}).slice(0,5);
  h+='<h3 style="margin-top:14px">Secuencias que más se te resisten</h3>';
  h+=seqs.length?seqs.map(function(x){return '<div class="barra"><span class="bl">'+esc(NOMBRES[x.seq]||x.seq)+'</span><span class="bt"><i class="'+(x.pct>=80?'g':x.pct>=50?'a':'r')+'" style="width:'+x.pct+'%"></i></span><span class="bn">'+x.pct+'% · '+x.n+'</span></div>'}).join(''):'<p class="muted">Se mostrarán cuando una secuencia te haya salido al menos dos veces en el simulador.</p>';
  var sr=porSecuencia(sep.real).filter(function(x){return x.n>=2}).slice(0,5);
  h+='<h3 style="margin-top:14px">Secuencias que más se te resisten en el combate realista</h3>';
  h+=sr.length?sr.map(function(x){return '<div class="barra"><span class="bl">'+esc(NOMBRES[x.seq]||x.seq)+'</span><span class="bt"><i class="'+(x.pct>=80?'g':x.pct>=50?'a':'r')+'" style="width:'+x.pct+'%"></i></span><span class="bn">'+x.pct+'% · '+x.n+'</span></div>'}).join(''):'<p class="muted">Aquí verás las secuencias que más fallas con el marcador a mano cuando juegues algunos combates realistas.</p>';
  var si=porSecuencia(sep.ibjjf).filter(function(x){return x.n>=2}).slice(0,5);
  h+='<h3 style="margin-top:14px">Secuencias que más se te resisten con IBJJF</h3>';
  h+=si.length?si.map(function(x){return '<div class="barra"><span class="bl">'+esc(NOMBRES[x.seq]||x.seq)+'</span><span class="bt"><i class="'+(x.pct>=80?'g':x.pct>=50?'a':'r')+'" style="width:'+x.pct+'%"></i></span><span class="bn">'+x.pct+'% · '+x.n+'</span></div>'}).join(''):'<p class="muted">Aquí verás las secuencias que más fallas en el combate simulado con el reglamento IBJJF.</p>';
  $('#p-stats').innerHTML=h;
  var rep=seleccionRepaso(Q,keyOf,d.attempts,10);
  $('#p-repaso').disabled=!rep.length;
  $('#p-repaso-n').textContent=rep.length?' '+rep.length+' preguntas listas.':' Nada que repasar por ahora: falla alguna pregunta y aparecerá aquí.';
  pintarCuenta();
}

/* Tras iniciar sesión (email o Google): registra el consentimiento si venía marcado en el alta
   y, si falta, la cuenta queda sin sincronizar hasta que lo acepte. */
async function postLogin(){
  try{usuario=await nube.usuario()}finally{sesionComprobada=true}
  consent=null;
  if(usuario){
    var cambio=store.asignarUsuario(usuario.id);
    if(cambio.reiniciado){estadoTxt='Has cambiado de cuenta: se han descartado los datos locales de la cuenta anterior.';pintar()}
  }
  if(usuario){try{if(localStorage.getItem(FLAG_VOLVER)){localStorage.removeItem(FLAG_VOLVER);location.hash='#perfil'}}catch(e){}}
  if(usuario){
    try{
      var ok=await nube.consentido();
      var pend=null;try{pend=localStorage.getItem(FLAG_CONSENT);localStorage.removeItem(FLAG_CONSENT)}catch(e){}
      if(!ok&&pend){await nube.aceptarConsentimiento(pend);ok=true}
      consent=ok;
    }catch(e){consent=null}
  }
  pintarCuenta();
  if(usuario&&consent!==false)sync(true);
}

/* Texto de la pestaña: «Conectar / Registrar» sin sesión, «Perfil» con sesión (o si no hay nube). Se recuerda el último estado para no parpadear. */
var CLAVE_SESION='grappling-referee.sesion.activa';
function etiquetaTab(){
  var t=document.querySelector('.tab[data-v="perfil"]');if(!t)return;
  var txt='Perfil';
  if(nube&&nube.configurada()){
    var hay;
    if(sesionComprobada){hay=!!usuario;try{localStorage.setItem(CLAVE_SESION,hay?'1':'0')}catch(e){}}
    else{try{hay=localStorage.getItem(CLAVE_SESION)==='1'}catch(e){hay=false}}
    if(!hay)txt='Conectar / Registrar';
  }
  if(t.textContent!==txt)t.textContent=txt;
}

function pintarCuenta(){
  etiquetaTab();
  var c=$('#p-cuenta'),nota=$('#p-cuenta-nota');if(nota)nota.hidden=!!usuario||!sesionComprobada;
  /* Sin sesión (o mientras se comprueba) solo se ve el acceso; con sesión, el perfil. */
  $('#v-perfil').classList.toggle('perfil-bloqueado',!!(nube&&nube.configurada()&&!usuario));
  if(nube&&nube.configurada()&&!sesionComprobada){c.innerHTML='<p class="muted">Comprobando sesión…</p>';return}
  if(!nube||!nube.configurada()){c.innerHTML='<p class="muted">La copia en la nube no está configurada: falta la URL de Supabase. Crea un archivo <code>.env</code> en la raíz del proyecto con <code>PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co</code> y reinicia <code>npm run dev</code>.</p>';return}
  if(usuario&&consent===false){
    c.innerHTML='<p>Sesión iniciada como <b>'+esc(usuario.email||'')+'</b>.</p><div class="consent-box"><p>Para usar la cuenta debes aceptar que tus datos de rendimiento en la app (aciertos, estadísticas del simulador, nombre y foto) sean visibles para el resto de usuarios registrados. Puedes retirarlo cuando quieras.</p><div class="row"><button class="btn pri" id="p-acepto">Acepto</button><button class="btn" id="p-salir">Cerrar sesión</button></div></div><p class="muted" id="p-cuenta-estado">'+esc(estadoTxt)+'</p>';
  }else if(usuario){
    c.innerHTML='<p class="cuenta-sesion">Conectado como <b>'+esc(usuario.email||'')+'</b> · tus datos se guardan en la nube automáticamente.</p><div class="row">'+(fallo?'<button class="btn pri" id="p-sync">Reintentar ahora</button>':'')+'<button class="btn" id="p-salir">Cerrar sesión</button></div><p class="muted" id="p-cuenta-estado">'+esc(estadoTxt)+'</p>';
  }else{
    var reg=modoCuenta==='registro';
    c.innerHTML='<div class="seg" role="group" aria-label="Acceso"><button id="p-m-entrar" aria-pressed="'+(!reg)+'">Entrar</button><button id="p-m-reg" aria-pressed="'+reg+'">Crear cuenta</button></div>'+
     '<form id="p-form" class="cuenta-form" novalidate><input id="p-email" type="email" inputmode="email" autocomplete="email" placeholder="Email" />'+
     '<input id="p-pass" type="password" autocomplete="'+(reg?'new-password':'current-password')+'" placeholder="Contraseña'+(reg?' (mín. 8 caracteres)':'')+'" />'+
     (reg?'<label class="consent"><input type="checkbox" id="p-consent" /> <span>Acepto que mis datos de rendimiento en la app (aciertos, estadísticas del simulador, nombre y foto) sean visibles para el resto de usuarios registrados. Puedo retirarlo cuando quiera.</span></label>':'')+
     '<div class="row"><button class="btn pri" type="submit" id="p-entrar">'+(reg?'Crear cuenta':'Entrar')+'</button>'+(reg?'':'<button class="btn" type="button" id="p-olvide">He olvidado la contraseña</button>')+'</div></form>'+
     '<div class="o">o</div><button class="btn gbtn" type="button" id="p-google">'+GLOGO+(reg?'Registrarme con Google':'Entrar con Google')+'</button>'+
     '<p class="muted" id="p-cuenta-estado"></p>';
  }
}

export function initPerfil(){
  getStore();
  nube=crearNube({store:store,url:SB_URL,key:SB_KEY,
    redirect:location.origin+location.pathname,
    crearCliente:async function(url,key){var m=await import('@supabase/supabase-js');return m.createClient(url,key,{db:{schema:'trainer'},auth:{flowType:'pkce'}})}});
  pintar();
  etiquetaTab();

  $('#p-nombre').addEventListener('change',function(){
    var n=this.value.trim();if(!n){msg('Escribe un nombre.');return}
    store.setNombre(n);msg('Nombre guardado.');pintar();programarSync();
  });
  $('#p-cinturon').addEventListener('change',function(){
    store.setGraduacion(this.value||null,this.value?store.perfil().stripes:0);msg(this.value?etiqueta(this.value,store.perfil().stripes)+' guardado.':'Graduación quitada.');pintar();programarSync();
  });
  $('#p-grados').addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    store.setGraduacion(store.perfil().belt,parseInt(b.dataset.g,10));msg('Grados actualizados.');pintar();programarSync();
  });
  $('#p-foto').addEventListener('change',async function(){
    var f=this.files&&this.files[0];this.value='';if(!f)return;
    try{var d=await redimensionarAvatar(f,256);store.setAvatar(d);msg('Foto actualizada.');pintar();programarSync()}
    catch(e){msg(e.message)}
  });
  $('#p-foto-del').addEventListener('click',function(){store.setAvatar(null);msg('Foto quitada.');pintar();programarSync()});
  $('#p-repaso').addEventListener('click',function(){
    var l=seleccionRepaso(Q,keyOf,store.datos().attempts,10);if(!l.length)return;
    iniciarRepaso(l);location.hash='#entrenador';
  });
  $('#p-cuenta').addEventListener('click',async function(e){
    var id=e.target.id;
    if(id==='p-m-entrar'||id==='p-m-reg'){modoCuenta=id==='p-m-reg'?'registro':'entrar';pintarCuenta();return}
    if(id==='p-olvide'){
      var e1=$('#p-email').value.trim();if(!/^\S+@\S+\.\S+$/.test(e1)){estado('Escribe tu email y vuelve a pulsar.');return}
      try{await nube.recuperar(e1);estado('Te hemos enviado un email para restablecer la contraseña.')}catch(err){estado(err.message)}
      return;
    }
    if(id==='p-google'||e.target.closest&&e.target.closest('#p-google')){
      if(modoCuenta==='registro'){
        if(!$('#p-consent').checked){estado('Para crear la cuenta debes aceptar que tus datos de rendimiento sean visibles.');return}
        try{localStorage.setItem(FLAG_CONSENT,VERSION_CONSENTIMIENTO)}catch(err){}
      }
      try{localStorage.setItem(FLAG_VOLVER,'1')}catch(err){}
      try{estado('Redirigiendo a Google…');await nube.entrarGoogle()}catch(err){estado(err.message)}
      return;
    }
    if(id==='p-acepto'){
      try{await nube.aceptarConsentimiento(VERSION_CONSENTIMIENTO);consent=true;pintarCuenta();sync(true)}catch(err){estado(err.message)}
      return;
    }
    if(id==='p-sync'){reintentos=0;sync(false)}
    if(id==='p-salir'){
      estado('Cerrando sesión…');
      /* Todo vive en la nube: se sube lo pendiente y se limpia este navegador. */
      try{if(nube.pendiente&&nube.pendiente()&&consent!==false)await sync(true)}catch(err){}
      if(nube.pendiente&&nube.pendiente()&&!confirm('Hay datos que aún no se han subido a la nube (¿sin conexión?). Si cierras sesión ahora se perderán. ¿Cerrar sesión igualmente?')){estado('');pintarCuenta();return}
      try{await nube.salir()}catch(err){}
      store.borrar();
      try{localStorage.removeItem(CLAVE_SESION)}catch(err){}
      usuario=null;consent=null;sesionComprobada=true;pintar();estado('Sesión cerrada. Los datos de este navegador se han borrado; siguen en tu cuenta.');
    }
  });
  $('#p-cuenta').addEventListener('submit',async function(e){
    e.preventDefault();
    var em=$('#p-email').value.trim(),pw=$('#p-pass').value;
    if(!/^\S+@\S+\.\S+$/.test(em)){estado('Escribe un email válido.');return}
    if(modoCuenta==='registro'){
      if(pw.length<8){estado('La contraseña debe tener al menos 8 caracteres.');return}
      if(!$('#p-consent').checked){estado('Para crear la cuenta debes aceptar que tus datos de rendimiento sean visibles.');return}
      try{estado('Creando cuenta…');var r=await nube.registrar(em,pw,VERSION_CONSENTIMIENTO);
        if(r.confirmar){estado('Cuenta creada. Revisa tu email y confirma la dirección; después entra aquí.');modoCuenta='entrar';return}
        await postLogin()}catch(err){estado(err.message)}
    }else{
      if(!pw){estado('Escribe tu contraseña.');return}
      try{estado('Entrando…');await nube.entrar(em,pw);await postLogin()}
      catch(err){estado(/Invalid login/i.test(err.message)?'Email o contraseña incorrectos.':/not confirmed/i.test(err.message)?'Confirma primero tu email.':err.message)}
    }
  });
  document.querySelector('#tabs').addEventListener('click',function(e){if(e.target.closest('.tab')&&e.target.closest('.tab').dataset.v==='perfil')setTimeout(pintar,0)});
  window.addEventListener('hashchange',function(){if(location.hash==='#perfil')pintar()});

  /* Sincronización automática: al volver la conexión y al salir de la pestaña */
  window.addEventListener('online',function(){if(usuario){reintentos=0;sync(true)}});
  document.addEventListener('visibilitychange',function(){
    if(!usuario)return;
    if(document.visibilityState==='hidden'){if(nube.pendiente&&nube.pendiente())sync(true)}
    /* al volver a la app (p. ej. la PWA que llevaba horas en segundo plano) se recibe lo de otros dispositivos */
    else if(Date.now()-ultimaSync>60000){reintentos=0;sync(true)}
  });

  /* Recuperar sesión al abrir (también al volver del enlace mágico) */
  if(nube.configurada()){
    postLogin().catch(function(){pintarCuenta()});
  nube.escuchar(function(ev,ses){
    var id=ses&&ses.user?ses.user.id:null,actual=usuario?usuario.id:null;
    if((ev==='SIGNED_IN'&&id!==actual)||(ev==='SIGNED_OUT'&&actual)){postLogin().catch(function(){})}
  }).catch(function(){});
  }
}
