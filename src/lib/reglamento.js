/* Reglamento activo de la app: 'feloda' (FELODA/UWW) o 'ibjjf'. Se recuerda en el navegador. */
var CLAVE='grappling-referee.reglamento';
export var REGLAMENTOS={
  feloda:{nombre:'FELODA / UWW',sub:'Reglamento nacional FELODA/UWW, noviembre 2025. Grappling y Grappling-Gi.'},
  ibjjf:{nombre:'IBJJF',sub:'Reglamento IBJJF v7.0 (noviembre 2026) con las novedades de enero de 2027. Gi y No-Gi.'}
};
export function reglamento(){try{return localStorage.getItem(CLAVE)==='ibjjf'?'ibjjf':'feloda'}catch(e){return 'feloda'}}
export function aplicarReglamento(r){
  document.documentElement.setAttribute('data-reg',r);
  var sel=document.getElementById('reglamento');if(sel&&sel.value!==r)sel.value=r;
  var sub=document.getElementById('sub');if(sub)sub.textContent=REGLAMENTOS[r].sub;
}
export function fijarReglamento(r){
  if(!REGLAMENTOS[r])r='feloda';
  try{localStorage.setItem(CLAVE,r)}catch(e){}
  aplicarReglamento(r);
  window.dispatchEvent(new CustomEvent('reglamento',{detail:r}));
}
export function initReglamento(){
  aplicarReglamento(reglamento());
  var sel=document.getElementById('reglamento');
  if(sel)sel.addEventListener('change',function(){fijarReglamento(sel.value)});
}
