import {describe,it,expect} from 'vitest';
import {crearNube} from '../src/lib/perfil/nube.js';
import {crearStore} from '../src/lib/perfil/store.js';

function mem(){var m={};return {getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=v}}}

/* Cliente falso: registra llamadas y devuelve datos de tablas. */
function falso(o){
  o=o||{};var log=[],tablas=o.tablas||{};
  function q(t){
    var op=null,pay=null;
    var b={
      insert:function(x){log.push(['insert',t,x]);return Promise.resolve({error:o.errorEn===t?{message:'rls'}:null})},
      upsert:function(x){log.push(['upsert',t,x]);return Promise.resolve({error:null})},
      update:function(x){op='update';pay=x;log.push(['update',t,x]);return b},
      select:function(){op='select';return b},order:function(){return b},limit:function(){return b},
      eq:function(){return b},
      maybeSingle:function(){return Promise.resolve({data:(tablas[t]||[])[0]||null,error:null})},
      then:function(res){return Promise.resolve(op==='select'?{data:tablas[t]||[],error:null}:{error:null}).then(res)}
    };
    return b;
  }
  return {log:log,c:{
    auth:{getSession:function(){return Promise.resolve({data:{session:o.sinSesion?null:{user:{id:'u1'}}}})},
      signInWithOtp:function(x){log.push(['otp',x]);return Promise.resolve({error:null})},signOut:function(){return Promise.resolve({})}},
    from:q,
    storage:{from:function(){return {upload:function(r,b){log.push(['upload',r]);return Promise.resolve({error:null})},
      remove:function(r){log.push(['remove',r]);return Promise.resolve({})},
      download:function(){return Promise.resolve({data:new Blob(['x'],{type:'image/webp'}),error:null})}}}}
  }};
}
function nube(f,store){return crearNube({store:store,crearCliente:async function(){return f.c},url:'https://x.supabase.co',key:'k',redirect:'https://r/'})}

describe('nube',function(){
  it('sin configurar',async function(){
    var n=crearNube({store:crearStore(mem()),crearCliente:async function(){},url:'',key:''});
    expect(n.configurada()).toBe(false);await expect(n.sincronizar()).rejects.toThrow(/configurado/);
  });
  it('exige sesión',async function(){
    var f=falso({sinSesion:true});await expect(nube(f,crearStore(mem())).sincronizar()).rejects.toThrow(/Inicia sesión/);
  });
  it('envía el enlace mágico con redirect',async function(){
    var f=falso();await nube(f,crearStore(mem())).entrar('a@b.c');
    expect(f.log[0][1].options.emailRedirectTo).toBe('https://r/');
  });
  it('sube pendientes y los marca; un segundo sync no repite',async function(){
    var s=crearStore(mem());s.setNombre('Ana');
    s.registrarRespuesta({key:'k',topic:'T',correct:true,chosen:2});
    s.registrarSesion({scenario:'block',ok:1,part:0,bad:1,results:[{seq:'T2',status:'ok'},{seq:'PAS',status:'bad'}]});
    var f=falso(),n=nube(f,s);
    var r=await n.sincronizar();expect(r.subidas).toBe(2);
    var ins=f.log.filter(function(l){return l[0]==='insert'});
    expect(ins.map(function(l){return l[1]})).toEqual(['quiz_attempts','sim_results']);
    expect(ins[0][2][0].question_key).toBe('k');expect(ins[1][2].length).toBe(2);
    var antes=f.log.length;await n.sincronizar();
    expect(f.log.slice(antes).filter(function(l){return l[0]==='insert'}).length).toBe(0);
  });
  it('si falla, no marca como sincronizado',async function(){
    var s=crearStore(mem());s.registrarRespuesta({key:'k',topic:'T',correct:true});
    await expect(nube(falso({errorEn:'quiz_attempts'}),s).sincronizar()).rejects.toThrow(/Respuestas/);
    expect(s.pendientes().attempts.length).toBe(1);
  });
  it('sube la foto a su carpeta y actualiza avatar_path',async function(){
    var s=crearStore(mem());s.setNombre('Ana');s.setAvatar('data:image/webp;base64,AAAA');
    var f=falso();await nube(f,s).sincronizar();
    expect(f.log.some(function(l){return l[0]==='upload'&&l[1]==='u1/avatar.webp'})).toBe(true);
    expect(f.log.some(function(l){return l[0]==='update'&&l[2].avatar_path==='u1/avatar.webp'})).toBe(true);
    expect(s.perfil().avatarDirty).toBe(false);
  });
  it('dispositivo nuevo: baja historial, nombre y foto',async function(){
    var s=crearStore(mem());
    var f=falso({tablas:{
      quiz_attempts:[{id:7,question_key:'k',topic:'T',correct:false,chosen:1,mode:'practice',created_at:'2026-01-01T10:00:00Z'}],
      sim_sessions:[{id:'s1',scenario:'x',early_stop:false,n_ok:1,n_part:0,n_bad:0,created_at:'2026-01-02T10:00:00Z'}],
      sim_results:[{sequence_id:'T2',status:'ok'}],
      profiles:[{display_name:'Ana',avatar_path:'u1/avatar.webp'}]}});
    var r=await nube(f,s).sincronizar();
    expect(r.bajadas).toBe(2);expect(s.datos().attempts[0].id).toBe('srv-7');
    expect(s.datos().sessions[0].results[0].seq).toBe('T2');
    expect(s.perfil().name).toBe('Ana');expect(s.perfil().avatar).toMatch(/^data:/);
    expect(s.pendientes().attempts.length).toBe(0);
  });
});
