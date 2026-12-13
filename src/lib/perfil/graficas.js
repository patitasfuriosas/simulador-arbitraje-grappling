/* Gráficas SVG puras (sin DOM) para el perfil. Los colores salen del CSS (clases s-g, s-a, s-r, s-n). */

function punto(cx,cy,r,ang){return [cx+r*Math.sin(ang),cy-r*Math.cos(ang)]}
function f(n){return Math.round(n*100)/100}

/* Sector de anillo entre los ángulos a0 y a1 (radianes, 0 = arriba, sentido horario). */
export function sector(cx,cy,R,r,a0,a1){
  var gran=a1-a0>Math.PI?1:0;
  var p0=punto(cx,cy,R,a0),p1=punto(cx,cy,R,a1),q1=punto(cx,cy,r,a1),q0=punto(cx,cy,r,a0);
  return 'M'+f(p0[0])+' '+f(p0[1])+'A'+R+' '+R+' 0 '+gran+' 1 '+f(p1[0])+' '+f(p1[1])+
    'L'+f(q1[0])+' '+f(q1[1])+'A'+r+' '+r+' 0 '+gran+' 0 '+f(q0[0])+' '+f(q0[1])+'Z';
}

/* partes: [{v,cls,label}] · opciones: {centro,sub,titulo}. Devuelve HTML (figure) con el donut y su leyenda. */
export function quesito(partes,op){
  op=op||{};
  var total=partes.reduce(function(s,p){return s+p.v},0);
  var cx=60,cy=60,R=54,r=34,svg='<svg viewBox="0 0 120 120" role="img" aria-label="'+esc(op.titulo||'Gráfica')+'">';
  if(!total){
    svg+='<circle cx="60" cy="60" r="44" fill="none" class="s-n" stroke-width="20"/>';
  }else{
    var a=0,vivas=partes.filter(function(p){return p.v>0});
    if(vivas.length===1){
      svg+='<circle cx="60" cy="60" r="44" fill="none" class="'+vivas[0].cls+'" stroke-width="20"/>';
    }else{
      vivas.forEach(function(p){
        var da=2*Math.PI*p.v/total;
        svg+='<path class="'+p.cls+'" d="'+sector(cx,cy,R,r,a,a+da)+'"/>';
        a+=da;
      });
    }
  }
  svg+='<text x="60" y="'+(op.sub?56:66)+'" text-anchor="middle" class="q-c">'+esc(op.centro==null?'—':op.centro)+'</text>';
  if(op.sub)svg+='<text x="60" y="74" text-anchor="middle" class="q-s">'+esc(op.sub)+'</text>';
  svg+='</svg>';
  var ley=partes.map(function(p){
    var pc=total?Math.round(100*p.v/total):0;
    return '<li><i class="'+p.cls+'"></i><span>'+esc(p.label)+'</span><b>'+p.v+(total?' · '+pc+'%':'')+'</b></li>';
  }).join('');
  return '<figure class="quesito"><figcaption>'+esc(op.titulo||'')+'</figcaption>'+svg+'<ul>'+ley+'</ul></figure>';
}

function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
