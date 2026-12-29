/* Estadísticas puras del perfil: no tocan DOM ni almacenamiento. */
import {esReal} from '../simulador/realista.js';
import {esIbjjf} from '../ibjjf/registro.js';

/* Los combates simulados realistas («real:…») y los de IBJJF («ibjjf:…») tienen estadísticas propias. */
export function separar(sessions){
  var n=[],r=[],i=[];
  sessions.forEach(function(s){(esIbjjf(s.scenario)?i:esReal(s.scenario)?r:n).push(s)});
  return {normal:n,real:r,ibjjf:i};
}


export function totales(attempts, sessions){
  var ok=0;attempts.forEach(function(a){if(a.correct)ok++});
  var so=0,sp=0,sb=0;
  sessions.forEach(function(s){so+=s.ok;sp+=s.part;sb+=s.bad});
  var st=so+sp+sb;
  return {preguntas:attempts.length,aciertos:ok,pct:attempts.length?Math.round(100*ok/attempts.length):null,
    sesiones:sessions.length,seqOk:so,seqPart:sp,seqBad:sb,seqPct:st?Math.round(100*so/st):null};
}

/* Por tema: [{topic,n,ok,pct}] ordenado de peor a mejor porcentaje. */
export function porTema(attempts){
  var m={};
  attempts.forEach(function(a){var t=m[a.topic]||(m[a.topic]={topic:a.topic,n:0,ok:0});t.n++;if(a.correct)t.ok++});
  return Object.keys(m).map(function(k){var t=m[k];t.pct=Math.round(100*t.ok/t.n);return t})
    .sort(function(a,b){return a.pct-b.pct||b.n-a.n});
}

/* Temas más débiles con un mínimo de respuestas para que el dato signifique algo. */
export function temasDebiles(attempts,n,min){
  return porTema(attempts).filter(function(t){return t.n>=(min||3)&&t.pct<100}).slice(0,n||3);
}

/* Estado actual de cada pregunta: la última respuesta manda. {key:{n,ok,last}} */
export function porPregunta(attempts){
  var m={};
  attempts.slice().sort(function(a,b){return a.at-b.at}).forEach(function(a){
    var q=m[a.key]||(m[a.key]={n:0,ok:0,last:null});q.n++;if(a.correct)q.ok++;q.last=a.correct;
  });
  return m;
}

/* Preguntas para repasar: las que se fallaron la última vez; después, las de temas débiles
   que aún no se han visto. rnd inyectable para tests. */
export function seleccionRepaso(preguntas,keyOf,attempts,n,rnd){
  rnd=rnd||Math.random;
  var st=porPregunta(attempts);
  var falladas=preguntas.filter(function(q){var s=st[keyOf(q)];return s&&s.last===false});
  var debiles=temasDebiles(attempts,3,3).map(function(t){return t.topic});
  var extra=preguntas.filter(function(q){return !st[keyOf(q)]&&debiles.indexOf(q.t)>=0});
  function mezcla(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
  return mezcla(falladas).concat(mezcla(extra)).slice(0,n||10);
}

/* Por secuencia del simulador: [{seq,n,ok,part,bad,pct}] de peor a mejor. */
export function porSecuencia(sessions){
  var m={};
  sessions.forEach(function(s){(s.results||[]).forEach(function(r){
    var q=m[r.seq]||(m[r.seq]={seq:r.seq,n:0,ok:0,part:0,bad:0});q.n++;q[r.status]++;
  })});
  return Object.keys(m).map(function(k){var q=m[k];q.pct=Math.round(100*q.ok/q.n);return q})
    .sort(function(a,b){return a.pct-b.pct||b.n-a.n});
}

/* Racha de días consecutivos con actividad, contando hasta hoy o ayer. */
export function racha(events,now){
  var day=function(t){var d=new Date(t);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
  var set={};events.forEach(function(e){set[day(e.at)]=1});
  var d=day(now||Date.now());
  if(!set[d])d--;
  var n=0;while(set[d]){n++;d--}
  return n;
}
