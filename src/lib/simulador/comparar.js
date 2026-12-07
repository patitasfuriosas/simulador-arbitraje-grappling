/* Compara lo que anotó el usuario con lo esperado, secuencia a secuencia.
   ok: todo correcto · part: acierta algo pero falta alguna acción · bad: no acierta nada o anota de más · unseen: no llegó a verla. */
import {ACT} from '../motor.js';

export function claveAccion(who,code){var d=ACT[code];return d.end?who+':END'+d.end:who+':'+code}
export function clasificar(items,ev,stop){
 var rows=[],n={ok:0,part:0,bad:0};
 items.forEach(function(it,ix){
  var unseen=stop!=null&&ix>stop;
  var E=it.aw.filter(function(x){return x.who!=='*'}).map(function(x){return claveAccion(x.who,x.code)});
  var U=ev.filter(function(e){return e.t===it.t&&!ACT[e.code].rst}).map(function(e){return claveAccion(e.who,e.code)});
  var u=U.slice(),hit=[],miss=[];
  E.forEach(function(k){var i=u.indexOf(k);if(i>=0){u.splice(i,1);hit.push(k)}else miss.push(k)});
  var st;
  if(unseen)st='unseen';
  else if(u.length||(E.length&&!hit.length)){st='bad';n.bad++}
  else if(miss.length){st='part';n.part++}
  else{st='ok';n.ok++}
  rows.push({st:st,expected:E,done:U,hit:hit,miss:miss,extra:u});
 });
 return {rows:rows,ok:n.ok,part:n.part,bad:n.bad};
}
