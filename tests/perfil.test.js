import {describe,it,expect} from 'vitest';
import {totales,porTema,temasDebiles,porPregunta,seleccionRepaso,porSecuencia,racha} from '../src/lib/perfil/stats.js';
import {crearStore,CLAVE} from '../src/lib/perfil/store.js';
import {hash53} from '../src/lib/util.js';

function mem(){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=v},_m:m}}
var A=function(key,topic,correct,at){return {id:key+at,key:key,topic:topic,correct:correct,at:at}};

describe('stats',function(){
  var at=[A('a','Puntos',true,1),A('b','Puntos',false,2),A('c','Puntos',false,3),A('d','Sanciones',true,4),A('e','Sanciones',true,5),A('f','Sanciones',true,6)];
  it('totales',function(){
    var t=totales(at,[{ok:2,part:1,bad:1},{ok:2,part:0,bad:0}]);
    expect(t.preguntas).toBe(6);expect(t.aciertos).toBe(4);expect(t.pct).toBe(67);
    expect(t.sesiones).toBe(2);expect(t.seqPct).toBe(67);
    expect(totales([],[]).pct).toBeNull();
  });
  it('por tema, peor primero',function(){
    var r=porTema(at);expect(r[0].topic).toBe('Puntos');expect(r[0].pct).toBe(33);expect(r[1].pct).toBe(100);
  });
  it('temas débiles exigen mínimo y excluyen 100%',function(){
    expect(temasDebiles(at,3,3).map(function(t){return t.topic})).toEqual(['Puntos']);
    expect(temasDebiles(at,3,4)).toEqual([]);
  });
  it('la última respuesta manda',function(){
    var s=porPregunta([A('a','T',false,1),A('a','T',true,2),A('b','T',true,1),A('b','T',false,2)]);
    expect(s.a.last).toBe(true);expect(s.b.last).toBe(false);expect(s.a.n).toBe(2);
  });
  it('repaso: falladas primero y luego no vistas de temas débiles',function(){
    var Q=[{q:'a',t:'Puntos'},{q:'b',t:'Puntos'},{q:'c',t:'Puntos'},{q:'x',t:'Puntos'},{q:'d',t:'Sanciones'}];
    var k=function(q){return q.q};
    var r=seleccionRepaso(Q,k,at,10,function(){return 0});
    var ks=r.map(k);
    expect(ks).toContain('b');expect(ks).toContain('c');expect(ks).not.toContain('a');
    expect(ks).toContain('x');expect(ks).not.toContain('d');
    expect(ks.indexOf('x')).toBeGreaterThan(ks.indexOf('c'));
    expect(seleccionRepaso(Q,k,at,1,Math.random).length).toBe(1);
  });
  it('por secuencia',function(){
    var r=porSecuencia([{results:[{seq:'T2',status:'ok'},{seq:'PAS',status:'bad'}]},{results:[{seq:'PAS',status:'part'}]}]);
    expect(r[0].seq).toBe('PAS');expect(r[0].n).toBe(2);expect(r[0].pct).toBe(0);expect(r[1].pct).toBe(100);
  });
  it('racha',function(){
    var d=function(n){return Date.UTC(2026,0,10-n,12)};
    expect(racha([{at:d(0)},{at:d(1)},{at:d(2)},{at:d(4)}],d(0))).toBe(3);
    expect(racha([{at:d(1)}],d(0))).toBe(1);
    expect(racha([{at:d(3)}],d(0))).toBe(0);
  });
});

describe('store',function(){
  it('persiste y recarga',function(){
    var m=mem(),s=crearStore(m);
    s.setNombre('  Ana  ');s.registrarRespuesta({key:'k',topic:'T',correct:true,chosen:1});
    var s2=crearStore(m);
    expect(s2.perfil().name).toBe('Ana');expect(s2.datos().attempts.length).toBe(1);
    expect(s2.pendientes().attempts.length).toBe(1);
  });
  it('marca sincronizados',function(){
    var s=crearStore(mem());s.registrarRespuesta({key:'k',topic:'T',correct:true});
    var ses=s.registrarSesion({scenario:'x',ok:1,part:0,bad:0,results:[{seq:'T2',status:'ok'}]});
    var p=s.pendientes();s.marcarSincronizado([p.attempts[0].id,ses.id]);
    expect(s.pendientes().attempts.length+s.pendientes().sessions.length).toBe(0);
  });
  it('datos corruptos o de otra versión no rompen',function(){
    var m=mem();m.setItem(CLAVE,'{no json');expect(crearStore(m).datos().attempts).toEqual([]);
    m.setItem(CLAVE,JSON.stringify({v:9}));expect(crearStore(m).datos().sessions).toEqual([]);
  });
  it('exportar/importar fusiona sin duplicar y deja lo nuevo pendiente',function(){
    var a=crearStore(mem());a.setNombre('Ana');a.registrarRespuesta({key:'k',topic:'T',correct:true});
    var txt=a.exportar();
    var b=crearStore(mem());
    expect(b.importar(txt).nuevos).toBe(1);expect(b.importar(txt).nuevos).toBe(0);
    expect(b.datos().attempts.length).toBe(1);expect(b.pendientes().attempts.length).toBe(1);
    expect(b.perfil().name).toBe('Ana');
    expect(b.importar('xx').ok).toBe(false);expect(b.importar('{"v":2}').ok).toBe(false);
  });
  it('fusionar desde la nube no duplica y llega sincronizado',function(){
    var s=crearStore(mem());
    s.fusionar([{id:'1',key:'k',topic:'T',correct:true,at:1}],[]);s.fusionar([{id:'1',key:'k',topic:'T',correct:true,at:1}],[]);
    expect(s.datos().attempts.length).toBe(1);expect(s.pendientes().attempts.length).toBe(0);
  });
  it('borrar vacía y avatar se guarda',function(){
    var s=crearStore(mem());s.setAvatar('data:image/webp;base64,AAA');expect(s.perfil().avatarDirty).toBe(true);
    s.borrar();expect(s.perfil().avatar).toBeNull();
  });
  it('los datos locales se vinculan a una cuenta y no pasan a otra',function(){
    var m=mem(),s=crearStore(m);
    s.registrarRespuesta({key:'k',topic:'T',correct:true});s.setNombre('Ana');
    expect(s.asignarUsuario('A').reiniciado).toBe(false);          // la primera cuenta se queda con lo anónimo
    expect(s.datos().attempts.length).toBe(1);
    expect(crearStore(m).propietario()).toBe('A');                 // persiste
    expect(s.asignarUsuario('A').reiniciado).toBe(false);          // misma cuenta: se conserva
    expect(s.asignarUsuario('B').reiniciado).toBe(true);           // otra cuenta: se descarta
    expect(s.datos().attempts.length).toBe(0);expect(s.perfil().name).toBe('');
    expect(s.pendientes().attempts.length).toBe(0);expect(s.propietario()).toBe('B');
  });
  it('hash53 es estable y distingue',function(){
    expect(hash53('hola')).toBe(hash53('hola'));expect(hash53('hola')).not.toBe(hash53('hola.'));
  });
});
