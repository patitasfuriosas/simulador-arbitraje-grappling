/* Sincronización opcional con Supabase (esquema `trainer`). Local primero: si no hay
   cuenta o no hay red, todo sigue funcionando y se sube más tarde.
   `crearCliente` se inyecta para poder probarlo sin red. */

export var AVATAR_BUCKET='avatars';
var LOTE=200;

export function crearNube(opts){
  var store=opts.store,crearCliente=opts.crearCliente,url=opts.url,key=opts.key,redirect=opts.redirect;
  var cli=null;

  async function cliente(){
    if(!url||!key)throw new Error('Supabase no está configurado.');
    if(!cli)cli=await crearCliente(url,key);
    return cli;
  }
  function fallo(error,donde){if(error)throw new Error(donde+': '+(error.message||error))}

  return {
    configurada:function(){return !!(url&&key)},
    pendiente:function(){var d=store.pendientes(),p=store.perfil();return d.attempts.length+d.sessions.length>0||p.nameDirty||p.avatarDirty},
    async usuario(){
      var c=await cliente();var r=await c.auth.getSession();
      return r.data&&r.data.session?r.data.session.user:null;
    },
    /* Alta con email y contraseña. El consentimiento viaja en los metadatos y el servidor
       lo registra (fecha y versión) al crear el perfil. */
    async registrar(email,password,versionConsentimiento){
      if(!versionConsentimiento)throw new Error('Debes aceptar que tus datos de rendimiento sean visibles.');
      var c=await cliente();
      var r=await c.auth.signUp({email:email,password:password,options:{data:{consent_version:versionConsentimiento},emailRedirectTo:redirect}});
      fallo(r.error,'Registro');
      return {confirmar:!(r.data&&r.data.session)};
    },
    async entrar(email,password){
      var c=await cliente();
      var r=await c.auth.signInWithPassword({email:email,password:password});
      fallo(r.error,'Inicio de sesión');return true;
    },
    /* Entrada con Google (OAuth): redirige a Google y vuelve a esta página con la sesión. */
    async entrarGoogle(){
      var c=await cliente();
      var r=await c.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect,queryParams:{prompt:'select_account'}}});
      fallo(r.error,'Google');return true;
    },
    async recuperar(email){
      var c=await cliente();
      var r=await c.auth.resetPasswordForEmail(email,{redirectTo:redirect});
      fallo(r.error,'Recuperación');return true;
    },
    /* ---- Visibilidad y Ranking (migración 3) ---- */
    async consentido(){
      var c=await cliente(),u=await this.usuario();if(!u)return false;
      var r=await c.from('profiles').select('consent_at').eq('user_id',u.id).maybeSingle();
      fallo(r.error,'Consentimiento');return !!(r.data&&r.data.consent_at);
    },
    async aceptarConsentimiento(version){var c=await cliente();var r=await c.rpc('aceptar_consentimiento',{version:version});fallo(r.error,'Consentimiento');return true},
    async retirarConsentimiento(){var c=await cliente();var r=await c.rpc('retirar_consentimiento');fallo(r.error,'Consentimiento');return true},
    async ranking(){var c=await cliente();var r=await c.rpc('ranking');fallo(r.error,'Ranking');return r.data||[]},
    async detalle(uid){
      var c=await cliente();
      var t=await c.rpc('versus_temas',{uid:uid});fallo(t.error,'Comparación');
      var q=await c.rpc('versus_secuencias',{uid:uid});fallo(q.error,'Comparación');
      var num=function(x){return {n:Number(x.n),ok:Number(x.ok)}};
      return {temas:(t.data||[]).map(function(x){return Object.assign({topic:x.topic},num(x))}),
              secuencias:(q.data||[]).map(function(x){return Object.assign({sequence_id:x.sequence_id},num(x))})};
    },
    /* ---- Alegaciones (quejas y dudas) ---- */
    async enviarAlegacion(a){
      var c=await cliente();var u=await this.usuario();
      if(!u)throw new Error('Necesitas iniciar sesión para enviar alegaciones.');
      var r=await c.from('alegaciones').upsert({id:a.id,tipo:a.tipo,sequence_id:a.sequence_id,situacion:a.situacion,solucion:a.solucion,mi_respuesta:a.mi_respuesta,comentario:a.comentario},{onConflict:'id',ignoreDuplicates:true});
      fallo(r.error,'Alegación');return true;
    },
    async misAlegaciones(){
      var c=await cliente();var r=await c.from('alegaciones').select('*').order('created_at',{ascending:false});
      fallo(r.error,'Alegaciones');return r.data||[];
    },
    async retirarAlegacion(id){var c=await cliente();var r=await c.from('alegaciones').delete().eq('id',id);fallo(r.error,'Alegación');return true},
    async esAdmin(){var c=await cliente();var r=await c.rpc('es_admin');if(r.error)return false;return r.data===true},
    async alegacionesAdmin(){var c=await cliente();var r=await c.rpc('alegaciones_admin');fallo(r.error,'Alegaciones');return r.data||[]},
    async responderAlegacion(id,texto){var c=await cliente();var r=await c.rpc('responder_alegacion',{p_id:id,p_respuesta:texto});fallo(r.error,'Respuesta');return true},
    async foto(ruta){
      if(!ruta)return null;
      var c=await cliente();var d=await c.storage.from(AVATAR_BUCKET).download(ruta);
      return d.error||!d.data?null:await blobADataUrl(d.data);
    },
    /* Avisa cuando cambia la sesión (entrada desde otra pestaña, caducidad, cierre). */
    async escuchar(cb){var c=await cliente();c.auth.onAuthStateChange(function(ev,ses){cb(ev,ses)})},
    async salir(){var c=await cliente();await c.auth.signOut();return true},

    /* Sube lo pendiente y baja lo que hayan guardado otros dispositivos. */
    async sincronizar(){
      var c=await cliente(),u=await this.usuario();
      if(!u)throw new Error('Inicia sesión para sincronizar.');
      var res={subidas:0,bajadas:0,avatar:null};
      var p=store.perfil(),T=function(t){return c.from(t)};

      /* 1) perfil */
      var nombre=p.name||'Entrenador';
      if(p.nameDirty||p.avatarDirty||p.beltDirty){
        var fila={user_id:u.id,display_name:nombre};
        if(p.beltDirty){fila.belt=p.belt;fila.stripes=p.stripes}
        var r=await T('profiles').upsert(fila,{onConflict:'user_id'});
        fallo(r.error,'Perfil');
        p.nameDirty=false;p.beltDirty=false;
      }
      if(p.avatarDirty){
        var ruta=u.id+'/avatar.webp';
        if(p.avatar){
          var blob=await (await fetch(p.avatar)).blob();
          var up=await c.storage.from(AVATAR_BUCKET).upload(ruta,blob,{upsert:true,contentType:blob.type||'image/webp'});
          fallo(up.error,'Foto');
          var ur=await T('profiles').update({avatar_path:ruta}).eq('user_id',u.id);fallo(ur.error,'Foto');
        }else{
          await c.storage.from(AVATAR_BUCKET).remove([ruta]);
          var ur2=await T('profiles').update({avatar_path:null}).eq('user_id',u.id);fallo(ur2.error,'Foto');
        }
        p.avatarDirty=false;
      }
      store.guardarPerfil&&store.guardarPerfil();

      /* 2) respuestas pendientes (id lo asigna el servidor: se marca tras confirmar) */
      var pend=store.pendientes();
      for(var i=0;i<pend.attempts.length;i+=LOTE){
        var lote=pend.attempts.slice(i,i+LOTE);
        var ra=await T('quiz_attempts').insert(lote.map(function(a){
          return {question_key:a.key,topic:a.topic,correct:a.correct,chosen:a.chosen==null?null:a.chosen,mode:a.mode||'practice',created_at:new Date(a.at).toISOString()};
        }));
        fallo(ra.error,'Respuestas');
        store.marcarSincronizado(lote.map(function(a){return a.id}));res.subidas+=lote.length;
      }
      /* 3) sesiones del simulador */
      for(var j=0;j<pend.sessions.length;j++){
        var s=pend.sessions[j];
        var rs=await T('sim_sessions').upsert({id:s.id,scenario:s.scenario||'random',early_stop:!!s.early,n_ok:s.ok,n_part:s.part,n_bad:s.bad,created_at:new Date(s.at).toISOString()},{onConflict:'id'});
        fallo(rs.error,'Sesión');
        if(s.results&&s.results.length){
          var rr=await T('sim_results').insert(s.results.map(function(x){return {session_id:s.id,sequence_id:x.seq,status:x.status}}));
          fallo(rr.error,'Resultados');
        }
        store.marcarSincronizado([s.id]);res.subidas++;
      }

      /* 4) bajar siempre lo de la nube (otros dispositivos); fusionar descarta lo que ya está aquí */
      var d=store.datos();
      var ga=await T('quiz_attempts').select('id,question_key,topic,correct,chosen,mode,created_at').order('created_at',{ascending:false}).limit(2000);
      fallo(ga.error,'Descarga');
      var at=(ga.data||[]).map(function(a){return {id:'srv-'+a.id,key:a.question_key,topic:a.topic,correct:a.correct,chosen:a.chosen,mode:a.mode,at:Date.parse(a.created_at)}});
      var gs=await T('sim_sessions').select('id,scenario,early_stop,n_ok,n_part,n_bad,created_at').order('created_at',{ascending:false}).limit(500);
      fallo(gs.error,'Descarga');
      var locales={};d.sessions.forEach(function(x){locales[x.id]=1});
      var ses=[];
      for(var k=0;k<(gs.data||[]).length;k++){
        var g=gs.data[k];
        if(locales[g.id])continue;
        var gr=await T('sim_results').select('sequence_id,status').eq('session_id',g.id);fallo(gr.error,'Descarga');
        ses.push({id:g.id,scenario:g.scenario,early:g.early_stop,ok:g.n_ok,part:g.n_part,bad:g.n_bad,at:Date.parse(g.created_at),
          results:(gr.data||[]).map(function(x){return {seq:x.sequence_id,status:x.status}})});
      }
      var antes=store.datos().attempts.length+store.datos().sessions.length;
      store.fusionar(at,ses);
      res.bajadas=store.datos().attempts.length+store.datos().sessions.length-antes;
      /* 5) perfil remoto (nombre y foto) si aquí está vacío */
      var pr=await T('profiles').select('*').eq('user_id',u.id).maybeSingle();
      fallo(pr.error,'Perfil');
      if(pr.data){
        if(!p.belt&&pr.data.belt){p.belt=pr.data.belt;p.stripes=pr.data.stripes|0}
        if(!p.name&&pr.data.display_name){store.setNombre(pr.data.display_name);p.nameDirty=false}
        if(!p.avatar&&pr.data.avatar_path){
          var dl=await c.storage.from(AVATAR_BUCKET).download(pr.data.avatar_path);
          if(!dl.error&&dl.data){
            var du=await blobADataUrl(dl.data);store.setAvatar(du);p.avatarDirty=false;res.avatar='descargada';
          }
        }
      }
      store.guardarPerfil&&store.guardarPerfil();
      return res;
    }
  };
}

async function blobADataUrl(blob){
  var b=new Uint8Array(await blob.arrayBuffer()),bin='';
  for(var i=0;i<b.length;i+=8192)bin+=String.fromCharCode.apply(null,b.subarray(i,i+8192));
  return 'data:'+(blob.type||'image/webp')+';base64,'+btoa(bin);
}
