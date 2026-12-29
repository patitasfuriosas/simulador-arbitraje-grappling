import {describe,it,expect} from 'vitest';
import {genSim} from '../src/lib/ibjjf/generador.js';
import SCEN from '../src/lib/ibjjf/escenarios.js';
import SEQ from '../src/lib/ibjjf/secuencias.js';
import {result} from '../src/lib/ibjjf/motor.js';
import {clasificar} from '../src/lib/ibjjf/comparar.js';

var CATS=['white','blue','brown','kids'];
describe('generador IBJJF',()=>{
 it('genera combates aleatorios coherentes en todas las categorías',()=>{
  CATS.forEach(function(c){[false,true].forEach(function(n){for(var i=0;i<120;i++){
   var s=genSim(300,'',c,n);
   expect(s.items.length).toBeGreaterThan(2);
   s.items.forEach(function(it){expect(it.text).not.toMatch(/\{[AO]\}/);expect(it.why).not.toMatch(/\{[AO]\}/)});
  }})});
 });
 it('todos los escenarios se generan en todas las categorías y modalidades',()=>{
  Object.keys(SCEN).forEach(function(k){CATS.forEach(function(c){[false,true].forEach(function(n){for(var i=0;i<30;i++){
   var s=genSim(300,k,c,n);expect(s.items.length).toBeGreaterThan(0);
  }})})});
 });
 it('no usa secuencias de kimono en No-Gi ni al revés',()=>{
  for(var i=0;i<150;i++){
   genSim(300,'','blue',true).items.forEach(function(it){var q=SEQ.filter(function(x){return x.id===it.id})[0];expect(q.gi).toBeFalsy()});
   genSim(300,'','blue',false).items.forEach(function(it){var q=SEQ.filter(function(x){return x.id===it.id})[0];expect(q.nogi).toBeFalsy()});
  }
 });
 it('los escenarios de desempate acaban como dicen',()=>{
  for(var i=0;i<30;i++){
   var a=genSim(300,'adv','blue',false);expect(result(a.exp).method).toBe('ADV');
   var p=genSim(300,'pen','blue',false);expect(result(p.exp).method).toBe('PEN');
   var r=genSim(300,'arb','blue',false);expect(result(r.exp).pending).toBe(true);
   var d=genSim(300,'ilegal','white',false);expect(d.exp.end.method).toBe('DQ');
   var f=genSim(300,'faltas','blue',false);expect(f.exp.end.method).toBe('DQ');
   var k=genSim(240,'faltas','kids',false);expect(k.exp.end.method).toBe('DQ');
  }
 });
 it('la comparación puntúa bien una planilla perfecta',()=>{
  var s=genSim(300,'adv','blue',false);
  var ev=[];s.items.forEach(function(it){it.aw.forEach(function(a){ev.push({t:it.t,who:a.who,code:a.code})})});
  var c=clasificar(s.items,ev,null);
  expect(c.bad).toBe(0);expect(c.part).toBe(0);expect(c.ok).toBe(s.items.length);
 });
});

import {separar,totales,porSecuencia} from '../src/lib/perfil/stats.js';
describe('estadísticas IBJJF',()=>{
 it('separa las sesiones por reglamento y modo',()=>{
  var s=[{scenario:'adv',ok:1,part:0,bad:0},{scenario:'real:sup',ok:1,part:0,bad:0},{scenario:'ibjjf:adv',ok:2,part:1,bad:0,results:[{seq:'ib_TD',status:'ok'}]},{scenario:'ibjjf:random',ok:0,part:0,bad:3}];
  var sp=separar(s);
  expect(sp.normal.length).toBe(1);expect(sp.real.length).toBe(1);expect(sp.ibjjf.length).toBe(2);
  expect(totales([],sp.ibjjf).sesiones).toBe(2);expect(porSecuencia(sp.ibjjf)[0].seq).toBe('ib_TD');
 });
});
