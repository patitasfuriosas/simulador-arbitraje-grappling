/* Tipos de combate IBJJF: plan de secuencias. X e Y son los dos competidores; el tercer valor es la duración D en segundos.
   plan puede ser una función de ctx ({cat,nogi,kids}). */
export var SCEN={
 adv:{label:'Empate a puntos: decide la ventaja',plan:[['TD','X',4],['SWEEP','Y',4],['SUBATK','Y']]},
 pen:{label:'Empate a puntos y ventajas: deciden las faltas',plan:[['TD','X',4],['SWEEP','Y',4],['FLEE','X']]},
 arb:{label:'Empate total: decide el árbitro',plan:[['TD','X',4],['SWEEP','Y',4]]},
 prog:{label:'Posiciones acumulativas (pase y montada)',plan:[['TD','X',4],['PASSMOUNT','X'],['SUBATK','Y']]},
 ventajas:{label:'Ventajas: casi puntúa',plan:[['TD','X',4],['BACKX','Y'],['MOUNTARMS','Y'],['PASS','Y',2]]},
 faltas:{label:'Secuencia de faltas hasta la descalificación',plan:function(ctx){
  var l=ctx.kids?[['TD','X',4],['FLEE','X'],['BELTSTALL','X'],['SITNOGRIP','X'],['FLEE','X'],['BELTSTALL','X'],['SITNOGRIP','X']]:[['TD','X',4],['FLEE','X'],['BELTSTALL','X'],['SITNOGRIP','X'],['FLEE','X']];
  return l}},
 ilegal:{label:'Técnica prohibida para la categoría',plan:[['TD','X',4],['ILLSUB','X']]},
 doble:{label:'Doble guard pull y progresión',plan:[['DOUBLEPULL','X'],['TD','Y',4],['PASS','Y']]},
 sub:{label:'Finalización por sumisión',plan:[['TD','X',4],['SUBATK','X'],['SUBWIN','X']]},
 novedades:{label:'Novedades 2027',plan:function(ctx){
  var l=[['JUMPG','X'],['SUBINT','X'],['DOUBLEPULL','Y']];
  if(!ctx.nogi)l.splice(1,0,['LAPELLEG','Y']);
  return l}},
 tramp:{label:'Trampas: casi nada puntúa',plan:[['TDBELLY','X'],['PULLTD','Y'],['SUBFAR','X'],['PANTSPULL','Y']]},
 tdguard:{label:'Derribos, guard pull y agarre al pantalón',plan:[['TDBEFOREPULL','X'],['TDSWEEP','Y'],['PANTSPULL2','X']]}
};
export default SCEN;
