import {describe,it,expect} from 'vitest';
import {nuevaAlegacion,crearBuzon,vaciarBuzon,contar,sinVer,filtrarAdmin,contextoFila} from '../src/lib/perfil/alegaciones.js';
import {crearNube} from '../src/lib/perfil/nube.js';
import {crearStore} from '../src/lib/perfil/store.js';

function mem(){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=v}}}
var base={tipo:'queja',sequence_id:'T3FAST',situacion:'Rojo derriba…',solucion:'3 + 2',mi_respuesta:'Anotaste: 1',comentario:'  Creo que solo es 1 de ataque  '};

describe('alegaciones: validación',function(){
  it('normaliza y crea id',function(){
    var r=nuevaAlegacion(base);expect(r.ok).toBe(true);
    expect(r.alegacion.comentario).toBe('Creo que solo es 1 de ataque');
    expect(r.alegacion.id).toMatch(/^[0-9a-f-]{36}$/);expect(r.alegacion.tipo).toBe('queja');
  });
  it('tipo desconocido es duda',function(){expect(nuevaAlegacion(Object.assign({},base,{tipo:'x'})).alegacion.tipo).toBe('duda')});
  it('exige comentario y situación',function(){
    expect(nuevaAlegacion(Object.assign({},base,{comentario:'   '})).ok).toBe(false);
    expect(nuevaAlegacion(Object.assign({},base,{situacion:''})).ok).toBe(false);
  });
  it('recorta textos largos',function(){
    var r=nuevaAlegacion(Object.assign({},base,{comentario:'a'.repeat(5000),situacion:'b'.repeat(5000)}));
    expect(r.alegacion.comentario.length).toBeLessThanOrEqual(1000);expect(r.alegacion.situacion.length).toBeLessThanOrEqual(800);
  });
  it('contextoFila arma el contexto',function(){
    var c=contextoFila({id:'S1',text:'Texto',why:'Porque'},{done:[1],miss:[1,2],extra:[]},'Rojo: Derribo');
    expect(c.sequence_id).toBe('S1');expect(c.solucion).toContain('Rojo: Derribo');expect(c.mi_respuesta).toContain('Te faltó: 2');
  });
});

describe('alegaciones: buzón',function(){
  it('guarda, no duplica y quita',function(){
    var b=crearBuzon(mem());var a=nuevaAlegacion(base).alegacion;
    b.añadir(a);b.añadir(a);expect(b.lista().length).toBe(1);b.quitar(a.id);expect(b.vacio()).toBe(true);
  });
  it('tolera datos corruptos',function(){var s=mem();s.setItem('k','{no json');expect(crearBuzon(s,'k').lista()).toEqual([])});
  it('vaciar: envía lo posible y deja el resto si falla',async function(){
    var b=crearBuzon(mem());var a1=nuevaAlegacion(base).alegacion,a2=nuevaAlegacion(base).alegacion,a3=nuevaAlegacion(base).alegacion;
    b.añadir(a1);b.añadir(a2);b.añadir(a3);var n=0;
    var r=await vaciarBuzon(b,async function(){if(++n===2)throw new Error('sin red')});
    expect(r.enviadas).toBe(1);expect(r.fallidas).toBe(2);expect(r.error).toBe('sin red');expect(b.lista().map(function(x){return x.id})).toEqual([a2.id,a3.id]);
  });
});

describe('alegaciones: listas',function(){
  var l=[{id:'1',estado:'pendiente'},{id:'2',estado:'contestada'},{id:'3',estado:'contestada'}];
  it('cuenta',function(){expect(contar(l)).toEqual({pendientes:1,contestadas:2,total:3})});
  it('sin ver',function(){expect(sinVer(l,['2']).map(function(x){return x.id})).toEqual(['3'])});
  it('filtra admin',function(){
    expect(filtrarAdmin(l,'pendientes').length).toBe(1);expect(filtrarAdmin(l,'contestadas').length).toBe(2);expect(filtrarAdmin(l,'todas').length).toBe(3);
  });
});

function cliente(o){
  o=o||{};var log=[];
  function q(t){
    var b={
      upsert:function(x,opt){log.push(['upsert',t,x,opt]);return Promise.resolve({error:o.errorEnvio?{message:'rls'}:null})},
      select:function(){log.push(['select',t]);return b},
      order:function(){return Promise.resolve({data:o.filas||[],error:null})},
      delete:function(){log.push(['delete',t]);return b},
      eq:function(c,v){log.push(['eq',c,v]);return Promise.resolve({error:null})}
    };return b;
  }
  return {log:log,c:{
    auth:{getSession:function(){return Promise.resolve({data:{session:o.sinSesion?null:{user:{id:'u1'}}}})}},
    from:q,
    rpc:function(n,a){log.push(['rpc',n,a]);if(o.rpcError)return Promise.resolve({error:{message:'no'}});
      return Promise.resolve({data:n==='es_admin'?!!o.admin:(o.filas||[]),error:null})}
  }};
}
function nube(f){return crearNube({store:crearStore(mem()),crearCliente:async function(){return f.c},url:'https://x.supabase.co',key:'k',redirect:'/'})}

describe('nube: alegaciones',function(){
  it('envía con upsert idempotente',async function(){
    var f=cliente(),a=nuevaAlegacion(base).alegacion;await nube(f).enviarAlegacion(a);
    var u=f.log.find(function(x){return x[0]==='upsert'});expect(u[1]).toBe('alegaciones');expect(u[2].id).toBe(a.id);expect(u[3].ignoreDuplicates).toBe(true);
    expect(u[2].user_id).toBeUndefined();expect(u[2].estado).toBeUndefined();   // el servidor fija usuario y estado
  });
  it('exige sesión',async function(){await expect(nube(cliente({sinSesion:true})).enviarAlegacion(nuevaAlegacion(base).alegacion)).rejects.toThrow(/iniciar sesión/)});
  it('propaga el error del servidor',async function(){await expect(nube(cliente({errorEnvio:1})).enviarAlegacion(nuevaAlegacion(base).alegacion)).rejects.toThrow(/Alegación: rls/)});
  it('lista, retira, admin y responde',async function(){
    var f=cliente({filas:[{id:'x'}],admin:true}),n=nube(f);
    expect((await n.misAlegaciones()).length).toBe(1);
    await n.retirarAlegacion('x');expect(f.log).toContainEqual(['eq','id','x']);
    expect(await n.esAdmin()).toBe(true);expect((await n.alegacionesAdmin()).length).toBe(1);
    await n.responderAlegacion('x','ok');expect(f.log).toContainEqual(['rpc','responder_alegacion',{p_id:'x',p_respuesta:'ok'}]);
  });
  it('esAdmin devuelve false si falla o no es admin',async function(){
    expect(await nube(cliente({rpcError:1})).esAdmin()).toBe(false);expect(await nube(cliente({admin:false})).esAdmin()).toBe(false);
  });
});
