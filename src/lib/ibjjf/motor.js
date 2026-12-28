/* Motor de puntuación IBJJF (Rules Book v7.0, nov 2026): funciones puras, sin DOM.
   Puntos, ventajas y faltas; sin superioridad técnica ni puntos de clasificación. */
import {opp} from '../util.js';

export var ACT={
 T2:{lab:'Derribo',pts:2},
 SW:{lab:'Barrido',pts:2},
 KOB:{lab:'Rodilla en el abdomen',pts:2},
 PASS:{lab:'Pase de guardia',pts:3},
 MOUNT:{lab:'Montada',pts:4},
 BACK:{lab:'Espalda',pts:4},
 ADV:{lab:'Ventaja',adv:1},
 SUBINT:{lab:'Interrupción con sumisión puesta (a quien somete)',pts:2},
 STALL:{lab:'Falta de combatividad',pen:1},
 SERIOUS:{lab:'Falta seria',pen:1},
 ENDSUB:{lab:'Gana por sumisión',end:'SUB'},
 ENDDQ:{lab:'Gana por descalificación del rival (falta grave o disciplinaria)',end:'DQ'},
 ENDINJ:{lab:'Gana por lesión, calambres u otra parada médica del rival',end:'INJ'},
 ENDREF:{lab:'Decisión arbitral',end:'REF'}
};
/* kids = menores de 15 años: 4.ª y 5.ª falta dan 2 puntos al rival, y descalifica la 6.ª. */
export function newState(limit,kids){return {limit:limit,remaining:limit,running:false,ev:[],end:null,seq:0,kids:!!kids,pen:{R:0,B:0}}}
export function score(s){
 var r={R:0,B:0,A:{R:0,B:0},P:{R:0,B:0}};
 s.ev.forEach(function(e){
  if(e.pts)r[e.to]+=e.pts;
  if(e.adv)r.A[e.to]+=e.adv;
  if(e.pen)r.P[e.who]+=1;
 });
 return r;
}
export function add(s,who,code){
 if(s.end)return {ok:false,msg:'El combate ya terminó.'};
 var d=ACT[code];
 if(code==='ENDREF'&&s.remaining>0)return {ok:false,msg:'La decisión arbitral solo se da si hay empate al terminar el tiempo.'};
 var e={id:++s.seq,t:s.remaining,who:who,code:code,to:null,pts:0,adv:0,pen:0,n:0,dq:false};
 if(d.end){s.ev.push(e);s.end={method:d.end,winner:who};return {ok:true,e:e}}
 if(d.pen){
  e.pen=1;e.n=++s.pen[who];e.to=opp(who);
  var n=e.n;
  if(s.kids){if(n===4||n===5)e.pts=2;else if(n>=6)e.dq=true}
  else{if(n===2)e.adv=1;else if(n===3)e.pts=2;else if(n>=4)e.dq=true}
  s.ev.push(e);
  if(e.dq)s.end={method:'DQ',winner:opp(who)};
  return {ok:true,e:e};
 }
 e.to=who;e.pts=d.pts||0;e.adv=d.adv||0;
 s.ev.push(e);
 return {ok:true,e:e};
}
export function undo(s){
 if(!s.ev.length)return;
 var evs=s.ev.slice(0,-1).map(function(e){return {who:e.who,code:e.code,t:e.t}}),rem=s.remaining;
 s.ev=[];s.end=null;s.seq=0;s.pen={R:0,B:0};
 evs.forEach(function(x){s.remaining=x.t;add(s,x.who,x.code)});
 s.remaining=rem;
}
/* Resultado: null mientras corre; {pending:true} si hay empate total al acabar el tiempo. */
export function result(s){
 var sc=score(s);
 function mk(method,w,title,lines){return {method:method,winner:w,title:title,lines:lines||[]}}
 if(s.end){
  var t={SUB:'Victoria por sumisión',DQ:'Victoria por descalificación',INJ:'Victoria por lesión o parada médica',REF:'Victoria por decisión arbitral'}[s.end.method];
  return mk(s.end.method,s.end.winner,t);
 }
 if(s.remaining>0)return null;
 if(sc.R!==sc.B)return mk('PTS',sc.R>sc.B?'R':'B','Victoria por puntos');
 if(sc.A.R!==sc.A.B)return mk('ADV',sc.A.R>sc.A.B?'R':'B','Victoria por ventajas',['Empate a '+sc.R+' puntos: gana quien tiene más ventajas ('+sc.A.R+' contra '+sc.A.B+').']);
 if(sc.P.R!==sc.P.B)return mk('PEN',sc.P.R<sc.P.B?'R':'B','Victoria por menos faltas',['Empate a puntos y ventajas: gana quien tiene menos faltas (Rojo '+sc.P.R+', Azul '+sc.P.B+').']);
 return {pending:true,lines:['Empate en puntos, ventajas y faltas: decide el árbitro (o la mayoría de los tres) según quién ha mostrado más ofensiva y ha estado más cerca de puntuar o someter.']};
}
