import {describe,it,expect} from 'vitest';
import {sector,quesito} from '../src/lib/perfil/graficas.js';

describe('quesitos',function(){
  it('dibuja un sector por cada parte con valor',function(){
    var h=quesito([{v:3,cls:'s-g',label:'A'},{v:1,cls:'s-r',label:'B'},{v:0,cls:'s-a',label:'C'}],{titulo:'T',centro:'75%'});
    expect((h.match(/<path/g)||[]).length).toBe(2);expect(h).toContain('75%');expect(h).toContain('3 · 75%');
  });
  it('una sola parte es un círculo completo y sin datos es un aro vacío',function(){
    expect(quesito([{v:5,cls:'s-g',label:'A'},{v:0,cls:'s-r',label:'B'}]).indexOf('<path')).toBe(-1);
    var v=quesito([{v:0,cls:'s-g',label:'A'}],{centro:'—'});expect(v).toContain('s-n');expect(v).toContain('0</b>');
  });
  it('escapa el texto y usa arco grande para más de media vuelta',function(){
    expect(quesito([{v:1,cls:'s-g',label:'<b>'}],{titulo:'a&b'})).toContain('a&amp;b');
    expect(sector(60,60,54,34,0,4)).toContain('A54 54 0 1 1');
    expect(sector(60,60,54,34,0,1)).toContain('A54 54 0 0 1');
  });
});
