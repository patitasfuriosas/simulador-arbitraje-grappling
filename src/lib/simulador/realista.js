/* Combate simulado realista: el usuario no elige acciones, solo suma y resta puntos y amonestaciones
   en el marcador, como el mesa. Aquí se calcula lo esperado y se compara. Sin DOM. */
import {newState,add,score,ACT} from '../motor.js';

export var PREFIJO='real:';
export function esReal(scenario){return typeof scenario==='string'&&scenario.indexOf(PREFIJO)===0}

var CLAVES=['R','B','CR','CB'];
var ROT={R:'Rojo',B:'Azul'};

export function vacio(){return {R:0,B:0,CR:0,CB:0}}
export function copia(m){return {R:m.R,B:m.B,CR:m.CR,CB:m.CB}}

/* Marcador esperado tras cada secuencia: {rows:[{delta,cum}], final}. Se reproduce igual que el generador. */
export function esperado(items,limit){
  var st=newState(limit),prev=vacio(),rows=[];
  items.forEach(function(it){
    it.aw.forEach(function(a){
      if(ACT[a.code].end)return;
      if(!st.end)add(st,a.who==='*'?'R':a.who,a.code);
    });
    var sc=score(st),cur={R:sc.R,B:sc.B,CR:sc.C.R,CB:sc.C.B};
    rows.push({delta:{R:cur.R-prev.R,B:cur.B-prev.B,CR:cur.CR-prev.CR,CB:cur.CB-prev.CB},cum:cur});
    prev=cur;
  });
  return {rows:rows,final:prev};
}

/* Descripción de una variación: "Rojo +2 puntos", "Azul +1 amonestación". */
export function describir(delta){
  var out=[];
  CLAVES.forEach(function(k){
    var v=delta[k];if(!v)return;
    var amon=k.charAt(0)==='C',quien=ROT[amon?k.charAt(1):k];
    var n=Math.abs(v),signo=v>0?'+':'−';
    out.push(quien+' '+signo+n+(amon?(n===1?' amonestación':' amonestaciones'):(n===1?' punto':' puntos')));
  });
  return out;
}

/* snaps[i]: marcador del usuario al terminar la secuencia i (null si no la vio). stop: índice donde dio el combate por terminado. */
export function clasificar(items,exp,snaps,stop){
  var rows=[],n={ok:0,part:0,bad:0},prev=vacio();
  items.forEach(function(it,ix){
    var snap=snaps[ix],unseen=(stop!=null&&ix>stop)||!snap;
    var e=exp.rows[ix].delta,u=vacio();
    if(snap){CLAVES.forEach(function(k){u[k]=snap[k]-prev[k]});prev=snap}
    var wrong=CLAVES.some(function(k){return u[k]!==0&&u[k]!==e[k]});
    var hits=CLAVES.filter(function(k){return e[k]!==0&&u[k]===e[k]}).length;
    var missing=CLAVES.some(function(k){return e[k]!==0&&u[k]!==e[k]});
    var st;
    if(unseen)st='unseen';
    else if(!wrong&&!missing){st='ok';n.ok++}
    else if(!wrong&&hits>0){st='part';n.part++}
    else{st='bad';n.bad++}
    var miss={},extra={};
    CLAVES.forEach(function(k){
      if(e[k]!==0&&u[k]!==e[k])miss[k]=e[k];
      if(u[k]!==0&&u[k]!==e[k])extra[k]=u[k];
    });
    rows.push({st:st,expected:describir(e),done:describir(u),miss:describir(miss),extra:describir(extra),delta:u});
  });
  return {rows:rows,ok:n.ok,part:n.part,bad:n.bad};
}

/* ¿El marcador manual ya termina el combate? (15 de diferencia o 4 amonestaciones) */
export function terminado(m){
  if(Math.abs(m.R-m.B)>=15)return 'SUP';
  if(m.CR>=4||m.CB>=4)return 'AMO';
  return null;
}

/* Aplica +1 / −1 a puntos ('P') o amonestaciones ('C') de un competidor; devuelve false si no es posible. */
export function ajustar(m,who,tipo,d){
  var k=tipo==='C'?'C'+who:who,v=m[k]+d;
  if(v<0||(tipo==='C'&&v>4))return false;
  m[k]=v;return true;
}
