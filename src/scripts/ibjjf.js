/* Consola de mesa con el reglamento IBJJF (modo libre). Usa el motor de src/lib/ibjjf. */
import {$,toast} from '../lib/dom.js';
import {NAMES,opp,fmt,esc,colorear} from '../lib/util.js';
import {ACT,newState,score,add,undo,result} from '../lib/ibjjf/motor.js';
import {genSim} from '../lib/ibjjf/generador.js';
import {clasificar} from '../lib/ibjjf/comparar.js';
import {registrarSesionSim} from './perfil.js';

var S=null,last=Date.now(),mode='free';
function isSim(){return mode==='sim'}
function nogi(){return $('#ib-gi').value==='nogi'}
var GRUPOS=[['Puntos',['T2','SW','KOB','PASS','MOUNT','BACK']],['Ventaja y otros',['ADV','SUBINT']],['Faltas a este competidor',['STALL','SERIOUS']],['Final del combate',['ENDSUB','ENDDQ','ENDINJ']]];
var SIGUIENTE_ADULTO=['marca la falta','ventaja al rival','2 puntos al rival','descalifica'];
var SIGUIENTE_KIDS=['marca la falta','marca la falta','marca la falta','2 puntos al rival','2 puntos al rival','descalifica'];

function kids(){return $('#ib-cat').value==='kids'}
function nuevo(){
  var limit=parseInt($('#ib-dur').value,10);
  S=newState(limit,kids());
  if(isSim())S.sim=genSim(limit,$('#ib-scen').value,$('#ib-cat').value,nogi());
  pintar();
}
function descRes(r){return !r?'sin resultado':(r.pending?'empate total, decide el árbitro':NAMES[r.winner]+', '+r.title.toLowerCase())}
function accionTxt(k){var p=k.split(':');return NAMES[p[0]]+': '+ACT[p[1]].lab}
function renderSim(){
  var box=$('#ib-simbox');
  if(!S.sim){box.hidden=true;box.innerHTML='';return}
  box.hidden=false;
  var sm=S.sim,h='<h2>Combate simulado IBJJF · '+esc(sm.title)+'</h2><p class="muted">Como mesa de control, anota en el marcador lo que ocurre en cada acción. Si no puntúa nada, no toques el marcador. Las ventajas, las faltas y el desempate se calculan solos. Si el combate termina (sumisión, descalificación), pulsa el final correspondiente.</p>';
  if(!sm.checked){
    h+='<div class="evlist" id="ib-evlist">';
    for(var i=0;i<=sm.idx;i++){var it=sm.items[i];h+='<div class="ev'+(i===sm.idx?' new':'')+'"><span class="t">'+fmt(it.t)+'</span>'+colorear(esc(it.text))+'</div>'}
    h+='</div><div class="simbar">';
    if(sm.stopIdx!=null)h+='<p class="muted">Has dado el combate por terminado, así que no se muestran más acciones.</p><button class="btn pri" id="ib-check">Comprobar mi planilla</button>';
    else if(sm.idx<sm.items.length-1)h+='<button class="btn pri" id="ib-next">Siguiente acción</button>';
    else h+='<button class="btn pri" id="ib-check">Fin del tiempo y comprobar mi planilla</button>';
    h+='</div>';
  }else h+=compareHtml();
  box.innerHTML=h;
  var el=$('#ib-evlist');if(el)el.scrollTop=el.scrollHeight;
}
function compareHtml(){
  var sm=S.sim,stop=sm.stopIdx!=null?sm.stopIdx:null,cl=clasificar(sm.items,S.ev,stop),rows='';
  sm.items.forEach(function(it,ix){
    var r=cl.rows[ix],st=r.st,msg,det=[];
    if(st==='unseen')msg='No llegaste a verla.';
    else if(st==='bad')msg='✗ Fallo.';
    else if(st==='part')msg='! Incompleto.';
    else msg='✓ Correcto'+(r.expected.length?'.':': no había que anotar nada.');
    if(st!=='unseen'){
      if(r.miss.length)det.push('Te faltó: '+r.miss.map(accionTxt).join('; ')+'.');
      if(r.extra.length)det.push((r.expected.length?'Anotaste de más o distinto: ':'No había que anotar: ')+r.extra.map(accionTxt).join('; ')+'.');
    }
    var sol=r.expected.length?r.expected.map(accionTxt).join(' + '):'sin puntos';
    rows+='<div class="ev '+st+'"><span class="t">'+fmt(it.t)+'</span>'+colorear(esc(it.text))+'<span class="st">'+colorear(esc(msg+(det.length?' '+det.join(' '):'')))+'</span><span class="muted">Solución: '+colorear(esc(sol))+'. '+colorear(esc(it.why))+'</span></div>';
  });
  var h='<h3>Resultado de la comprobación</h3><div class="tally"><span class="t-ok">✓ '+cl.ok+' correctas</span><span class="t-part">! '+cl.part+' incompletas</span><span class="t-bad">✗ '+cl.bad+' con fallo</span></div>';
  var se=score(sm.exp),su=score(S),re=result(sm.exp),ru=result(S);
  var igual=se.R===su.R&&se.B===su.B&&se.A.R===su.A.R&&se.A.B===su.A.B&&se.P.R===su.P.R&&se.P.B===su.P.B&&(!!re&&!!ru&&(re.pending?!!ru.pending:(!ru.pending&&re.winner===ru.winner)));
  var caja=function(tit,sc,txt,cls){return '<div class="cmp-c '+cls+'"><span class="cmp-h">'+tit+'</span><b class="cmp-m"><span class="cn cr">Rojo</span> '+sc.R+' – '+sc.B+' <span class="cn cb">Azul</span></b><span>Ventajas: Rojo '+sc.A.R+' · Azul '+sc.A.B+'. Faltas: Rojo '+sc.P.R+' · Azul '+sc.P.B+'</span><span>'+colorear(esc(txt))+'</span></div>'};
  h+='<div class="cmp">'+caja('Debería haber sido',se,descRes(re),'cok')+caja('Tu marcador',su,descRes(ru),igual?'cok':'cko')+'</div>';
  if(igual)h+='<p class="muted">Tu marcador y el resultado coinciden con los correctos.</p>';
  h+='<h3 style="margin-top:12px">Secuencia a secuencia</h3>'+rows+'<button class="btn pri" id="ib-again">Generar otro combate</button>';
  return h;
}
function setMode(m){
  mode=m;
  $('#ib-scen-wrap').hidden=!isSim();
  $('#ib-m-free').setAttribute('aria-pressed',String(m==='free'));
  $('#ib-m-sim').setAttribute('aria-pressed',String(m==='sim'));
  nuevo();
}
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
  var sim=!!S.sim,off=over||(sim&&(S.sim.idx<0||S.sim.checked));
  $('#ib-run').hidden=sim;$('#ib-run').textContent=S.running?'Pausar':'Iniciar';$('#ib-run').disabled=over;
  columnas();
  document.querySelectorAll('#ib-cols button[data-c]').forEach(function(b){b.disabled=off});
  resultado();
  renderSim();
}
export function initIbjjf(){
  if(!$('#v-consola-ibjjf'))return;
  nuevo();
  $('#ib-cols').addEventListener('click',function(e){var b=e.target.closest('button[data-c]');if(b)accion(b)});
  $('#ib-res').addEventListener('click',function(e){var b=e.target.closest('button[data-c]');if(b)accion(b)});
  $('#ib-m-free').addEventListener('click',function(){setMode('free')});
  $('#ib-m-sim').addEventListener('click',function(){setMode('sim')});
  $('#ib-scen').addEventListener('change',function(){if(isSim())nuevo()});
  $('#ib-gi').addEventListener('change',nuevo);
  $('#ib-simbox').addEventListener('click',function(e){
    var id=e.target.id,sm=S.sim;
    if(id==='ib-next'){sm.idx++;S.remaining=sm.items[sm.idx].t;pintar()}
    else if(id==='ib-check'){S.remaining=0;S.running=false;sm.checked=true;registrarSesionSim(sm,clasificar(sm.items,S.ev,sm.stopIdx!=null?sm.stopIdx:null),'ibjjf');pintar()}
    else if(id==='ib-again')nuevo();
  });
  $('#ib-run').addEventListener('click',function(){S.running=!S.running;last=Date.now();pintar()});
  $('#ib-undo').addEventListener('click',function(){undo(S);pintar()});
  $('#ib-new').addEventListener('click',nuevo);
  $('#ib-dur').addEventListener('change',nuevo);
  $('#ib-cat').addEventListener('change',function(){
    var d=$('#ib-dur');if(kids()&&parseInt(d.value,10)>240)d.value='240';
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
  if(r.ok&&S.sim&&S.end&&S.sim.stopIdx==null)S.sim.stopIdx=S.sim.idx;
  if(!r.ok)toast(r.msg);
  else if(S.end&&ACT[b.dataset.c].pen)toast(NAMES[b.dataset.w]+' acumula '+S.pen[b.dataset.w]+' faltas: descalificación.');
  pintar();
}
