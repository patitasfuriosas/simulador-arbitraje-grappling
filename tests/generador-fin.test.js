import {describe,it,expect} from 'vitest';
import {genSim} from '../src/lib/simulador/generador.js';
import {newState,add} from '../src/lib/motor.js';

describe('generador: el combate termina cuando termina',function(){
  it('nada se espera después de superioridad técnica o fin del combate',function(){
    var cortados=0,notas=0;
    for(var n=0;n<1500;n++){
      var sm=genSim(300,'',n%2?'kids':'adult'),st=newState(300);
      sm.items.forEach(function(it){
        expect(st.end).toBeFalsy();                       // ninguna secuencia empieza con el combate acabado
        it.aw.forEach(function(a){add(st,a.who==='*'?'R':a.who,a.code)});
      });
      if(sm.exp.end)cortados++;
      sm.items.forEach(function(it){if(/ya había terminado/.test(it.why))notas++});
      expect(JSON.stringify(st.ev.map(function(e){return e.code||e.c}))).toBe(JSON.stringify(sm.exp.ev.map(function(e){return e.code||e.c})));
    }
    expect(cortados).toBeGreaterThan(0);expect(notas).toBeGreaterThan(0);
  });
});
