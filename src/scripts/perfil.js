import Q from '../data/preguntas.json';
import NOMBRES from '../data/secuencias_nombres.json';
import {$,toast} from '../lib/dom.js';
import {esc,hash53} from '../lib/util.js';
import {crearStore} from '../lib/perfil/store.js';
import {crearNube} from '../lib/perfil/nube.js';
import {totales,porTema,temasDebiles,seleccionRepaso,porSecuencia,racha} from '../lib/perfil/stats.js';
import {redimensionarAvatar} from '../lib/perfil/imagen.js';
import {iniciarRepaso} from './entrenador.js';

/* La clave "publishable" de Supabase es pública por diseño; la seguridad la dan las políticas RLS.
   La URL del proyecto llega por PUBLIC_SUPABASE_URL en la compilación. */
var SB_URL=(import.meta.env&&import.meta.env.PUBLIC_SUPABASE_URL)||'https://dceibddbmfngkcqufzoj.supabase.co';
var SB_KEY=(import.meta.env&&import.meta.env.PUBLIC_SUPABASE_KEY)||'sb_publishable_33mCOn29uY6ve5a_K9jPzw__ujOd-Sh';

var store=null,nube=null,usuario=null,timer=null,ocupado=false,modoCuenta='entrar';
var VERSION_CONSENTIMIENTO='1';
var keyOf=function(q){return hash53(q.q)};

function almacenamiento(){try{var s=window.localStorage;s.setItem('__t','1');s.removeItem('__t');return s}catch(e){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=v}}}}
function getStore(){return store||(store=crearStore(almacenamiento()))}

export function registrarRespuesta(q,elegida,mode){
  getStore().registrarRespuesta({key:keyOf(q),topic:q.t,correct:elegida===q.a,chosen:elegida,mode:mode||'practice'});
  programarSync();pintarSiVisible();
}
export function registrarSesionSim(sim,cl){
  var res=[];
  sim.items.forEach(function(it,i){var r=cl.rows[i];if(r&&r.st!=='unseen'&&it.id)res.push({seq:it.id,status:r.st})});
  getStore().registrarSesion({scenario:sim.scenId||'random',early:sim.stopIdx!=null,ok:cl.ok,part:cl.part,bad:cl.bad,results:res});
  programarSync();pintarSiVisible();
}

function programarSync(){
  if(!usuario||!nube)return;
  clearTimeout(timer);timer=setTimeout(function(){sync(true)},3000);
}
var fallo=false,reintentos=0,estadoTxt='';
async function sync(silencioso){
  if(ocupado||!nube||!usuario)return;
  ocupado=true;estado('Sincronizando…');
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
  var av=$('#p-avatar');
  if(p.avatar){av.innerHTML='<img alt="" src="'+esc(p.avatar)+'">'}
  else{av.innerHTML='<span id="p-ini">'+esc((p.name||'?').trim().charAt(0).toUpperCase()||'?')+'</span>'}
  $('#p-foto-del').hidden=!p.avatar;
  var t=totales(d.attempts,d.sessions),r=racha(d.attempts.concat(d.sessions));
  $('#p-racha').textContent=r?((r===1?'Racha: 1 día entrenando.':'Racha: '+r+' días seguidos entrenando.')):'Entrena hoy para empezar una racha.';

  var h='<div class="kpis"><div class="kpi"><b>'+t.preguntas+'</b><span>preguntas</span></div>'+
   '<div class="kpi"><b>'+(t.pct===null?'—':t.pct+'%')+'</b><span>aciertos</span></div>'+
   '<div class="kpi"><b>'+t.sesiones+'</b><span>combates simulados</span></div>'+
   '<div class="kpi"><b>'+(t.seqPct===null?'—':t.seqPct+'%')+'</b><span>secuencias correctas</span></div></div>';
  var temas=porTema(d.attempts);
  h+='<h3 style="margin-top:14px">Entrenador por tema</h3>';
  h+=temas.length?temas.map(function(x){return '<div class="barra"><span class="bl">'+esc(x.topic)+'</span><span class="bt"><i class="'+(x.pct>=80?'g':x.pct>=50?'a':'r')+'" style="width:'+x.pct+'%"></i></span><span class="bn">'+x.pct+'% · '+x.n+'</span></div>'}).join(''):'<p class="muted">Aún no has respondido preguntas.</p>';
  var seqs=porSecuencia(d.sessions).filter(function(x){return x.n>=2}).slice(0,5);
  h+='<h3 style="margin-top:14px">Secuencias que más se te resisten</h3>';
  h+=seqs.length?seqs.map(function(x){return '<div class="barra"><span class="bl">'+esc(NOMBRES[x.seq]||x.seq)+'</span><span class="bt"><i class="'+(x.pct>=80?'g':x.pct>=50?'a':'r')+'" style="width:'+x.pct+'%"></i></span><span class="bn">'+x.pct+'% · '+x.n+'</span></div>'}).join(''):'<p class="muted">Se mostrarán cuando una secuencia te haya salido al menos dos veces en el simulador.</p>';
  $('#p-stats').innerHTML=h;
  var rep=seleccionRepaso(Q,keyOf,d.attempts,10);
  $('#p-repaso').disabled=!rep.length;
  $('#p-repaso-n').textContent=rep.length?' '+rep.length+' preguntas listas.':' Nada que repasar por ahora: falla alguna pregunta y aparecerá aquí.';
  pintarCuenta();
}

