import {describe,it,expect} from 'vitest';
import SEQ from '../src/lib/simulador/secuencias.js';
import SCEN from '../src/lib/simulador/escenarios.js';
import {genSim} from '../src/lib/simulador/generador.js';
import {result,score} from '../src/lib/motor.js';
import preguntas from '../src/data/preguntas.json';

// La narración solo describe hechos: no puede revelar la decisión del árbitro.
const LEAK=/árbitro|arbitro|descalific|amonest|punto|puntú|ilegal|pasivid|sanci|penaliz|prohib|\bC\b/i;
const N=100;

function runs(key){return Array.from({length:N},(_,i)=>genSim(i%2?300:240,key))}

describe('generador',()=>{
  it('modo aleatorio: tiempos decrecientes, sin fugas y sin errores',()=>{
    for(const g of runs('')){
      let prev=Infinity;
      for(const it of g.items){
        expect(it.t).toBeLessThan(prev);prev=it.t;
        expect(it.text).not.toMatch(LEAK);
        expect(it.text+it.why).not.toMatch(/undefined|NaN/);
      }
    }
  });
  for(const key of Object.keys(SCEN)){
    it('escenario '+key+': coherente y sin fugas',()=>{
      for(const g of runs(key)){
        let prev=Infinity;
        for(const it of g.items){
          expect(it.t).toBeLessThan(prev);prev=it.t;
          expect(it.text).not.toMatch(LEAK);
        }
        expect(g.exp).toBeTruthy();
      }
    });
  }
  const outcome=(key,fn)=>it('resultado esperado de '+key,()=>{for(const g of runs(key))expect(fn(result(g.exp),g)).toBe(true)});
  outcome('tieval',r=>r&&r.method==='CRIT'&&/técnicas de 3/.test(r.lines.join(' ')));
  outcome('tiec',r=>r&&r.method==='CRIT'&&/menos amonestaciones/.test(r.lines.join(' ')));
  outcome('prorroga',r=>r&&r.pending===true&&!!r.defender);
  outcome('sup',r=>r&&r.method==='SUP'&&r.cls.R+r.cls.B===5);
  outcome('amon',r=>r&&r.method==='AMON');
  outcome('dq',r=>r&&r.method==='DQ');
  outcome('sub',r=>r&&r.method==='SUB');
  outcome('subrem',r=>r&&r.method==='SUB');
  outcome('fin',r=>r&&(r.method==='INJ'||r.method==='DQ'));
  outcome('tramp',r=>r&&r.method==='DEC'&&r.cls.R+r.cls.B===3);
  outcome('sprawl',(r,g)=>{const s=score(g.exp);return r&&r.method==='DEC'&&Math.max(s.R,s.B)===5&&Math.min(s.R,s.B)===2});
  outcome('chl',(r,g)=>{const s=score(g.exp);return r&&r.method==='DEC'&&Math.max(s.R,s.B)===5&&Math.min(s.R,s.B)===0});
  outcome('prog',(r,g)=>{const s=score(g.exp);return r&&r.method==='DEC'&&Math.max(s.R,s.B)===14&&Math.min(s.R,s.B)===7});
  outcome('pasiv',(r,g)=>{const s=score(g.exp);return r&&r.method==='DEC'&&Math.max(s.R,s.B)===3&&Math.min(s.R,s.B)===2});
  outcome('gripno',(r,g)=>{const s=score(g.exp);return r&&r.method==='DEC'&&Math.max(s.R,s.B)===2&&Math.min(s.R,s.B)===1});
  it('toda secuencia tiene identificador único',()=>{
    const ids=SEQ.map(q=>q.id);expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('preguntas',()=>{
  it('tienen estructura válida y sin opciones duplicadas',()=>{
    expect(preguntas.length).toBeGreaterThan(100);
    for(const q of preguntas){
      expect(q.o.length).toBeGreaterThanOrEqual(2);
      expect(q.a).toBeGreaterThanOrEqual(0);expect(q.a).toBeLessThan(q.o.length);
      expect(new Set(q.o).size).toBe(q.o.length);
      expect(q.q&&q.w&&q.r&&q.t).toBeTruthy();
    }
  });
  it('no hay preguntas repetidas',()=>{
    const qs=preguntas.map(q=>q.q);expect(new Set(qs).size).toBe(qs.length);
  });
});

import {clasificar} from '../src/lib/simulador/comparar.js';
import {ACT} from '../src/lib/motor.js';

// Reproduce lo que anotaría un usuario: las acciones esperadas de cada secuencia, en el instante de la secuencia.
const play=g=>g.items.flatMap(it=>it.aw.filter(a=>a.who!=='*').map(a=>({t:it.t,who:a.who,code:a.code})));

describe('clasificación de la comprobación',()=>{
  it('juego perfecto: todo en verde',()=>{
    for(let i=0;i<50;i++){
      const g=genSim(300,'');const r=clasificar(g.items,play(g),null);
      expect(r.bad+r.part).toBe(0);expect(r.ok).toBe(g.items.length);
    }
  });
  it('no anotar nada: rojo donde había que anotar, verde donde no',()=>{
    const g=genSim(300,'tieval');const r=clasificar(g.items,[],null);
    r.rows.forEach((row,i)=>{
      const esperaba=g.items[i].aw.some(a=>a.who!=='*');
      expect(row.st).toBe(esperaba?'bad':'ok');
    });
  });
  it('acierta una acción pero falta otra: amarillo',()=>{
    for(let i=0;i<30;i++){
      const g=genSim(300,'sup');
      const ix=g.items.findIndex(it=>it.aw.filter(a=>a.who!=='*').length>=2);
      if(ix<0)continue;
      const ev=play(g);const quitar=ev.findIndex(e=>e.t===g.items[ix].t);
      ev.splice(quitar,1);
      expect(clasificar(g.items,ev,null).rows[ix].st).toBe('part');
    }
  });
  it('anotar algo cuando no había que anotar nada, o al competidor equivocado: rojo',()=>{
    const g=genSim(300,'tramp');
    const ix=g.items.findIndex(it=>it.aw.length===0);
    const ev=play(g).concat([{t:g.items[ix].t,who:'R',code:'PAS'}]);
    expect(clasificar(g.items,ev,null).rows[ix].st).toBe('bad');
    const g2=genSim(300,'tieval');
    const e2=play(g2).map(e=>({...e,who:e.who==='R'?'B':'R'}));
    expect(clasificar(g2.items,e2,null).bad).toBeGreaterThan(0);
  });
  it('las secuencias posteriores a un final anticipado no cuentan',()=>{
    const g=genSim(300,'dq');
    const r=clasificar(g.items,[],0);
    r.rows.forEach((row,i)=>{if(i>0)expect(row.st).toBe('unseen')});
  });
  it('una sumisión o descalificación anotada con el mismo ganador cuenta como correcta',()=>{
    const g=genSim(300,'sub');
    const r=clasificar(g.items,play(g),null);
    expect(r.bad+r.part).toBe(0);
    expect(ACT.ENDSUB.end).toBe('SUB');
  });
});

describe('activity time en el simulador',()=>{
  it('las secuencias de pasividad por inactividad llevan la marca at y sancionan a quien no reacciona',()=>{
    let vistos=0;
    for(let i=0;i<200;i++){
      const g=genSim(300,'pasiv');
      g.items.filter(it=>it.at).forEach(it=>{vistos++;expect(it.aw.some(a=>a.code==='PAS')).toBe(true)});
    }
    expect(vistos).toBeGreaterThan(0);
  });
  it('la inactividad breve no se sanciona',()=>{
    const q=SEQ.find(x=>x.id==='LULL');
    expect(q.aw).toEqual([]);
    expect(q.txt).not.toMatch(LEAK);
  });
});

describe('bloqueo y activity time en dos pasos',()=>{
  it('BLOCK siempre va seguido de su continuación con el mismo bloqueador',()=>{
    for(let i=0;i<150;i++){
      const g=genSim(300,'block');
      const ib=g.items.findIndex(it=>it.atStart);
      expect(ib).toBeGreaterThanOrEqual(0);
      const next=g.items[ib+1];
      expect(next.atEnd).toBe(true);
      expect(g.items[ib].aw).toEqual([]);
      for(const it of [g.items[ib],next])expect(it.text).not.toMatch(LEAK);
      // el rival del que bloquea es el que recibe el punto si sigue bloqueando
      if(next.aw.length)expect(next.aw[0].code).toBe('PAS');
    }
  });
  it('en modo aleatorio una continuación nunca aparece sin su bloqueo',()=>{
    for(let i=0;i<400;i++){
      const g=genSim(300,'');
      g.items.forEach((it,ix)=>{if(it.atEnd)expect(g.items[ix-1]&&g.items[ix-1].atStart).toBe(true)});
    }
  });
  it('resultado esperado del escenario block',()=>{
    for(let i=0;i<150;i++){
      const g=genSim(300,'block');const r=result(g.exp);const s=score(g.exp);
      expect(r.method).toBe('DEC');
      expect(Math.max(s.R,s.B)).toBe(3);expect([0,1]).toContain(Math.min(s.R,s.B));
    }
  });
});

describe('categoría infantil (U13/U15)',()=>{
  const KIDS=['KNEEBAR','CALF','BICEP','TOEHOLD','GUILLOUT','GUILLIN','FOOTSTR','SUBGUILIN','SUBFOOT'];
  it('las secuencias infantiles solo salen en la categoría infantil y las adultas prohibidas no',()=>{
    for(let i=0;i<150;i++){
      const a=genSim(300,'','adult').items.map(x=>x.id);
      expect(a.some(id=>KIDS.includes(id))).toBe(false);
      const k=genSim(240,'','kids').items.map(x=>x.id);
      expect(k).not.toContain('GUILLSIT');
    }
  });
  it('en infantil aparecen las secuencias propias en modo aleatorio',()=>{
    const vistos=new Set();
    for(let i=0;i<400;i++)genSim(240,'','kids').items.forEach(x=>vistos.add(x.id));
    expect(KIDS.some(id=>vistos.has(id))).toBe(true);
  });
  it('técnica no permitida por edad: 1 amonestación y 1 punto al rival; permitida: 1 punto de ataque',()=>{
    for(const id of ['KNEEBAR','CALF','BICEP','TOEHOLD','GUILLOUT']){
      const q=SEQ.find(s=>s.id===id);expect(q.aw).toEqual([['O','ILL']]);
    }
    for(const id of ['GUILLIN','FOOTSTR']){const q=SEQ.find(s=>s.id===id);expect(q.aw).toEqual([['A','ATK']])}
  });
  for(const key of ['ninos1','ninos2','ninos3'])it('escenario '+key+': juego perfecto en verde y sin fugas',()=>{
    for(let i=0;i<60;i++){
      const g=genSim(240,key,'kids');
      g.items.forEach(x=>expect(x.text).not.toMatch(LEAK));
      const r=clasificar(g.items,play(g),null);
      expect(r.bad+r.part).toBe(0);
    }
  });
  it('ninos1: siempre hay una amonestación por técnica no permitida',()=>{
    for(let i=0;i<60;i++){const g=genSim(240,'ninos1','kids');expect(g.items.some(x=>x.aw.some(a=>a.code==='ILL'))).toBe(true)}
  });
  it('ninos2: acaba por sumisión',()=>{
    for(let i=0;i<60;i++){const g=genSim(240,'ninos2','kids');expect(result(g.exp).method).toBe('SUB')}
  });
});

describe('guillotina, espalda e inversiones',()=>{
  it('escenario espalda: juego perfecto en verde, sin fugas y con inversiones esperadas',()=>{
    for(let i=0;i<80;i++){
      const g=genSim(300,'espalda');
      g.items.forEach(x=>expect(x.text).not.toMatch(LEAK));
      const r=clasificar(g.items,play(g),null);
      expect(r.bad+r.part).toBe(0);
      expect(g.items.some(x=>x.aw.some(a=>a.code==='REV'))).toBe(true);
    }
  });
  it('guillotina desde montada: ataque solo con 3 s o más de peligro',()=>{
    const q=SEQ.find(s=>s.id==='GUILREV');
    expect(q.aw(2).map(a=>a[1])).toEqual(['MOUNT','REV']);
    expect(q.aw(3).map(a=>a[1])).toEqual(['MOUNT','ATK','REV']);
  });
});
