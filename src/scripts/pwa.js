/* Instalar como app: Android/Chrome usa el aviso del navegador; iOS no lo tiene y se explica el paso manual. */
import {toast} from '../lib/dom.js';

function instalada(){return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function esIOS(){return /iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}

export function initPwa(){
  var b=document.getElementById('instalar');if(!b||instalada())return;
  var evento=null;
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();evento=e;b.hidden=false});
  window.addEventListener('appinstalled',function(){b.hidden=true;evento=null});
  if(esIOS())b.hidden=false;
  b.addEventListener('click',function(){
    if(evento){evento.prompt();evento.userChoice.finally(function(){evento=null;b.hidden=true});return}
    if(esIOS())toast('En iPhone/iPad: toca Compartir (cuadrado con flecha) y elige «Añadir a pantalla de inicio».');
  });
}