function pintarCuenta(){
  var c=$('#p-cuenta');
  if(!nube||!nube.configurada()){c.innerHTML='<p class="muted">La copia en la nube no está configurada: falta la URL de Supabase. Crea un archivo <code>.env</code> en la raíz del proyecto con <code>PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co</code> y reinicia <code>npm run dev</code>.</p>';return}
  if(usuario){
    c.innerHTML='<p>Sesión iniciada como <b>'+esc(usuario.email||'')+'</b>. Tus datos se guardan en la nube automáticamente.</p><div class="row">'+(fallo?'<button class="btn pri" id="p-sync">Reintentar ahora</button>':'')+'<button class="btn" id="p-salir">Cerrar sesión</button></div><p class="muted" id="p-cuenta-estado">'+esc(estadoTxt)+'</p>';
  }else{
    var reg=modoCuenta==='registro';
    c.innerHTML='<div class="seg" role="group" aria-label="Acceso"><button id="p-m-entrar" aria-pressed="'+(!reg)+'">Entrar</button><button id="p-m-reg" aria-pressed="'+reg+'">Crear cuenta</button></div>'+
     '<form id="p-form" class="cuenta-form" novalidate><input id="p-email" type="email" inputmode="email" autocomplete="email" placeholder="Email" />'+
     '<input id="p-pass" type="password" autocomplete="'+(reg?'new-password':'current-password')+'" placeholder="Contraseña'+(reg?' (mín. 8 caracteres)':'')+'" />'+
     (reg?'<label class="consent"><input type="checkbox" id="p-consent" /> <span>Acepto que mis datos de rendimiento en la app (aciertos, estadísticas del simulador, nombre y foto) sean visibles para el resto de usuarios registrados. Puedo retirarlo cuando quiera.</span></label>':'')+
     '<div class="row"><button class="btn pri" type="submit" id="p-entrar">'+(reg?'Crear cuenta':'Entrar')+'</button>'+(reg?'':'<button class="btn" type="button" id="p-olvide">He olvidado la contraseña</button>')+'</div></form>'+
     '<p class="muted" id="p-cuenta-estado"></p>';
  }
}

export function initPerfil(){
  getStore();
  nube=crearNube({store:store,url:SB_URL,key:SB_KEY,
    redirect:location.origin+location.pathname,
    crearCliente:async function(url,key){var m=await import('@supabase/supabase-js');return m.createClient(url,key,{db:{schema:'trainer'}})}});
  pintar();

  $('#p-nombre').addEventListener('change',function(){
    var n=this.value.trim();if(!n){msg('Escribe un nombre.');return}
    store.setNombre(n);msg('Nombre guardado.');pintar();programarSync();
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
  $('#p-export').addEventListener('click',function(){
    var a=document.createElement('a'),u=URL.createObjectURL(new Blob([store.exportar()],{type:'application/json'}));
    a.href=u;a.download='copia-entrenador-grappling.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},1000);
  });
  $('#p-import').addEventListener('change',async function(){
    var f=this.files&&this.files[0];this.value='';if(!f)return;
    var r=store.importar(await f.text());
    msg(r.ok?'Importadas '+r.nuevos+' entradas nuevas.':(r.error||'No se pudo importar.'));pintar();programarSync();
  });
  $('#p-reset').addEventListener('click',function(){
    if(!confirm('Se borrarán las estadísticas y la foto de este navegador. Lo que ya esté en la nube se conserva. ¿Continuar?'))return;
    store.borrar();msg('Datos borrados.');pintar();
  });
  $('#p-cuenta').addEventListener('click',async function(e){
    var id=e.target.id;
    if(id==='p-m-entrar'||id==='p-m-reg'){modoCuenta=id==='p-m-reg'?'registro':'entrar';pintarCuenta();return}
    if(id==='p-olvide'){
      var e1=$('#p-email').value.trim();if(!/^\S+@\S+\.\S+$/.test(e1)){estado('Escribe tu email y vuelve a pulsar.');return}
      try{await nube.recuperar(e1);estado('Te hemos enviado un email para restablecer la contraseña.')}catch(err){estado(err.message)}
      return;
    }
    if(id==='p-sync'){reintentos=0;sync(false)}
    if(id==='p-salir'){try{await nube.salir()}catch(err){}usuario=null;pintarCuenta();estado('Sesión cerrada.')}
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
        usuario=await nube.usuario();pintarCuenta();sync(true)}catch(err){estado(err.message)}
    }else{
      if(!pw){estado('Escribe tu contraseña.');return}
      try{estado('Entrando…');await nube.entrar(em,pw);usuario=await nube.usuario();pintarCuenta();sync(true)}
      catch(err){estado(/Invalid login/i.test(err.message)?'Email o contraseña incorrectos.':/not confirmed/i.test(err.message)?'Confirma primero tu email.':err.message)}
    }
  });
  document.querySelector('#tabs').addEventListener('click',function(e){if(e.target.closest('.tab')&&e.target.closest('.tab').dataset.v==='perfil')setTimeout(pintar,0)});
  window.addEventListener('hashchange',function(){if(location.hash==='#perfil')pintar()});

  /* Sincronización automática: al volver la conexión y al salir de la pestaña */
  window.addEventListener('online',function(){if(usuario){reintentos=0;sync(true)}});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden'&&usuario&&nube.pendiente&&nube.pendiente())sync(true)});

  /* Recuperar sesión al abrir (también al volver del enlace mágico) */
  if(nube.configurada()){
    nube.usuario().then(function(u){usuario=u;pintarCuenta();if(u)sync(true)}).catch(function(){});
  }
}
