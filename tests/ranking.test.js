import {describe,it,expect} from 'vitest';
import {compararLista,marcador,ordenarRanking,resumen} from '../src/lib/perfil/ranking.js';
describe('ranking',function(){
  var A=[{topic:'Puntos',n:10,ok:9},{topic:'Sanciones',n:4,ok:1},{topic:'Solo A',n:2,ok:2}];
  var B=[{topic:'Puntos',n:5,ok:3},{topic:'Sanciones',n:4,ok:1},{topic:'Solo B',n:3,ok:0}];
  it('solo temas comunes, con ganador y empate',function(){
    var r=compararLista(A,B,'topic');
    expect(r.map(function(x){return x.key})).toEqual(['Puntos','Sanciones']);
    expect(r[0].win).toBe('a');expect(r[0].a.pct).toBe(90);expect(r[0].b.pct).toBe(60);
    expect(r[1].win).toBe('t');
    expect(marcador(r)).toEqual({a:1,b:0,t:1});
  });
  it('ranking por % y los sin respuestas al final',function(){
    var o=ordenarRanking([{display_name:'c',preguntas:0,aciertos:0},{display_name:'a',preguntas:10,aciertos:5},{display_name:'b',preguntas:2,aciertos:2}]);
    expect(o.map(function(x){return x.display_name})).toEqual(['b','a','c']);
  });
  it('resumen convierte strings numéricos de bigint',function(){
    expect(resumen({preguntas:'10',aciertos:'7',sesiones:'2',seq_total:'4',seq_ok:'3'})).toEqual({preguntas:10,pct:70,sesiones:2,seqPct:75});
    expect(resumen({preguntas:0,aciertos:0,sesiones:0,seq_total:0,seq_ok:0}).pct).toBeNull();
  });
});

import {colorear} from '../src/lib/util.js';
describe('colorear',function(){
  it('resalta palabras completas Rojo y Azul',function(){
    var r=colorear('Rojo derriba a Azul. El azul resiste, rojos no.');
    expect(r).toContain('<span class="cn cr">Rojo</span>');
    expect(r.match(/cn cb/g).length).toBe(2);
    expect(r).not.toContain('>rojos<');
    expect(colorear('Azulejo y Rojizo')).toBe('Azulejo y Rojizo');
  });
});
