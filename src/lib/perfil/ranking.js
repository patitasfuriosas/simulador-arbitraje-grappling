/* Comparación entre dos árbitros a partir de agregados {clave,n,ok}. Puro. */

var pct=function(x){return x&&x.n?Math.round(100*x.ok/x.n):null};

/* rows: [{key,a:{n,pct},b:{n,pct},win}] ordenadas por mayor diferencia a favor de A primero no; se ordenan
   por clave para estabilidad salvo que se pida otro orden. Solo entran claves vistas por ambos. */
export function compararLista(A,B,clave){
  var ma={},mb={};
  A.forEach(function(x){ma[x[clave]]=x});B.forEach(function(x){mb[x[clave]]=x});
  var rows=[];
  Object.keys(ma).forEach(function(k){
    if(!mb[k])return;
    var pa=pct(ma[k]),pb=pct(mb[k]);
    rows.push({key:k,a:{n:ma[k].n,pct:pa},b:{n:mb[k].n,pct:pb},win:pa>pb?'a':pb>pa?'b':'t',dif:Math.abs(pa-pb)});
  });
  return rows.sort(function(x,y){return y.dif-x.dif||String(x.key).localeCompare(String(y.key))});
}

export function marcador(rows){
  var m={a:0,b:0,t:0};rows.forEach(function(r){m[r.win]++});return m;
}

/* Ranking: por % de acierto; quien no ha respondido nada va al final. */
export function ordenarRanking(lista){
  var pc=function(x){return x.preguntas?x.aciertos/x.preguntas:-1};
  return lista.slice().sort(function(a,b){return pc(b)-pc(a)||Number(b.preguntas)-Number(a.preguntas)||String(a.display_name).localeCompare(String(b.display_name))});
}

export function resumen(r){
  return {preguntas:Number(r.preguntas)||0,pct:r.preguntas?Math.round(100*Number(r.aciertos)/Number(r.preguntas)):null,
    sesiones:Number(r.sesiones)||0,seqPct:Number(r.seq_total)?Math.round(100*Number(r.seq_ok)/Number(r.seq_total)):null};
}
