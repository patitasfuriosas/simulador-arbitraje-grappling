/* Tema: Auto (el del sistema) → Oscuro → Claro → Auto. Se recuerda en el navegador. */
var CLAVE='grappling-referee.tema',ORDEN=['auto','dark','light'],ETQ={auto:'Auto',dark:'Oscuro',light:'Claro'};

function actual(){try{var t=localStorage.getItem(CLAVE);return t==='dark'||t==='light'?t:'auto'}catch(e){return 'auto'}}
function aplicar(t){
  var r=document.documentElement;
  if(t==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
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
