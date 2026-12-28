/* Generador del combate simulado IBJJF. Devuelve las mismas formas que el de FELODA:
   {items:[{id,t,text,why,aw}],idx,exp,checked,title,...}. */
import {NAMES,opp,shuffle} from '../util.js';
import {newState,add} from './motor.js';
import SEQ from './secuencias.js';
import SCEN from './escenarios.js';

export function ctxDe(cat,nogi){return {cat:cat,nogi:!!nogi,kids:cat==='kids'}}
export function genSim(limit,key,cat,nogi){
 var ctx=ctxDe(cat,nogi),kids=ctx.kids;
 var pool=SEQ.filter(function(q){return !(ctx.nogi&&q.gi)&&!(!ctx.nogi&&q.nogi)});
 var scen=key&&SCEN[key]?SCEN[key]:null;
 var X=Math.random()<0.5?'R':'B',Y=opp(X);
 var st={pos:'stand',top:null},used={},picks=[];
 var byId=function(id){return SEQ.filter(function(q){return q.id===id})[0]};
 function build(q,opt){
  opt=opt||{};
  var D=opt.D||[2,3,4,4,5][Math.floor(Math.random()*5)],actor,bridge='';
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
  var r=q.make(D,ctx);
  if(r.to==='stand')st={pos:'stand',top:null};
  else if(r.to==='A')st={pos:'ground',top:actor};
  else if(r.to==='O')st={pos:'ground',top:opp(actor)};
  return {q:q,r:r,actor:actor,bridge:bridge};
 }
 function eligible(q){
  if(used[q.id])return false;
  if(q.from==='stand')return true;
  if(q.from==='any')return true;
  return st.pos==='ground';
 }
 if(scen){
  var plan=typeof scen.plan==='function'?scen.plan(ctx):scen.plan;
  var FILL=['STANDFIGHT','ZONE','SUBFAR'].map(byId),nf=0;
  plan.forEach(function(it,idx){
   var q=byId(it[0]);
   if(idx>0&&nf<2&&Math.random()<0.3){
    var cand=shuffle(FILL).filter(function(f){return (f.from==='stand'&&st.pos==='stand')||(f.from==='ground'&&st.pos==='ground')});
    if(cand.length){picks.push(build(cand[0]));nf++}
   }
   picks.push(build(q,{forced:1,actor:it[1]==='X'?X:Y,D:it[2]}));
  });
 }else{
  var target=6+Math.floor(Math.random()*4);
  var guard=0;
  while(picks.length<target&&guard++<60){
   var cand2=shuffle(pool).filter(eligible);
   if(!cand2.length)break;
   var q2=cand2[0];
   /* Las secuencias que terminan el combate solo aparecen al final y con poca probabilidad. */
   var ends=q2.id==='ILLSUB'||q2.id==='SLAMTD'||q2.id==='SUBFLEE'||q2.id==='SUBWIN'||(q2.id==='JUMPG'&&(ctx.cat==='white'||ctx.cat==='kids'));
   if(ends&&(picks.length<target-1||Math.random()<0.5))continue;
   picks.push(build(q2));
   if(ends)break;
  }
 }
 var m=picks.length,items=[],exp=newState(limit,kids);
 for(var i=0;i<m;i++){
  var pk=picks[i],actor=pk.actor,other=opp(actor);
  var t=Math.round(limit-((i+1)/(m+1))*limit+(Math.random()*12-6));
  t=Math.max(6,Math.min(limit-4,t));
  var rep=function(x){return x.replace(/\{A\}/g,NAMES[actor]).replace(/\{O\}/g,NAMES[other])};
  var aw=pk.r.aw.map(function(a){return {who:a[0]==='A'?actor:other,code:a[1]}});
  exp.remaining=t;
  var hechas=[];
  aw.forEach(function(a){if(!exp.end){add(exp,a.who,a.code);hechas.push(a)}});
  var nota='';
  if(hechas.length<aw.length)nota=' El combate ya había terminado al puntuar lo anterior, así que lo que sigue en esta secuencia ya no cuenta.';
  items.push({id:pk.q.id,t:t,text:rep(pk.bridge+pk.r.txt),why:rep(pk.r.why)+nota,aw:hechas});
  if(exp.end)break;
 }
 if(!exp.end)exp.remaining=0;
 return {items:items,idx:-1,exp:exp,checked:false,title:scen?scen.label:'Aleatorio',cat:cat,nogi:!!nogi,kids:kids,scenId:(scen&&key)||'random'};
}
