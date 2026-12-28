import {describe,it,expect} from 'vitest';
import {newState,add,score,result,undo} from '../src/lib/ibjjf/motor.js';

describe('motor IBJJF',()=>{
 it('suma puntos por posición',()=>{
  var s=newState(300);
  add(s,'R','T2');add(s,'R','PASS');add(s,'B','SW');add(s,'B','MOUNT');
  var sc=score(s);expect(sc.R).toBe(5);expect(sc.B).toBe(6);
 });
 it('las ventajas no suman puntos',()=>{
  var s=newState(300);add(s,'R','ADV');var sc=score(s);expect(sc.R).toBe(0);expect(sc.A.R).toBe(1);
 });
 it('secuencia de faltas: marca, ventaja, 2 puntos y descalificación',()=>{
  var s=newState(300);
  add(s,'R','STALL');expect(score(s).A.B).toBe(0);expect(score(s).P.R).toBe(1);
  add(s,'R','SERIOUS');expect(score(s).A.B).toBe(1);expect(score(s).P.R).toBe(2);
  add(s,'R','STALL');expect(score(s).B).toBe(2);expect(score(s).P.R).toBe(3);
  add(s,'R','STALL');expect(s.end).toEqual({method:'DQ',winner:'B'});
  expect(add(s,'R','STALL').ok).toBe(false);
  expect(result(s).title).toBe('Victoria por descalificación');
 });
 it('menores de 15: 4.ª y 5.ª dan 2 puntos y descalifica la 6.ª',()=>{
  var s=newState(240,true);
  for(var i=0;i<3;i++)add(s,'R','STALL');
  expect(score(s).B).toBe(0);expect(score(s).A.B).toBe(0);
  add(s,'R','STALL');expect(score(s).B).toBe(2);expect(s.end).toBe(null);
  add(s,'R','STALL');expect(score(s).B).toBe(4);expect(s.end).toBe(null);
  add(s,'R','STALL');expect(s.end.method).toBe('DQ');
 });
 it('desempate: puntos, ventajas, faltas y decisión del árbitro',()=>{
  var s=newState(300);add(s,'R','T2');add(s,'B','SW');s.remaining=0;
  expect(result(s).pending).toBe(true);
  s.ev=[];s.seq=0;s.pen={R:0,B:0};add(s,'R','T2');add(s,'B','SW');add(s,'B','ADV');s.remaining=0;
  var r=result(s);expect(r.method).toBe('ADV');expect(r.winner).toBe('B');
  s=newState(300);add(s,'R','T2');add(s,'B','SW');add(s,'R','STALL');s.remaining=0;
  r=result(s);expect(r.method).toBe('PEN');expect(r.winner).toBe('B');
  s=newState(300);add(s,'R','T2');add(s,'B','SW');s.remaining=0;
  expect(add(s,'R','ENDREF').ok).toBe(true);expect(result(s).title).toBe('Victoria por decisión arbitral');
 });
 it('no hay decisión arbitral mientras corre el tiempo',()=>{
  var s=newState(300);expect(add(s,'R','ENDREF').ok).toBe(false);
 });
 it('gana por sumisión y deshacer reconstruye las faltas',()=>{
  var s=newState(300);add(s,'R','STALL');add(s,'R','STALL');undo(s);
  expect(s.pen.R).toBe(1);expect(score(s).A.B).toBe(0);
  add(s,'B','ENDSUB');expect(result(s).winner).toBe('B');
 });
});
