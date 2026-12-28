/* Secuencias del combate simulado IBJJF (Rules Book v7.0, nov 2026).
   make(D, ctx) devuelve {txt, aw, to, why}. {A} es quien actúa y {O} el otro.
   aw: [quien ('A' actor, 'O' otro), código del motor]. Los textos solo describen hechos.
   ctx: {cat:'white'|'blue'|'brown'|'kids', nogi:boolean, kids:boolean}.
   from: stand | ground | top | bottom | any. to: stand | A | O | keep (quién queda arriba). */

function legalSub(ctx){
  var l=['un armbar','una kimura','un mata león'];
  if(ctx.cat==='blue'||ctx.cat==='brown')l.push('una llave recta al pie');
  if(ctx.cat==='brown'){l.push('un knee bar');l.push('un toe hold')}
  return l;
}
function illegalSub(ctx){
  if(ctx.cat==='white')return [['una llave recta al pie','art. 6.2.3 N, fila 8: la llave recta al pie está prohibida para blancos (adulto a Master 8)'],['una luxación de muñeca','art. 6.2.3 N, fila 10: la luxación de muñeca está prohibida para blancos']];
  if(ctx.cat==='blue')return [['un knee bar','fila 15: el knee bar está prohibido para azules y morados'],['un heel hook','fila 17: el heel hook está prohibido para azules y morados'],['un toe hold','fila 16: el toe hold está prohibido para azules y morados'],['un calf slicer','fila 14: el calf slicer está prohibido para azules y morados']];
  if(ctx.cat==='kids')return [['una guillotina frontal','fila 4: la guillotina frontal está prohibida en menores de 16'],['una omoplata','fila 5: la omoplata está prohibida en menores de 16'],['un triángulo de brazo (arm triangle)','fila 7: el triángulo de brazo está prohibido en menores de 16'],['una llave recta al pie','fila 8: la llave recta al pie está prohibida en menores de 16']];
  if(ctx.nogi)return [['doblar los dedos de {O} hacia atrás','fila 24: doblar los dedos está prohibido en todas las categorías']];
  return [['un heel hook','fila 17: el heel hook está prohibido para marrones y negros con kimono (en adulto No-Gi sí se permite)'],['una llave que tuerce la rodilla','fila 18: las llaves que tuercen las rodillas están prohibidas para marrones y negros con kimono']];
}
function pick(a){return a[Math.floor(Math.random()*a.length)]}

