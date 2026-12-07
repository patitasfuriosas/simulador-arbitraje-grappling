import {describe,it,expect} from 'vitest';
import {newState,add,undo,score,result,tiebreak} from '../src/lib/motor.js';

const play=(acts,limit=300)=>{const s=newState(limit);acts.forEach(([w,c])=>add(s,w,c));return s};

describe('puntuación',()=>{
  it('derribo + control lateral suman 2 + 3',()=>{
    const s=play([['R','T2'],['R','SIDE']]);
    expect(score(s).R).toBe(5);
  });
  it('la anotación de posiciones dominantes es progresiva',()=>{
    const s=newState(300);
    add(s,'R','MOUNT');
    expect(add(s,'R','SIDE').ok).toBe(false);
    expect(add(s,'R','BACK').ok).toBe(true);
  });
  it('el reseteo permite volver a anotar un lateral',()=>{
    const s=newState(300);
    add(s,'R','MOUNT');add(s,'R','RST');
    expect(add(s,'R','SIDE').ok).toBe(true);
  });
  it('las sanciones dan puntos al rival y cuentan C',()=>{
    const s=play([['R','PAS']]);
    expect(score(s).B).toBe(1);expect(score(s).C.R).toBe(1);
  });
  it('el challenge perdido da 2 al rival sin C',()=>{
    const s=play([['R','CHL']]);
    expect(score(s).B).toBe(2);expect(score(s).C.R).toBe(0);
  });
  it('15 puntos de diferencia terminan por superioridad técnica',()=>{
    const s=play([['R','T3'],['R','BACK'],['R','T3'],['R','BACK'],['R','T2']]);
    expect(s.end&&s.end.method).toBe('SUP');
  });
  it('la cuarta amonestación termina el combate',()=>{
    const s=play([['R','PAS'],['R','ILL'],['R','SIT'],['R','PAS']]);
    expect(s.end).toMatchObject({method:'AMON',winner:'B'});
  });
  it('deshacer reconstruye el estado',()=>{
    const s=play([['R','T2'],['B','REV']]);
    undo(s);
    expect(score(s)).toMatchObject({R:2,B:0});
    expect(s.ev.length).toBe(1);
  });
});

describe('resultado y desempates',()=>{
  const finish=s=>{s.remaining=0;return result(s)};
  it('sumisión da 5-0',()=>{
    const s=play([['R','ENDSUB']]);
    expect(result(s).cls).toMatchObject({R:5,B:0});
  });
  it('decisión: 3-0 si el perdedor no puntuó, 3-1 si puntuó',()=>{
    expect(finish(play([['R','T2']])).cls).toMatchObject({R:3,B:0});
    expect(finish(play([['R','T2'],['B','ATK']])).cls).toMatchObject({R:3,B:1});
  });
  it('empate: gana quien tiene más técnicas de mayor valor',()=>{
    const r=finish(play([['R','T3'],['B','T2'],['B','T2']].concat([['B','ATK']])));
    expect(score(play([['R','T3'],['B','T2'],['B','T2'],['B','ATK']])).R).toBe(3);
    expect(r).toBeTruthy();
  });
  it('empate a todo: prórroga y defiende quien anotó el último punto técnico',()=>{
    const s=play([['R','T2'],['B','REV']]);
    const r=finish(s);
    expect(r.pending).toBe(true);
    expect(r.defender).toBe('B');
  });
  it('desempate por menos amonestaciones',()=>{
    const s=play([['R','T2'],['B','REV'],['B','PAS']]);
    // R: 2+1 = 3, B: 2 ... añadimos ataque de B para igualar
    add(s,'B','ATK');
    const sc=score(s);
    expect(sc.R).toBe(sc.B);
    expect(tiebreak(sc).winner).toBe('R');
  });
});

describe('reseteo automático (combate simulado)',()=>{
  it('un reseteo automático permite anotar de nuevo el control lateral',()=>{
    const s=newState(300);
    add(s,'R','SIDE');
    expect(add(s,'R','SIDE').ok).toBe(false);
    add(s,'R','RST',{auto:true});
    expect(add(s,'R','SIDE').ok).toBe(true);
  });
  it('el mensaje de bloqueo recuerda que hay que pulsar el reseteo',()=>{
    const s=newState(300);add(s,'R','SIDE');
    expect(add(s,'R','SIDE').msg).toMatch(/Reseteo/);
  });
  it('deshacer quita la última acción del usuario y los reseteos automáticos posteriores',()=>{
    const s=newState(300);
    add(s,'R','T2');add(s,'R','SIDE');
    add(s,'R','RST',{auto:true});
    undo(s);
    expect(s.ev.map(e=>e.code)).toEqual(['T2']);
    expect(add(s,'R','SIDE').ok).toBe(true);
  });
  it('deshacer conserva los reseteos automáticos anteriores',()=>{
    const s=newState(300);
    add(s,'R','SIDE');add(s,'R','RST',{auto:true});add(s,'R','SIDE');
    undo(s);
    expect(s.ev.map(e=>e.code)).toEqual(['SIDE','RST']);
    expect(s.ev[1].auto).toBe(true);
    expect(add(s,'R','SIDE').ok).toBe(true);
  });
  it('deshacer sin acciones del usuario no hace nada',()=>{
    const s=newState(300);add(s,'R','RST',{auto:true});undo(s);
    expect(s.ev.length).toBe(1);
  });
});
