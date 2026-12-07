/* Motor de puntuación: funciones puras, sin DOM. */
import {NAMES,opp} from './util.js';

export var ACT={
 T2:{lab:'Derribo',pts:2,val:2},
 T3:{lab:'Derribo de amplitud',pts:3,val:3},
 FT:{lab:'Derribo rápido (+2)',pts:2,val:0},
 REV:{lab:'Inversión',pts:2,val:2},
 SIDE:{lab:'Control lateral',pts:3,val:3,level:1},
 MOUNT:{lab:'Montada total',pts:4,val:4,level:2},
 BACK:{lab:'Montada trasera',pts:4,val:4,level:3},
 ATK:{lab:'Ataque (sumisión real)',pts:1,val:0},
 OUT:{lab:'Salida de límites del rival',pts:1,val:0},
 PAS:{lab:'Pasividad',pen:1,C:1,pts:1},
 ILL:{lab:'Técnica ilegal',pen:1,C:1,pts:1},
 SIT:{lab:'Sentarse sin contacto',pen:1,C:1,pts:1},
 CHL:{lab:'Challenge perdido',pen:1,C:0,pts:2},
 INJ:{lab:'Parada brusca sin sangre',pen:1,C:0,pts:1},
 RST:{lab:'Reseteo de posiciones',rst:1,pts:0},
 ENDSUB:{lab:'Gana por sumisión',end:'SUB',pts:0},
 ENDDQ:{lab:'Gana por descalificación del rival',end:'DQ',pts:0},
 ENDINJ:{lab:'Gana por lesión del rival',end:'INJ',pts:0},
 ENDPRO:{lab:'Gana la prórroga (resiste 1 min)',end:'PRO',pts:0},
 ENDPSUB:{lab:'Gana por sumisión en prórroga',end:'SUB',pts:0}
};
export function newState(limit){return {limit:limit,remaining:limit,running:false,ev:[],lvl:{R:0,B:0},end:null,act:null,sim:null,seq:0}}
export function score(s){
 var r={R:0,B:0,C:{R:0,B:0},vals:{R:[],B:[]},last:null};
 s.ev.forEach(function(e){
  if(e.to)r[e.to]+=e.pts;
  r.C[e.who]+=e.C;
  if(e.tech&&e.pts>0)r.last=e.to;
  var d=ACT[e.code];if(d.val>0)r.vals[e.who].push(d.val);
 });
 return r;
}
export function add(s,who,code,opt){
 if(s.end)return {ok:false,msg:'El combate ya terminó.'};
 var d=ACT[code];
 if(d.level){
  if(s.lvl[who]>=d.level)return {ok:false,msg:'No puntúa: '+NAMES[who]+' ya anotó esa posición dominante u otra superior desde el último reseteo (anotación progresiva). Si hubo recuperación de guardia, inversión o 3 s de pie, pulsa antes «Reseteo de posiciones».'};
  s.lvl[who]=d.level;
 }
 if(d.rst||code==='T2'||code==='T3'||code==='REV')s.lvl={R:0,B:0};
 var e={id:++s.seq,t:s.remaining,who:who,code:code,to:d.rst||d.end?null:(d.pen?opp(who):who),pts:d.pts,C:d.C||0,tech:!(d.pen||d.rst||d.end)};
 if(opt&&opt.auto)e.auto=true;
 s.ev.push(e);
 if(d.end){s.end={method:d.end,winner:who};return {ok:true,e:e}}
 var sc=score(s);
 if(Math.abs(sc.R-sc.B)>=15)s.end={method:'SUP',winner:sc.R>sc.B?'R':'B'};
 else if(sc.C.R>=4)s.end={method:'AMON',winner:'B'};
 else if(sc.C.B>=4)s.end={method:'AMON',winner:'R'};
 return {ok:true,e:e};
}
export function undo(s){
 var k=-1;for(var i=s.ev.length-1;i>=0;i--){if(!s.ev[i].auto){k=i;break}}
 if(k<0)return;
 var evs=s.ev.slice(0,k).map(function(e){return {who:e.who,code:e.code,t:e.t,auto:e.auto}});
 var rem=s.remaining;
 s.ev=[];s.lvl={R:0,B:0};s.end=null;s.seq=0;s.act=null;
 evs.forEach(function(x){s.remaining=x.t;add(s,x.who,x.code,{auto:x.auto})});
 s.remaining=rem;
}
export function tiebreak(sc){
 var lines=[];
 for(var v=4;v>=2;v--){
  var r=sc.vals.R.filter(function(x){return x===v}).length,b=sc.vals.B.filter(function(x){return x===v}).length;
  if(r!==b){lines.push('Criterio 1 (técnicas de mayor valor): '+r+' contra '+b+' técnicas de '+v+' puntos.');return {winner:r>b?'R':'B',lines:lines}}
 }
 lines.push('Criterio 1 (técnicas de mayor valor): sin diferencia en técnicas de 2 o más puntos.');
 if(sc.C.R!==sc.C.B){
  lines.push('Criterio 2 (menos amonestaciones): Rojo '+sc.C.R+', Azul '+sc.C.B+'.');
  return {winner:sc.C.R<sc.C.B?'R':'B',lines:lines};
 }
 lines.push('Criterio 2 (menos amonestaciones): igualadas ('+sc.C.R+' cada uno).');
 return {winner:null,lines:lines};
}
export function result(s){
 var sc=score(s);
 function mk(method,w,lines){
  var l=opp(w),cw=3,cl=0,title='Victoria por decisión';
  switch(method){
   case 'SUB':cw=5;title='Victoria por sumisión';break;
   case 'DQ':cw=5;title='Victoria por descalificación';break;
   case 'INJ':cw=5;title='Victoria por abandono o lesión';break;
   case 'SUP':cw=4;cl=sc[l]>0?1:0;title='Victoria por superioridad técnica';break;
   case 'AMON':cw=3;title='Victoria por 4 amonestaciones';break;
   case 'PRO':cw=2;title='Victoria en prórroga';break;
   case 'CRIT':cw=3;cl=sc[l]>0?1:0;title='Victoria por criterios de desempate';break;
   default:cl=sc[l]>0?1:0;
  }
  var o={method:method,winner:w,title:title,lines:lines||[],cls:{}};o.cls[w]=cw;o.cls[l]=cl;return o;
 }
 if(s.end)return mk(s.end.method,s.end.winner);
 if(s.remaining>0)return null;
 if(sc.R!==sc.B)return mk('DEC',sc.R>sc.B?'R':'B');
 var tb=tiebreak(sc);
 if(tb.winner)return mk('CRIT',tb.winner,tb.lines);
 return {pending:true,defender:sc.last,lines:tb.lines};
}
