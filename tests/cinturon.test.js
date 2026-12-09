import {describe,it,expect} from 'vitest';
import {normalizar,bandaHtml,fotoHtml,etiqueta,CINTURONES} from '../src/lib/perfil/cinturon.js';
import {crearStore} from '../src/lib/perfil/store.js';
import {crearNube} from '../src/lib/perfil/nube.js';
function mem(){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=v}}}
describe('cinturón',function(){
  it('cinco cinturones BJJ',function(){expect(CINTURONES.map(function(c){return c.id})).toEqual(['white','blue','purple','brown','black'])});
  it('normaliza cinturón y limita a 4 grados',function(){
    expect(normalizar('blue',9)).toEqual({belt:'blue',stripes:4});
    expect(normalizar('blue',-1)).toEqual({belt:'blue',stripes:0});
    expect(normalizar('rosa',2)).toEqual({belt:null,stripes:0});
    expect(normalizar(null,3).stripes).toBe(0);
  });
  it('dibuja tantos grados como se indican; negro con puntera roja',function(){
    expect((bandaHtml('purple',3).match(/class="gr"/g)||[]).length).toBe(3);
    expect(bandaHtml('black',1)).toContain('rojo');expect(bandaHtml('blue',1)).not.toContain('rojo');
    expect(bandaHtml(null,2)).toBe('');
    expect(etiqueta('brown',1)).toBe('Cinturón marrón · 1 grado');expect(etiqueta('brown',4)).toContain('4 grados');
  });
  it('la foto sin graduación no lleva banda ni color',function(){
    var h=fotoHtml('<span>A</span>',null,0,'sm');expect(h).not.toContain('belt');expect(h).not.toContain('svg');
    expect(fotoHtml('<span>A</span>','blue',2,'lg')).toContain('#1f5fbf');
  });
  it('el almacén guarda la graduación y la marca pendiente',function(){
    var s=crearStore(mem());s.setGraduacion('purple',2);
    expect(s.perfil()).toMatchObject({belt:'purple',stripes:2,beltDirty:true});
    s.setGraduacion('x',3);expect(s.perfil().belt).toBeNull();
  });
  it('la sincronización envía belt/stripes solo si cambiaron',async function(){
    var log=[];
    var c={auth:{getSession:async function(){return {data:{session:{user:{id:'u1'}}}}}},
      from:function(t){var b={upsert:function(x){log.push(x);return Promise.resolve({error:null})},update:function(){return b},select:function(){return b},eq:function(){return b},order:function(){return b},limit:function(){return b},
        maybeSingle:function(){return Promise.resolve({data:null,error:null})},then:function(r){return Promise.resolve({data:[],error:null}).then(r)}};return b},
      storage:{from:function(){return {}}}};
    var s=crearStore(mem());s.setNombre('Ana');s.setGraduacion('blue',2);
    var n=crearNube({store:s,crearCliente:async function(){return c},url:'u',key:'k'});
    await n.sincronizar();expect(log[0]).toMatchObject({belt:'blue',stripes:2});
    log.length=0;s.setNombre('Ana B');await n.sincronizar();expect(log[0].belt).toBeUndefined();
  });
});
