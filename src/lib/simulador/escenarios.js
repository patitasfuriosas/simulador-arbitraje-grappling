/* Tipos de combate: plan de secuencias. X e Y son los dos competidores; el tercer valor es la duración D. */
export const SCEN={
 kob:{label:'Rodilla en el estómago y reseteo',plan:[['T2','X',4],['KOB','X'],['PASSKOB','X'],['KOBREP','X']]},
 guardia:{label:'Tirar a guardia y derribos controlados',plan:[['GUARDPULL','X'],['T2REV','Y'],['GUILLSIT','Y'],['SPRAWLSIDE','X']]},
 prorroga:{label:'Empate: ronda extra de 2 minutos',plan:[['T2','X',4],['REV','Y',4]]},
 sup:{label:'Superioridad técnica (15 puntos)',plan:[['T2BACK','X'],['T2MOUNT','X'],['ATK','Y',4],['MOUNT','X']]},
 amon:{label:'Sanciones: cuatro amonestaciones',plan:[['T2','X',4],['ILL','X'],['PAS','X'],['SIT','X'],['FLEE','X']]},
 dq:{label:'Descalificación',plan:[['T2','X',4],[['DQPUNCH','DQEYE'],'X']]},
 sub:{label:'Finalización por sumisión (rendición)',plan:[['T2','X',4],['ATK','X',4],[['SUBRNC','SUBARM','SUBTRI','SUBKIM','SUBKO'],'X']]},
 subrem:{label:'Sumisión yendo por debajo en el marcador',plan:[['T2SIDE','Y'],['ACTIVEGUARD','X'],[['SUBARM','SUBTRI','SUBKIM'],'X']]},
 fin:{label:'Finales anormales: lesión o descalificación',plan:[['T2','X',4],[['INJLEGAL','DQAFTERTAP','DQSLAM'],'X']]},
 sprawl:{label:'Defensa de derribo: sprawl y boca abajo',plan:[['SPRAWL','X'],['SPRAWLSIDE','Y'],['GUARDPULL','X']]},
 pasiv:{label:'Pasividad en todas sus formas',plan:[['PASSTAND','Y'],['T2','X',4],['PASTOP','X'],['FALSESTART','Y'],['PUSHZONE','X']]},
 gripno:{label:'Agarres a la ropa en no-Gi',plan:[['T2','X',4],['GRIPNOGI','Y'],['GRIPREP','Y'],['ACTIVEGUARD','Y']]},
 chl:{label:'Challenge perdido',plan:[['T2','X',4],['CHALLOST','X'],['ATK','X',4]]},
 prog:{label:'Puntos: progresión y combinaciones',plan:[['T2MOUNT','X'],['REVSIDE','Y'],['ATK2','Y'],['T2BACK','X']]},
 block:{label:'Bloqueo y activity time',plan:[['T2','X',4],['BLOCK','Y'],['ATK','X',4]]},
 tramp:{label:'Trampas: casi nada puntúa',plan:[['T2','X',4],['REV','Y',2],['ATK','X',2],['RNC','Y'],['WRIST','X'],['ACTIVEGUARD','Y'],['GRIPNOGI','X'],['ZONE','Y']]},
 espalda:{label:'Guillotinas, espaldas e inversiones desde la montada',plan:[['T2','X',4],[['BACKINV','GUILREV'],'X'],['REVBACK','X'],['BACKESC','Y']]},
 ninos1:{kids:1,label:'Infantil: técnicas no permitidas por edad',plan:[['T2','X',4],[['KNEEBAR','TOEHOLD','CALF','BICEP'],'Y'],['REV','Y',4],['GUILLOUT','X']]},
 ninos2:{kids:1,label:'Infantil: guillotina y llave de pie recta (ahora ilegales)',plan:[['T2','X',4],['FOOTSTR','Y'],['GUILLIN','X']]},
 ninos3:{kids:1,label:'Infantil: trampas de edad',plan:[['T2SIDE','X'],['ATK','Y',4],[['KNEEBAR','CALF'],'X'],['GUILLIN','Y'],['PAS','X']]}
};
/* Escenarios según categoría: los infantiles (U13/U15) solo aparecen en su categoría. */
export function escenariosPara(cat){return Object.entries(SCEN).filter(function(e){return cat==='kids'?true:!e[1].kids})}
export default SCEN;
