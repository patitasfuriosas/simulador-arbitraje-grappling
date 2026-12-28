/* Consola de mesa con el reglamento IBJJF (modo libre). Usa el motor de src/lib/ibjjf. */
import {$,toast} from '../lib/dom.js';
import {NAMES,opp,fmt,esc} from '../lib/util.js';
import {ACT,newState,score,add,undo,result} from '../lib/ibjjf/motor.js';

var S=null,last=Date.now();
var GRUPOS=[['Puntos',['T2','SW','KOB','PASS','MOUNT','BACK']],['Ventaja y otros',['ADV','SUBINT']],['Faltas a este competidor',['STALL','SERIOUS']],['Final del combate',['ENDSUB','ENDDQ','ENDINJ']]];
var SIGUIENTE_ADULTO=['marca la falta','ventaja al rival','2 puntos al rival','descalifica'];
var SIGUIENTE_KIDS=['marca la falta','marca la falta','marca la falta','2 puntos al rival','2 puntos al rival','descalifica'];

function kids(){return $('#ib-cat').value==='kids'}
function nuevo(){S=newState(parseInt($('#ib-dur').value,10),kids());pintar()}
function maxFaltas(){return S.kids?6:4}
function proxima(w){var n=S.pen[w],l=S.kids?SIGUIENTE_KIDS:SIGUIENTE_ADULTO;return (n+1)+'.ª: '+l[Math.min(n,l.length-1)]}

function columnas(){
  var h='';
  ['R','B'].forEach(function(w){
    h+='<div class="col '+w.toLowerCase()+'"><h2>'+NAMES[w]+'</h2>';
    GRUPOS.forEach(function(g){
      h+='<h3>'+g[0]+'</h3><div class="grid">';
      g[1].forEach(function(c){
        var d=ACT[c],val=d.pen?proxima(w):(d.pts?'+'+d.pts:(d.adv?'+1 vent.':''));
        h+='<button class="btn'+(d.pen?' pen end':'')+(d.end?' end':'')+'" data-w="'+w+'" data-c="'+c+'"><span>'+esc(d.lab)+'</span>'+(val?'<b>'+esc(val)+'</b>':'')+'</button>';
      });
      h+='</div>';
    });
    h+='</div>';
  });
  $('#ib-cols').innerHTML=h;
}
function filaLog(e,run){
  var d=ACT[e.code],txt=esc(d.lab);
  if(d.pen){
    txt+=' ('+e.n+'.ª)';
    if(e.pts)txt+=' · +'+e.pts+' '+NAMES[e.to];
    else if(e.adv)txt+=' · ventaja a '+NAMES[e.to];
    else if(e.dq)txt+=' · descalificación';
  }else if(d.pts)txt+=' · +'+d.pts;
  else if(d.adv)txt+=' · +1 ventaja';
  return '<tr><td class="n">'+fmt(e.t)+'</td><td><span class="chip '+e.who+'">'+NAMES[e.who]+'</span></td><td>'+txt+'</td><td class="n">'+run.R+' - '+run.B+'</td></tr>';
}
function resultado(){
  var r=result(S),sc=score(S),h;
  if(!r)h='<div class="card res run"><span class="pill">En curso</span> <b>'+fmt(S.remaining)+'</b> restantes. Puntos '+sc.R+' - '+sc.B+', ventajas '+sc.A.R+' - '+sc.A.B+'.</div>';
  else if(r.pending){
    h='<div class="card res pend"><div class="big">Empate total: decide el árbitro</div>'+r.lines.map(function(l){return '<p class="muted">'+esc(l)+'</p>'}).join('')
     +'<div class="row"><button class="btn" data-w="R" data-c="ENDREF">Gana Rojo</button><button class="btn" data-w="B" data-c="ENDREF">Gana Azul</button></div></div>';
  }else h='<div class="card res"><div class="big"><span class="chip '+r.winner+'">'+NAMES[r.winner]+'</span> '+esc(r.title)+'</div><p>Marcador '+sc.R+' - '+sc.B+'. Ventajas '+sc.A.R+' - '+sc.A.B+'. Faltas: Rojo '+sc.P.R+', Azul '+sc.P.B+'.</p>'+r.lines.map(function(x){return '<p class="muted">'+esc(x)+'</p>'}).join('')+'</div>';
  $('#ib-res').innerHTML=h;
}
function pintar(){
  var sc=score(S),run={R:0,B:0},rows='';
  ['R','B'].forEach(function(w){
    $('#ib-p-'+w).textContent=sc[w];
    $('#ib-a-'+w).textContent=sc.A[w];
    var p='',m=maxFaltas();for(var i=0;i<m;i++)p+='<span class="pip'+(i<sc.P[w]?' on':'')+'"></span>';
    $('#ib-f-'+w).innerHTML='<span style="display:inline-flex;gap:5px">'+p+'</span>';
  });
  S.ev.forEach(function(e){if(e.pts)run[e.to]+=e.pts;rows+=filaLog(e,run)});
  $('#ib-log').innerHTML=S.ev.length?'<table><tr><th class="n">Tiempo</th><th>Competidor</th><th>Acción</th><th class="n">Rojo - Azul</th></tr>'+rows+'</table>':'<p class="muted">Aún no hay acciones.</p>';
  var ck=$('#ib-clock');ck.textContent=fmt(S.remaining);ck.classList.toggle('low',S.remaining<=30&&S.remaining>0);
  var over=!!S.end||S.remaining<=0;
  document.querySelectorAll('#ib-cols button[data-c]').forEach(function(b){b.disabled=over});
  $('#ib-run').textContent=S.running?'Pausar':'Iniciar';$('#ib-run').disabled=over;
  columnas();
  document.querySelectorAll('#ib-cols button[data-c]').forEach(function(b){b.disabled=over});
  resultado();
}
export function initIbjjf(){
  if(!$('#v-consola-ibjjf'))return;
  nuevo();
  $('#ib-cols').addEventListener('click',function(e){var b=e.target.closest('button[data-c]');if(b)accion(b)});
  $('#ib-res').addEventListener('click',function(e){var b=e.target.closest('button[data-c]');if(b)accion(b)});
  $('#ib-run').addEventListener('click',function(){S.running=!S.running;last=Date.now();pintar()});
  $('#ib-undo').addEventListener('click',function(){undo(S);pintar()});
  $('#ib-new').addEventListener('click',nuevo);
  $('#ib-dur').addEventListener('change',nuevo);
  $('#ib-cat').addEventListener('change',function(){
    if(kids()&&parseInt($('#ib-dur').value,10)>240)$('#ib-dur').value='240';
    nuevo();
  });
  setInterval(function(){
    var now=Date.now(),dt=(now-last)/1000;last=now;
    if(!S||!S.running)return;
    S.remaining=Math.max(0,S.remaining-dt);
    if(S.remaining<=0){S.running=false;pintar()}else{var ck=$('#ib-clock');ck.textContent=fmt(S.remaining);ck.classList.toggle('low',S.remaining<=30)}
  },200);
}
function accion(b){
  var r=add(S,b.dataset.w,b.dataset.c);
  if(!r.ok)toast(r.msg);
  else if(S.end&&ACT[b.dataset.c].pen)toast(NAMES[b.dataset.w]+' acumula '+S.pen[b.dataset.w]+' faltas: descalificación.');
  pintar();
}
