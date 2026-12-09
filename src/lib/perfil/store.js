/* Almacén local del perfil (localStorage). Local primero: todo funciona sin cuenta;
   la sincronización con Supabase lee de aquí los eventos con synced=false. */
import {uuid} from '../util.js';
import {normalizar} from './cinturon.js';

export var CLAVE='grappling-referee.perfil.v1';
var MAX_EVENTOS=5000;

function vacio(){return {v:1,owner:null,profile:{name:'',avatar:null,avatarDirty:false,nameDirty:false,belt:null,stripes:0,beltDirty:false},attempts:[],sessions:[]}}

export function crearStore(storage){
  var d=cargar();
  function cargar(){
    try{var raw=storage.getItem(CLAVE);if(!raw)return vacio();
      var x=JSON.parse(raw);
      if(!x||x.v!==1||!Array.isArray(x.attempts)||!Array.isArray(x.sessions))return vacio();
      x.profile=Object.assign(vacio().profile,x.profile||{});return x}
    catch(e){return vacio()}
  }
  function guardar(){
    if(d.attempts.length>MAX_EVENTOS)d.attempts=d.attempts.slice(-MAX_EVENTOS);
    if(d.sessions.length>MAX_EVENTOS)d.sessions=d.sessions.slice(-MAX_EVENTOS);
    try{storage.setItem(CLAVE,JSON.stringify(d));return true}catch(e){return false}
  }
  return {
    datos:function(){return d},
    perfil:function(){return d.profile},
    propietario:function(){return d.owner||null},
    /* Vincula los datos locales a la cuenta. Si eran de otra cuenta se descartan: no deben subirse a la nueva. */
    asignarUsuario:function(uid){var re=false;if(d.owner&&d.owner!==uid){d=vacio();re=true}d.owner=uid;guardar();return {reiniciado:re}},
    guardarPerfil:function(){return guardar()},
    setNombre:function(n){d.profile.name=String(n||'').trim().slice(0,40);d.profile.nameDirty=true;return guardar()},
    setGraduacion:function(belt,stripes){var n=normalizar(belt,stripes);d.profile.belt=n.belt;d.profile.stripes=n.stripes;d.profile.beltDirty=true;return guardar()},
    setAvatar:function(dataUrl){d.profile.avatar=dataUrl||null;d.profile.avatarDirty=true;return guardar()},
    registrarRespuesta:function(o){
      d.attempts.push({id:uuid(),key:o.key,topic:o.topic,correct:!!o.correct,chosen:o.chosen,mode:o.mode||'practice',at:o.at||Date.now(),synced:false});
      return guardar();
    },
    registrarSesion:function(o){
      var s={id:uuid(),scenario:o.scenario||'',early:!!o.early,ok:o.ok|0,part:o.part|0,bad:o.bad|0,at:o.at||Date.now(),
        results:(o.results||[]).map(function(r){return {seq:r.seq,status:r.status}}),synced:false};
      d.sessions.push(s);guardar();return s;
    },
    pendientes:function(){
      return {attempts:d.attempts.filter(function(a){return !a.synced}),sessions:d.sessions.filter(function(s){return !s.synced})};
    },
    marcarSincronizado:function(ids){
      var set={};ids.forEach(function(i){set[i]=1});
      d.attempts.forEach(function(a){if(set[a.id])a.synced=true});
      d.sessions.forEach(function(s){if(set[s.id])s.synced=true});
      return guardar();
    },
    /* Incorpora eventos descargados de la nube sin duplicar por id; ya vienen sincronizados. */
    fusionar:function(attempts,sessions){
      var ids={};d.attempts.forEach(function(a){ids[a.id]=1});d.sessions.forEach(function(s){ids[s.id]=1});
      (attempts||[]).forEach(function(a){if(!ids[a.id]){ids[a.id]=1;d.attempts.push(Object.assign({},a,{synced:true}))}});
      (sessions||[]).forEach(function(s){if(!ids[s.id]){ids[s.id]=1;d.sessions.push(Object.assign({results:[]},s,{synced:true}))}});
      d.attempts.sort(function(a,b){return a.at-b.at});d.sessions.sort(function(a,b){return a.at-b.at});
      return guardar();
    },
    exportar:function(){return JSON.stringify(d)},
    importar:function(texto){
      var x;try{x=JSON.parse(texto)}catch(e){return {ok:false,error:'El archivo no es JSON válido.'}}
      if(!x||x.v!==1||!Array.isArray(x.attempts)||!Array.isArray(x.sessions))return {ok:false,error:'No parece una copia de este entrenador.'};
      var ids={};d.attempts.forEach(function(a){ids[a.id]=1});d.sessions.forEach(function(s){ids[s.id]=1});
      var nuevos=0;
      x.attempts.forEach(function(a){if(a&&a.id&&!ids[a.id]){ids[a.id]=1;nuevos++;d.attempts.push(Object.assign({},a,{synced:false}))}});
      x.sessions.forEach(function(s){if(s&&s.id&&!ids[s.id]){ids[s.id]=1;nuevos++;d.sessions.push(Object.assign({results:[]},s,{synced:false}))}});
      d.attempts.sort(function(a,b){return a.at-b.at});d.sessions.sort(function(a,b){return a.at-b.at});
      if(x.profile&&!d.profile.name&&x.profile.name){d.profile.name=String(x.profile.name).slice(0,40);d.profile.nameDirty=true}
      return {ok:guardar(),nuevos:nuevos};
    },
    borrar:function(){d=vacio();return guardar()}
  };
}
