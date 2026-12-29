import {describe,it,expect} from 'vitest';
import {genSim} from '../src/lib/simulador/generador.js';
import {esperado,clasificar,describir,terminado,ajustar,vacio,copia,esReal,PREFIJO} from '../src/lib/simulador/realista.js';
import {separar,totales} from '../src/lib/perfil/stats.js';
import {result} from '../src/lib/motor.js';

function snapsPerfectos(ex,n){var s=[];for(var i=0;i<n;i++)s.push(copia(ex.rows[i].cum));return s}

describe('combate simulado realista',function(){
  it('un usuario perfecto acierta todas las secuencias y el marcador final',function(){
    for(var n=0;n<300;n++){
      var sm=genSim(300,'',n%2?'kids':'adult'),ex=esperado(sm.items,300);
      var cl=clasificar(sm.items,ex,snapsPerfectos(ex,sm.items.length),null);
      expect(cl.bad).toBe(0);expect(cl.part).toBe(0);expect(cl.ok).toBe(sm.items.length);
    }
  });
  it('el marcador esperado final coincide con el del motor',function(){
    for(var n=0;n<200;n++){
      var sm=genSim(300,'',null),ex=esperado(sm.items,300);
      var r=result(sm.exp);
      if(r&&!r.pending&&sm.exp.end&&sm.exp.end.method==='SUP')expect(Math.abs(ex.final.R-ex.final.B)).toBeGreaterThanOrEqual(15);
    }
  });
  it('sin tocar el marcador fallan las secuencias que puntúan y se aprueban las que no',function(){
    var sm=genSim(300,'',null),ex=esperado(sm.items,300),sn=[];
    for(var i=0;i<sm.items.length;i++)sn.push(vacio());
    var cl=clasificar(sm.items,ex,sn,null);
    sm.items.forEach(function(it,i){
      var hay=Object.keys(ex.rows[i].delta).some(function(k){return ex.rows[i].delta[k]!==0});
      expect(cl.rows[i].st).toBe(hay?'bad':'ok');
    });
  });
  it('acertar solo una parte es incompleto y anotar de más es fallo',function(){
    var items=[{t:1,aw:[{who:'R',code:'T2'},{who:'R',code:'REV'}]},{t:2,aw:[]}];
    var ex=esperado(items,300);
    expect(ex.rows[0].delta.R).toBe(4);
    var parcial=[{R:2,B:0,CR:0,CB:0},{R:2,B:0,CR:0,CB:0}];
    expect(clasificar(items,ex,parcial,null).rows[0].st).toBe('bad'); // 2 ≠ 4: cantidad errónea
    var de_mas=[{R:4,B:0,CR:0,CB:0},{R:4,B:1,CR:0,CB:0}];
    var c=clasificar(items,ex,de_mas,null);
    expect(c.rows[0].st).toBe('ok');expect(c.rows[1].st).toBe('bad');
    var sanc=[{aw:[{who:'R',code:'PAS'}],t:1}];
    var e2=esperado(sanc,300);expect(e2.rows[0].delta.CR).toBe(1);expect(e2.rows[0].delta.B).toBe(1);
    var p=clasificar(sanc,e2,[{R:0,B:1,CR:0,CB:0}],null).rows[0];
    expect(p.st).toBe('part');expect(p.miss.join()).toContain('Rojo +1 amonestación');
  });
  it('las secuencias tras el final quedan sin ver',function(){
    var items=[{t:1,aw:[{who:'R',code:'T2'}]},{t:2,aw:[{who:'R',code:'T2'}]}];
    var ex=esperado(items,300),c=clasificar(items,ex,[{R:2,B:0,CR:0,CB:0}],0);
    expect(c.rows[1].st).toBe('unseen');expect(c.ok).toBe(1);
  });
  it('describir, terminado y ajustar',function(){
    expect(describir({R:2,B:0,CR:0,CB:-1})).toEqual(['Rojo +2 puntos','Azul −1 amonestación']);
    expect(terminado({R:15,B:0,CR:0,CB:0})).toBe('SUP');expect(terminado({R:3,B:1,CR:4,CB:0})).toBe('AMO');expect(terminado({R:3,B:1,CR:0,CB:0})).toBe(null);
    var m=vacio();expect(ajustar(m,'R','P',-1)).toBe(false);expect(ajustar(m,'R','P',1)).toBe(true);
    for(var i=0;i<4;i++)ajustar(m,'B','C',1);expect(ajustar(m,'B','C',1)).toBe(false);expect(m).toEqual({R:1,B:0,CR:0,CB:4});
  });
  it('las estadísticas separan los combates realistas',function(){
    expect(esReal(PREFIJO+'random')).toBe(true);expect(esReal('random')).toBe(false);
    var s=[{scenario:'random',ok:3,part:0,bad:1},{scenario:'real:random',ok:1,part:1,bad:2}];
    var sp=separar(s);expect(sp.normal.length).toBe(1);expect(sp.real.length).toBe(1);
    expect(totales([],sp.real).seqPct).toBe(25);
  });
});
