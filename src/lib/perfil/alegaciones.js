/* Alegaciones: quejas y dudas sobre las soluciones del combate simulado.
   Lógica pura (validación, buzón local de envíos pendientes, resúmenes) para poder probarla sin red. */
import {uuid} from '../util.js';

export var MAX_COMENTARIO=1000,MAX_CONTEXTO=800;
export var TIPOS={duda:'Duda',queja:'Queja'};
export var CLAVE_BUZON='grappling-referee.alegaciones.buzon.v1';
export var CLAVE_VISTAS='grappling-referee.alegaciones.vistas.v1';

function recorta(t,n){t=String(t==null?'':t).replace(/\s+\n/g,'\n').trim();return t.length>n?t.slice(0,n-1)+'…':t}

/* Valida y normaliza. Devuelve {ok,error} o {ok:true,alegacion}. El id lo crea el cliente: así un reintento no duplica. */
export function nuevaAlegacion(d){
  var comentario=recorta(d&&d.comentario,MAX_COMENTARIO);
  if(!comentario)return {ok:false,error:'Escribe qué te hace dudar o qué crees que está mal.'};
  var situacion=recorta(d.situacion,MAX_CONTEXTO);
  if(!situacion)return {ok:false,error:'Falta la descripción de la situación.'};
  return {ok:true,alegacion:{
    id:d.id||uuid(),
    tipo:d.tipo==='queja'?'queja':'duda',
    sequence_id:d.sequence_id?String(d.sequence_id).slice(0,40):null,
    situacion:situacion,
    solucion:d.solucion?recorta(d.solucion,MAX_CONTEXTO):null,
    mi_respuesta:d.mi_respuesta?recorta(d.mi_respuesta,MAX_CONTEXTO):null,
    comentario:comentario,
    created_at:d.created_at||new Date().toISOString()
  }};
}

/* Envíos que no han llegado al servidor (sin red, sin sesión…). Se reintentan solos. */
export function crearBuzon(storage,clave){
  clave=clave||CLAVE_BUZON;
  function leer(){try{var v=JSON.parse(storage.getItem(clave)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}}
  function guardar(l){try{storage.setItem(clave,JSON.stringify(l))}catch(e){}}
  return {
    lista:leer,
    añadir:function(a){var l=leer().filter(function(x){return x.id!==a.id});l.push(a);guardar(l)},
    quitar:function(id){guardar(leer().filter(function(x){return x.id!==id}))},
    vacio:function(){return leer().length===0}
  };
}

/* Intenta enviar todo el buzón. Los que fallan se quedan. Devuelve {enviadas,fallidas,error}. */
export async function vaciarBuzon(buzon,enviar){
  var enviadas=0,fallidas=0,error=null;
  var l=buzon.lista();
  for(var i=0;i<l.length;i++){
    try{await enviar(l[i]);buzon.quitar(l[i].id);enviadas++}
    catch(e){fallidas++;error=e&&e.message||String(e);break}   // sin red o sin sesión: se deja el resto para luego
  }
  return {enviadas:enviadas,fallidas:fallidas+Math.max(0,l.length-enviadas-fallidas),error:error};
}

export function contar(lista){
  var p=0,c=0;(lista||[]).forEach(function(a){if(a.estado==='contestada')c++;else p++});
  return {pendientes:p,contestadas:c,total:p+c};
}

/* Contestadas que el usuario todavía no ha visto (para el globo de la pestaña). */
export function sinVer(lista,vistas){
  var v=vistas||[];return (lista||[]).filter(function(a){return a.estado==='contestada'&&v.indexOf(a.id)<0});
}

export function filtrarAdmin(lista,filtro){
  return (lista||[]).filter(function(a){return filtro==='todas'||(filtro==='contestadas'?a.estado==='contestada':a.estado!=='contestada')});
}

/* Texto de contexto que se envía con la alegación, a partir de una fila del resultado del simulador. */
export function contextoFila(it,fila,solucionTxt){
  var marcas='';
  if(fila){
    var hechas=(fila.done||[]).length?'Anotaste: '+fila.done.length+' acción(es).':'No anotaste nada.';
    marcas=hechas+((fila.miss||[]).length?' Te faltó: '+fila.miss.length+'.':'')+((fila.extra||[]).length?' De más: '+fila.extra.length+'.':'');
  }
  return {sequence_id:it.id||null,situacion:it.text,solucion:(solucionTxt?solucionTxt+'. ':'')+(it.why||''),mi_respuesta:marcas};
}
