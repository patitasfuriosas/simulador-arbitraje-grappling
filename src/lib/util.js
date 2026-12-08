export const NAMES={R:'Rojo',B:'Azul'};
export const opp=function(w){return w==='R'?'B':'R'};
export const fmt=function(t){t=Math.max(0,Math.ceil(t-1e-9));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')};
export const esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
export function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}

/* Hash estable de 53 bits (cyrb53) en hexadecimal: identifica una pregunta por su texto. */
export function hash53(str){
  var h1=0xdeadbeef,h2=0x41c6ce57;
  for(var i=0;i<str.length;i++){var c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (4294967296*(2097151&h2)+(h1>>>0)).toString(16);
}
export function uuid(){
  if(typeof crypto!=='undefined'&&crypto.randomUUID)return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16)});
}

/* Resalta Rojo/Azul con su color en un texto ya escapado (esc). Solo palabras completas. */
export function colorear(h){
  return String(h).replace(/(^|[^\wÀ-ÿ])(Rojo|Azul|rojo|azul)(?![\wÀ-ÿ])/g,function(m,pre,w){
    return pre+'<span class="cn '+(w.toLowerCase()==='rojo'?'cr':'cb')+'">'+w+'</span>';
  });
}
