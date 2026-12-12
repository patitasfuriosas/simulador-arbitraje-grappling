import {NAMES,opp,shuffle} from '../util.js';
import {newState,add} from '../motor.js';
import SEQ from './secuencias.js';
import SCEN from './escenarios.js';

export function genSim(limit,key,cat){
 var kids=cat==='kids';
 var pool=SEQ.filter(function(q){return kids?!q.adulto:!q.ninos});
 var scen=key&&SCEN[key]?SCEN[key]:null;
 var X=Math.random()<0.5?'R':'B',Y=opp(X);
 var st={pos:'stand',top:null},used={},picks=[];
 var val=function(x,D){return typeof x==='function'?x(D):x};
 var byId=function(id){return SEQ.filter(function(q){return q.id===id})[0]};
 function build(q,opt){
  opt=opt||{};
  var actor,bridge='',D=opt.D||[2,3,3,4,5][Math.floor(Math.random()*5)];
  if(q.from==='top')actor=st.top;
  else if(q.from==='bottom')actor=opp(st.top);
  else actor=Math.random()<0.5?'R':'B';
  if(opt.actor){
   if((q.from==='top'&&opt.actor!==st.top)||(q.from==='bottom'&&opt.actor!==opp(st.top)))throw new Error('Plan incoherente en '+q.id);
   actor=opt.actor;
  }
  if(q.from==='stand'&&st.pos==='ground'){bridge='Los dos se separan y vuelven a ponerse de pie. ';st={pos:'stand',top:null}}
  if((q.from==='ground'||q.from==='top'||q.from==='bottom')&&st.pos!=='ground')throw new Error('Plan incoherente en '+q.id);
 if(!opt.forced)used[q.id]=1;
  var r={txt:val(q.txt,D),aw:val(q.aw,D),to:val(q.to,D),why:val(q.why,D)};
  if(r.to==='stand')st={pos:'stand',top:null};
  else if(r.to==='A')st={pos:'ground',top:actor};
  else if(r.to==='O')st={pos:'ground',top:opp(actor)};
  return {q:q,r:r,actor:actor,bridge:bridge};
 }
 function eligible(q){
  if(used[q.id]||q.first||q.last||q.only)return false;
  return q.from==='stand'||q.from==='any'||st.pos==='ground';
 }
 if(scen){
  var FILL=['WRIST','RNC','STANDFIGHT','ZONE','ACTIVEGUARD','GRIPNOGI'].map(byId),nf=0;
  scen.plan.forEach(function(it,idx){
   var role=it[1]==='X'?X:Y,q;
   if(Array.isArray(it[0])){
    var okIds=it[0].filter(function(id){var c=byId(id);
     if(c.from==='top')return st.pos==='ground'&&st.top===role;
     if(c.from==='bottom')return st.pos==='ground'&&st.top===opp(role);
     if(c.from==='ground')return st.pos==='ground';
     return true});
    q=byId(okIds[Math.floor(Math.random()*okIds.length)]);
   }else q=byId(it[0]);
   if(idx>0&&nf<3&&Math.random()<0.4){
    var cand=shuffle(FILL).filter(function(f){
     if(used[f.id])return false;
     if(f.to==='stand')return q.from==='stand'||st.pos==='stand';
     return f.from==='any'||st.pos==='ground';
    });
    if(cand.length){picks.push(build(cand[0]));nf++}
   }
   picks.push(build(q,{forced:1,actor:it[1]==='X'?X:Y,D:it[2]}));
   if(q.follow){var fq=byId(q.follow[Math.floor(Math.random()*q.follow.length)]);picks.push(build(fq,{forced:1,actor:picks[picks.length-1].actor}))}
  });
 }else{
  var opening=Math.random()<0.5,target=6+Math.floor(Math.random()*4);
  if(opening)picks.push(build(SEQ[0]));
  while(picks.length<target){
   var cand2=shuffle(pool).filter(eligible);
   if(!cand2.length)break;
   picks.push(build(cand2[0]));
   var lastPk=picks[picks.length-1];
   if(lastPk.q.follow){var fq2=byId(lastPk.q.follow[Math.floor(Math.random()*lastPk.q.follow.length)]);picks.push(build(fq2,{forced:1,actor:lastPk.actor}))}
  }
  if(Math.random()<0.3){var lsl=shuffle(pool.filter(function(q){return q.last&&(q.from==='stand'||q.from==='any'||st.pos==='ground')}));if(lsl.length)picks.push(build(lsl[0]))}
 }
 var m=picks.length,items=[],exp=newState(limit);
 for(var i=0;i<m;i++){
  var pk=picks[i],q=pk.q,actor=pk.actor,other=opp(actor);
  var t=q.first?limit-2:Math.round(limit-((i+1)/(m+1))*limit+(Math.random()*12-6));
  t=Math.max(6,Math.min(limit-4,t));
  var rep=function(x){return x.replace(/\{A\}/g,NAMES[actor]).replace(/\{O\}/g,NAMES[other])};
  var aw=pk.r.aw.map(function(a){return {who:a[0]==='A'?actor:(a[0]==='O'?other:'*'),code:a[1]}});
  exp.remaining=t;
  /* Si el combate termina a mitad de la secuencia (15 de diferencia, 4 amonestaciones…), lo que sigue ya no puntúa y no se espera. */
  var hechas=[];
  aw.forEach(function(a){if(!exp.end){add(exp,a.who==='*'?'R':a.who,a.code);hechas.push(a)}});
  var nota='';
  if(hechas.length<aw.length)nota=' El combate ya había terminado'+(exp.end&&exp.end.method==='SUP'?' por superioridad técnica (15 puntos de diferencia)':'')+' al puntuar lo anterior, así que lo que sigue en esta secuencia ya no puntúa.';
  aw=hechas;
  items.push({id:pk.q.id,t:t,text:rep(pk.bridge+pk.r.txt),why:rep(pk.r.why)+nota,aw:aw,at:!!pk.q.at,atStart:!!pk.q.atStart,atEnd:!!(pk.q.id==='BLOCKSTAY'||pk.q.id==='BLOCKREACT')});
  if(exp.end)break;
 }
 if(!exp.end)exp.remaining=0;
 return {items:items,idx:-1,exp:exp,checked:false,title:scen?scen.label:(kids?'Aleatorio infantil (U13/U15)':'Aleatorio'),cat:kids?'kids':'adult',scenId:(scen&&key)||'random'};
}
