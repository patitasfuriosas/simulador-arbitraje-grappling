/* Tema: Auto (el del sistema) → Oscuro → Claro → Pizarra → Auto. Se recuerda en el navegador.
   «Pizarra» es un estilo opcional (pizarra de entrenador con pestañas de cuaderno y post-its). */
var CLAVE='grappling-referee.tema',ORDEN=['auto','dark','light','pizarra'],ETQ={auto:'Auto',dark:'Oscuro',light:'Claro',pizarra:'Pizarra'};
var FUENTE='https://fonts.googleapis.com/css2?family=Permanent+Marker&display=swap';

function actual(){try{var t=localStorage.getItem(CLAVE);return ORDEN.indexOf(t)>0?t:'auto'}catch(e){return 'auto'}}
function cargarFuente(){
  if(document.getElementById('fuente-pizarra'))return;
  var l=document.createElement('link');l.id='fuente-pizarra';l.rel='stylesheet';l.href=FUENTE;document.head.appendChild(l);
}
function aplicar(t){
  var r=document.documentElement;
  if(t==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
  if(t==='pizarra')cargarFuente();
  var b=document.getElementById('tema');if(b)b.textContent='Tema: '+ETQ[t];
}
export function initTema(){
  aplicar(actual());
  var b=document.getElementById('tema');if(!b)return;
  b.addEventListener('click',function(){
    var t=ORDEN[(ORDEN.indexOf(actual())+1)%ORDEN.length];
    try{if(t==='auto')localStorage.removeItem(CLAVE);else localStorage.setItem(CLAVE,t)}catch(e){}
    aplicar(t);
  });
}