export var SEQ=[
 {id:'TD',from:'stand',make:function(D){return {
   txt:'De pie, {A} derriba a {O} con un doble pierna. {O} cae de espaldas y {A} queda arriba, dentro de su guardia, controlándolo '+D+' s.'+(D<3?' Entonces {O} se levanta.':''),
   aw:D<3?[['A','ADV']]:[['A','T2']],to:D<3?'stand':'A',
   why:D<3?'Derribo sin 3 s de estabilización: no hay 2 puntos, pero el árbitro da una ventaja por el derribo (art. 5.6.1) cuando ya no puede completarse.':'Derribo con 3 s de control arriba: 2 puntos (art. 4.1).'}}},
 {id:'TDBELLY',from:'stand',make:function(){return {
   txt:'De pie, {A} derriba a {O}, que cae boca abajo a cuatro apoyos. {A} le controla la espalda sin llegar a poner los ganchos y con una rodilla de {O} apoyada en el suelo durante 4 s.',
   aw:[['A','T2']],to:'A',why:'Derribo que deja al rival boca abajo: los 2 puntos se dan cuando se controla la espalda 3 s, sin necesidad de ganchos y con una rodilla del rival en el suelo (art. 4.1.2).'}}},
 {id:'PULLTD',from:'stand',make:function(){return {
   txt:'De pie, {O} empieza a sentarse para tirar de guardia. Cuando ya está en el movimiento, {A}, que no había atacado, lo empuja de lado y se queda arriba 4 s.',
   aw:[],to:'A',why:'Quien inicia el derribo después de que el rival ha iniciado el guard pull no puntúa ni recibe ventaja (art. 4.1.10).'}}},
 {id:'TDBEFOREPULL',from:'stand',make:function(){return {
   txt:'De pie, {A} agarra y derriba a {O} cuando este aún no había empezado a tirar de guardia. {A} queda arriba, dentro de la guardia, 4 s.',
   aw:[['A','T2']],to:'A',why:'Derribo iniciado antes del guard pull: 2 puntos con 3 s de control (art. 4.1.9).'}}},
 {id:'PANTSPULL',from:'stand',make:function(){return {
   txt:'De pie, {A} agarra el pantalón de {O}. {O} tira de guardia, la cierra y se queda colgado en el aire durante 5 s sin que {A} lo haga caer.',
   aw:[],to:'O',why:'Si el rival tira de guardia cerrada y queda suspendido, {A} tiene que hacerlo caer de espaldas, de lado o sentado y estabilizar 3 s para puntuar el derribo (art. 4.1.12, novedad). Aquí no ocurre.'}}},
 {id:'PANTSPULL2',from:'stand',make:function(){return {
   txt:'De pie, {A} agarra el pantalón de {O}. {O} tira de guardia y cierra las piernas. {A} lo baja de espaldas al suelo y queda arriba, dentro de la guardia, 4 s.',
   aw:[['A','T2']],to:'A',why:'Con agarre al pantalón y guard pull, {A} recibe los 2 puntos del derribo si estabiliza 3 s arriba tras hacer caer al rival (art. 4.1.12).'}}},
 {id:'PULLGRIP',from:'stand',make:function(){return {
   txt:'Con un agarre de solapa y manga ya establecido, {A} se sienta y tira de guardia. {O} queda de pie y la pelea sigue en el suelo.',
   aw:[],to:'O',why:'Tirar de guardia con agarre establecido no puntúa ni se penaliza.'}}},
 {id:'SITNOGRIP',from:'stand',make:function(){return {
   txt:'Nada más empezar, {A} se sienta en el suelo sin haber agarrado a {O} y se queda sentado, esperando. El árbitro los levanta y reinician de pie.',
   aw:[['A','SERIOUS']],to:'stand',why:'Sentarse o tirar de guardia sin establecer agarre es falta seria (art. 6.2.2 A).'}}},
 {id:'FLEE',from:'stand',make:function(){return {
   txt:'De pie, {O} avanza y {A} retrocede hasta pisar fuera del tapiz, y lo repite para no entrar al combate. El árbitro los reinicia de pie.',
   aw:[['A','SERIOUS']],to:'stand',why:'Un atleta de pie que sale del tapiz para evitar el combate comete una falta seria (art. 6.2.2 B).'}}},
 {id:'ZONE',from:'stand',make:function(){return {
   txt:'De pie, {A} pisa una vez con un pie la zona de seguridad sin que haya ningún derribo en marcha. El árbitro para y los coloca de pie en el centro.',
   aw:[],to:'stand',why:'Una salida puntual no es una falta: se reinicia de pie en el centro (art. 1.3.6). Solo es falta seria si huye para evitar el combate.'}}},
 {id:'STANDFIGHT',from:'stand',make:function(){return {
   txt:'De pie, {A} y {O} pelean por los agarres durante 12 s, los dos buscando el derribo, sin que ninguno consiga nada.',
   aw:[],to:'stand',why:'Lucha de pie con actividad de los dos: no hay puntos, ventajas ni faltas.'}}},
 {id:'BELTSTALL',from:'stand',make:function(){return {
   txt:'De pie, {A} agarra el cinturón de {O} e impide el derribo. Lo mantiene 22 s sin intentar ningún ataque.',
   aw:[['A','STALL']],to:'stand',why:'Agarrar el cinturón del rival impidiendo el derribo y sin atacar, 20 s, es falta de combatividad (art. 6.2.1).'}}},
 {id:'DOUBLEPULL',from:'stand',make:function(){return {
   txt:'Los dos se sientan a la vez tirando de guardia. Pasan 20 s sin que nadie llegue arriba ni puntúe. El árbitro los para y los reinicia de pie.',
   aw:[['A','STALL'],['O','STALL']],to:'stand',why:'Doble guard pull: tras 20 s sin que nadie llegue arriba ni puntúe, falta de combatividad a los dos y reinicio de pie, aunque haya una sumisión puesta (art. 6.2.1 C, novedad).'}}},
 {id:'JUMPG',from:'stand',make:function(D,ctx){
   var prohibido=ctx.cat==='white'||ctx.cat==='kids';
   return {txt:'De pie, {A} salta con las dos piernas para cerrar la guardia sobre {O}, que está de pie.',
    aw:prohibido?[['O','ENDDQ']]:[],to:'O',
    why:prohibido?'Saltar a guardia cerrada es falta grave en menores de 15 años y en todos los blancos: descalificación en el momento (art. 6.2.3 M, novedad 2027). Gana {O}.':'Saltar a guardia es legal para azules, morados, marrones y negros adultos: no puntúa ni se penaliza.'}}},
 {id:'SLAMTD',from:'stand',make:function(){return {
   txt:'De pie, {A} levanta a {O} del suelo y lo estampa contra la colchoneta.',
   aw:[['O','ENDDQ']],to:'keep',why:'El slam está prohibido en todas las categorías (fila 21): falta grave y descalificación en el momento. Gana {O}.'}}},
 {id:'LAPELLEG',from:'any',gi:1,make:function(){return {
   txt:'{A} agarra la solapa de {O} y envuelve su propia pierna en posición de control. Pasan 22 s sin que {A} intente avanzar de posición ni atacar.',
   aw:[['A','STALL']],to:'keep',why:'Con agarre de solapa o cinturón y pierna envuelta, quien no progresa en 20 s recibe una falta de combatividad aunque no haya intención (art. 6.2.1 G, novedad).'}}},
 {id:'NOGIGRAB',from:'any',nogi:1,make:function(){return {
   txt:'En No-Gi, {A} agarra con la mano el pantalón corto de {O} para sujetarlo.',
   aw:[['A','SERIOUS']],to:'keep',why:'En No-Gi, agarrar la ropa propia o la del rival es falta seria (art. 6.2.2 M).'}}},
 {id:'FINGERS',from:'any',gi:1,make:function(){return {
   txt:'{A} mete los dedos dentro de la manga de {O} para agarrarla.',
   aw:[['A','SERIOUS']],to:'keep',why:'Agarrar el borde de la manga o del pantalón con los dedos por dentro es falta seria, aunque se haga durante un barrido (art. 6.2.2 H).'}}},
 {id:'FOOTFACE',from:'ground',make:function(){return {
   txt:'En el suelo, {A} apoya un pie en la cara de {O} para mantener la distancia.',
   aw:[['A','SERIOUS']],to:'keep',why:'Poner una mano o un pie en la cara del rival es falta seria (art. 6.2.2).'}}},
 {id:'SLIDEOUT',from:'ground',make:function(){return {
   txt:'En el suelo, {A} se desliza fuera del tapiz para evitar el combate. El árbitro los reinicia de pie.',
   aw:[['A','SERIOUS']],to:'stand',why:'Un atleta en el suelo que se escapa del combate deslizándose fuera del tapiz comete una falta seria (art. 6.2.2 D).'}}},
 {id:'STANDUPESC',from:'ground',make:function(){return {
   txt:'En el suelo, {A} se levanta para escapar de {O} y se queda de pie sin volver al combate en el suelo.',
   aw:[['A','SERIOUS']],to:'stand',why:'Levantarse para escapar y no volver al suelo es falta seria (art. 6.2.2 E).'}}},
 {id:'STALLSIDE',from:'top',make:function(){return {
   txt:'{A}, arriba, está en control lateral sobre {O} y se queda 22 s sin intentar pasar a otra posición ni atacar, mientras {O} no se mueve.',
   aw:[['A','STALL']],to:'keep',why:'Quien llega al control lateral o norte-sur y no busca progresar comete falta de combatividad tras 20 s (art. 6.2.1).'}}},
 {id:'CGSTALL',from:'bottom',make:function(){return {
   txt:'{A}, abajo, abraza la espalda de {O} con los brazos y lo mantiene pegado durante 22 s, sin intentar sumisión ni barrido.',
   aw:[['A','STALL']],to:'keep',why:'Quien juega la guardia cerrada y solo abraza al rival sin intención de someter ni puntuar comete falta de combatividad (art. 6.2.1).'}}},
 {id:'PASS',from:'top',make:function(D){return {
   txt:'{A}, arriba, supera las piernas de {O} y llega al control lateral.'+(D<3?' A los '+D+' s {O} recupera la guardia.':' Se mantiene ahí '+D+' s.'),
   aw:D<3?[['A','ADV']]:[['A','PASS']],to:D<3?'keep':'A',
   why:D<3?'Casi consigue el pase pero no se estabiliza 3 s: una ventaja (art. 5.6.2).':'Pase de guardia con 3 s de control lateral: 3 puntos (art. 4.2).'}}},
 {id:'PASSMOUNT',from:'top',make:function(){return {
   txt:'{A}, arriba, pasa la guardia de {O} y sigue sin soltarlo hasta montarlo con las dos rodillas en el suelo. Se mantiene en la montada 4 s, con los dos brazos de {O} libres.',
   aw:[['A','PASS'],['A','MOUNT']],to:'A',why:'Posiciones acumulativas: pase (3) más montada (4), con una sola cuenta de 3 s al final (art. 3.4). Total 7.'}}},
 {id:'MOUNTARMS',from:'top',make:function(){return {
   txt:'{A}, arriba y libre de la guardia, se sienta sobre {O} en montada, pero tiene atrapados los dos brazos de {O} bajo sus piernas. Se mantiene 4 s.',
   aw:[['A','ADV']],to:'keep',why:'Montada con los dos brazos atrapados: solo ventaja (art. 5.6.4).'}}},
 {id:'BACK',from:'ground',make:function(){return {
   txt:'{A} toma la espalda de {O}, con los talones entre sus muslos sin cruzar las piernas y atrapando un brazo. Se mantiene así 4 s.',
   aw:[['A','BACK']],to:'A',why:'Control de espalda con talones entre los muslos, sin cruzar las piernas: 4 puntos con 3 s (art. 4.5).'}}},
 {id:'BACKX',from:'ground',make:function(){return {
   txt:'{A} toma la espalda de {O} pero cruza los pies y se mantiene así 4 s.',
   aw:[['A','ADV']],to:'A',why:'Con las piernas cruzadas (o un figure-four) en la cintura no hay 4 puntos: es una ventaja (art. 5.6.5).'}}},
 {id:'SWEEP',from:'bottom',make:function(D){return {
   txt:'{A}, abajo en guardia, barre a {O} y queda arriba.'+(D<3?' A los '+D+' s {O} recupera la posición de arriba.':' Se mantiene arriba '+D+' s.'),
   aw:D<3?[['A','ADV']]:[['A','SW']],to:D<3?'O':'A',
   why:D<3?'Llegó arriba pero no se estabilizó 3 s: una ventaja (art. 5.6.6).':'Barrido con 3 s de control arriba: 2 puntos (art. 4.6).'}}},
 {id:'KOB',from:'top',make:function(){return {
   txt:'{A}, arriba y libre de la guardia, pone la rodilla sobre el abdomen de {O}, con el otro pie apoyado en el suelo y {O} tumbado de espaldas. Se mantiene así 4 s.',
   aw:[['A','KOB']],to:'keep',why:'Rodilla en el abdomen con 3 s de estabilidad: 2 puntos (art. 4.3).'}}},
 {id:'TDSWEEP',from:'stand',make:function(){return {
   txt:'De pie, {A} derriba a {O} y cae dentro de su guardia. {O} lo barre de inmediato y queda arriba 4 s.',
   aw:[['A','ADV'],['O','SW']],to:'O',why:'Un derribo que acaba en guardia y sufre un barrido inmediato da una ventaja de derribo a quien derriba y 2 puntos de barrido al otro (art. 4.1.7).'}}},
 {id:'SUBATK',from:'ground',make:function(){return {
   txt:'En el suelo, {A} aplica un armbar a {O}. El brazo está extendido y {O} está en peligro real de rendirse, pero consigue escapar.',
   aw:[['A','ADV']],to:'keep',why:'Intento de sumisión con peligro real: una ventaja (art. 5.3).'}}},
 {id:'SUBFAR',from:'ground',make:function(){return {
   txt:'En el suelo, {A} intenta un triángulo, pero {O} tiene el brazo y la cabeza libres y la llave nunca llega a apretar.',
   aw:[],to:'keep',why:'No hay peligro real para {O}: ni ventaja ni puntos (art. 5.3).'}}},
 {id:'SUBWIN',from:'ground',make:function(D,ctx){var s=pick(legalSub(ctx));return {
   txt:'En el suelo, {A} aplica '+s+' a {O}, que golpea dos veces con la mano en el suelo.',
   aw:[['A','ENDSUB']],to:'keep',why:'Doble tap: victoria por sumisión (art. 2.2.1).'}}},
 {id:'ILLSUB',from:'ground',make:function(D,ctx){var s=pick(illegalSub(ctx));return {
   txt:'En el suelo, {A} aplica '+s[0].replace('{O}','{O}')+' a {O}.',
   aw:[['O','ENDDQ']],to:'keep',why:'Técnica prohibida para esta categoría: falta grave y descalificación en el momento. Gana {O}. Referencia: '+s[1]+'.'}}},
 {id:'SUBINT',from:'ground',make:function(){return {
   txt:'En el suelo, {A} tiene un armbar apretado y {O} no puede salir. El combate se interrumpe por un fallo del cronómetro de la mesa. Se reinicia de pie en el centro.',
   aw:[['A','SUBINT']],to:'stand',why:'Si se interrumpe con una sumisión puesta por un motivo que no es de ninguno, se reinicia de pie y se dan 2 puntos a quien somete (art. 1.3.7, novedad).'}}},
 {id:'SUBOUT',from:'ground',make:function(){return {
   txt:'En el suelo, {A} tiene un armbar apretado. {O}, para defenderse, rueda y sale por completo de la zona de seguridad. El árbitro para y reinicia de pie.',
   aw:[['A','SUBINT']],to:'stand',why:'Si el rival sale del tapiz como defensa y es evidente que él inició el movimiento, se dan 2 puntos a quien somete (arts. 1.3.7 y 3.1.1).'}}},
 {id:'SUBFLEE',from:'ground',make:function(){return {
   txt:'En el suelo, {A} aplica un armbar y {O}, para no rendirse, sale deliberadamente fuera del tapiz.',
   aw:[['A','ENDDQ']],to:'keep',why:'Huir deliberadamente del tapiz para no rendirse es falta grave: descalificación. Gana {A} (art. 6.2.3 B).'}}}
];
export default SEQ;
