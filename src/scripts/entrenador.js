import Q from '../data/preguntas.json';
import {$} from '../lib/dom.js';
import {esc,shuffle} from '../lib/util.js';
import {registrarRespuesta} from './perfil.js';

var qz=null;
function qInit(){
 var topics=['Todos'].concat(Q.map(function(q){return q.t}).filter(function(v,i,a){return a.indexOf(v)===i}));
 $('#qtopic').innerHTML=topics.map(function(t,i){return '<option value="'+(i?esc(t):'all')+'">'+esc(t)+(i?' ('+Q.filter(function(q){return q.t===t}).length+')':' ('+Q.length+')')+'</option>'}).join('');
}
function qStart(){
 var tp=$('#qtopic').value;
 var list=shuffle(Q.filter(function(q){return tp==='all'||q.t===tp})),n=parseInt($('#qn').value,10);
 if(n>0)list=list.slice(0,n);
 qz={list:list,i:0,ok:0,sel:null,ord:null,fail:[],mode:'practice'};
 qRender();
}
export function iniciarRepaso(list){qz={list:list,i:0,ok:0,sel:null,ord:null,fail:[],mode:'review'};qRender()}
function qRender(){
 var box=$('#qbox');
 if(!qz){box.innerHTML='';return}
 if(qz.i>=qz.list.length){
  var pct=Math.round(100*qz.ok/qz.list.length);
  box.innerHTML='<div class="card"><h2>Resultado</h2><p class="big">'+qz.ok+' de '+qz.list.length+' ('+pct+'%)</p>'+(qz.fail.length?'<button class="btn" id="q-redo">Repetir las '+qz.fail.length+' falladas</button> ':'')+'<button class="btn pri" id="q-again">Otra tanda al azar</button></div>';
  return;
 }
 var q=qz.list[qz.i];
 if(!qz.ord)qz.ord=shuffle(q.o.map(function(_,i){return i}));
 var h='<div class="card"><div class="row" style="justify-content:space-between"><span class="pill">'+esc(q.t)+'</span><span class="muted">Pregunta '+(qz.i+1)+' de '+qz.list.length+' · acertadas '+qz.ok+'</span></div><p class="big" style="margin:10px 0">'+esc(q.q)+'</p>';
 qz.ord.forEach(function(oi){
  var cls='btn opt';
  if(qz.sel!==null){if(oi===q.a)cls+=' ok';else if(oi===qz.sel)cls+=' no'}
  h+='<button class="'+cls+'" data-o="'+oi+'"'+(qz.sel!==null?' disabled':'')+'>'+esc(q.o[oi])+'</button>';
 });
 if(qz.sel!==null){
  h+='<p style="margin-top:10px"><span class="'+(qz.sel===q.a?'good':'bad')+'">'+(qz.sel===q.a?'Correcto.':'Incorrecto.')+'</span> '+esc(q.w)+' <span class="muted">('+esc(q.r)+')</span></p><button class="btn pri" id="q-next">'+(qz.i+1<qz.list.length?'Siguiente':'Ver resultado')+'</button>';
 }
 box.innerHTML=h+'</div>';
}

export function initEntrenador(){
 qInit();
$('#q-start').addEventListener('click',qStart);
$('#qbox').addEventListener('click',function(e){
 var o=e.target.closest('button[data-o]');
 if(o&&qz&&qz.sel===null){qz.sel=parseInt(o.dataset.o,10);if(qz.sel===qz.list[qz.i].a)qz.ok++;else qz.fail.push(qz.list[qz.i]);registrarRespuesta(qz.list[qz.i],qz.sel,qz.mode);qRender();return}
 if(e.target.id==='q-next'){qz.i++;qz.sel=null;qz.ord=null;qRender()}
 if(e.target.id==='q-again')qStart();
 if(e.target.id==='q-redo'){qz={list:shuffle(qz.fail),i:0,ok:0,sel:null,ord:null,fail:[],mode:'review'};qRender()}
});
}
