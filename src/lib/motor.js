/* Motor de puntuación: funciones puras, sin DOM. */
import {NAMES,opp} from './util.js';

export var ACT={
 T2:{lab:'Derribo',pts:2,val:2},
 REV:{lab:'Inversión',pts:2,val:2},
 GP:{lab:'Rival tira a guardia',pts:1,val:0},
 SIDE:{lab:'Pase de guardia',pts:3,val:3,level:1},
 KOB:{lab:'Rodilla en el estómago',pts:2,val:2,kob:1},
 MOUNT:{lab:'Montada total',pts:4,val:4,level:2},
 BACK:{lab:'Montada trasera',pts:4,val:4,level:3},
 ATK:{lab:'Ataque (sumisión real)',pts:1,val:0},
 PAS:{lab:'Pasividad',pen:1,C:1,pts:1},
 ILL:{lab:'Técnica ilegal',pen:1,C:1,pts:1},
 SIT:{lab:'Sentarse sin contacto',pen:1,C:1,pts:1},
 CHL:{lab:'Challenge perdido',pen:1,C:0,pts:2},
 INJ:{lab:'Parada brusca sin sangre',pen:1,C:0,pts:1},
 RST:{lab:'Reseteo de posiciones',rst:1,pts:0},
 ENDSUB:{lab:'Gana por sumisión',end:'SUB',pts:0},
 ENDDQ:{lab:'Gana por descalificación del rival',end:'DQ',pts:0},
 ENDINJ:{lab:'Gana por lesión del rival',end:'INJ',pts:0},
 ENDEXT:{lab:'Gana la ronda extra de 2 min',end:'EXT',pts:0},
 ENDPRO:{lab:'Gana la ronda de sumisión (resiste 1 min)',end:'PRO',pts:0},
 ENDPSUB:{lab:'Gana por sumisión en la ronda de sumisión',end:'SUB',pts:0}
};
export function newState(limit){return {limit:limit,remaining:limit,running:false,ev:[],lvl:{R:0,B:0},kob:{R:false,B:false},end:null,act:null,sim:null,seq:0}}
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
 if(d.kob){
  if(s.kob[who])return {ok:false,msg:'No puntúa: '+NAMES[who]+' ya anotó rodilla en el estómago desde el último reseteo. Si hubo recuperación de guardia, inversión o 3 s de pie, pulsa antes «Reseteo de posiciones».'};
  s.kob[who]=true;
 }
 if(d.rst||code==='T2'||code==='REV'){s.lvl={R:0,B:0};s.kob={R:false,B:false}}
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
 s.ev=[];s.lvl={R:0,B:0};s.kob={R:false,B:false};s.end=null;s.seq=0;s.act=null;
 evs.forEach(function(x){s.remaining=x.t;add(s,x.who,x.code,{auto:x.auto})});
 s.remaining=rem;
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
   case 'EXT':cw=3;cl=sc[l]>0?1:0;title='Victoria en la ronda extra de 2 min';break;
   case 'PRO':cw=2;title='Victoria en la ronda de sumisión';break;
   default:cl=sc[l]>0?1:0;
  }
  var o={method:method,winner:w,title:title,lines:lines||[],cls:{}};o.cls[w]=cw;o.cls[l]=cl;return o;
 }
 if(s.end)return mk(s.end.method,s.end.winner);
 if(s.remaining>0)return null;
 if(sc.R!==sc.B)return mk('DEC',sc.R>sc.B?'R':'B');
 return {pending:true,defender:sc.last,lines:['Empate a '+sc.R+'. Salvo en U13 y menores, ronda extra de 2 minutos; ni las sumisiones ni el valor de las técnicas anteriores se tienen en cuenta.']};
}
