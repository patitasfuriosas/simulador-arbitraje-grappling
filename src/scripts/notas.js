import {$,toast} from '../lib/dom.js';
import {esc} from '../lib/util.js';

var notes=[];
function nLoad(){try{notes=JSON.parse(localStorage.getItem('grappling-notas')||'[]')}catch(e){notes=[]}if(!Array.isArray(notes))notes=[]}
function nSave(){try{localStorage.setItem('grappling-notas',JSON.stringify(notes))}catch(e){toast('No se pudo guardar en este navegador. Las notas duran mientras no cierres la página.')}}
function nRender(){
 $('#n-list').innerHTML=notes.length?notes.map(function(n,i){return '<div class="note"><div class="row" style="justify-content:space-between"><b>'+esc(n.t||'Sin tema')+'</b><button class="btn sm" data-del="'+i+'">Borrar</button></div><div style="white-space:pre-wrap">'+esc(n.b)+'</div></div>'}).join(''):'<p class="muted">Todavía no hay notas.</p>';
}

export function initNotas(){
 nLoad();nRender();
$('#n-add').addEventListener('click',function(){
 var t=$('#n-title').value.trim(),b=$('#n-body').value.trim();
 if(!b){toast('Escribe el texto de la nota.');return}
 notes.unshift({t:t,b:b});nSave();nRender();$('#n-title').value='';$('#n-body').value='';
});
$('#n-list').addEventListener('click',function(e){var d=e.target.closest('button[data-del]');if(d){notes.splice(parseInt(d.dataset.del,10),1);nSave();nRender()}});
}
