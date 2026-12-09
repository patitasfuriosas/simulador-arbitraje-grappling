/* Graduaciones de grappling (mismos colores que BJJ) y su dibujo sobre la foto. */
export var CINTURONES=[
  {id:'white',nombre:'Blanco',color:'#f1f1f1'},
  {id:'blue',nombre:'Azul',color:'#1f5fbf'},
  {id:'purple',nombre:'Morado',color:'#6b2fa3'},
  {id:'brown',nombre:'Marrón',color:'#6a4125'},
  {id:'black',nombre:'Negro',color:'#161616'}
];
export var MAX_GRADOS=4;

export function normalizar(belt,stripes){
  var ok=CINTURONES.some(function(c){return c.id===belt});
  if(!ok)return {belt:null,stripes:0};
  var g=parseInt(stripes,10);if(!(g>=0))g=0;if(g>MAX_GRADOS)g=MAX_GRADOS;
  return {belt:belt,stripes:g};
}
export function info(belt){return CINTURONES.filter(function(c){return c.id===belt})[0]||null}
export function etiqueta(belt,stripes){
  var c=info(belt);if(!c)return '';
  var n=normalizar(belt,stripes).stripes;
  return 'Cinturón '+c.nombre.toLowerCase()+(n?' · '+n+(n===1?' grado':' grados'):'');
}

/* El cinturón rodea la foto como un aro, con nudo abajo a la derecha y dos puntas colgando:
   una lisa y otra con la puntera negra (roja en el cinturón negro) y los grados en blanco.
   SVG que se superpone a la foto (unidades: la foto mide 100). */
export function bandaHtml(belt,stripes){
  var c=info(belt);if(!c)return '';
  var n=normalizar(belt,stripes).stripes,col=c.color,borde='rgba(0,0,0,.5)',punt=belt==='black'?'#c4161c':'#111';
  var st='fill="'+col+'" stroke="'+borde+'" stroke-width=".9"';
  var g='';for(var i=0;i<n;i++)g+='<rect class="gr" x="-4.2" y="'+(26+i*2.7).toFixed(1)+'" width="8.4" height="1.5" fill="#fff"/>';
  return '<svg class="belt'+(belt==='black'?' rojo':'')+'" viewBox="0 0 125 145" role="img" aria-label="'+etiqueta(belt,n)+'">'+
    '<g transform="translate(95.3 101.6) rotate(20)"><rect x="-4.2" y="0" width="8.4" height="33" '+st+'/></g>'+
    '<g transform="translate(95.3 101.6) rotate(-17)"><rect x="-4.2" y="0" width="8.4" height="38" '+st+'/>'+
      '<rect x="-4.2" y="25" width="8.4" height="13" fill="'+punt+'" stroke="'+borde+'" stroke-width=".9"/>'+g+'</g>'+
    '<circle cx="62.5" cy="62.5" r="51" fill="none" stroke="'+borde+'" stroke-width="10.5"/>'+
    '<circle cx="62.5" cy="62.5" r="51" fill="none" stroke="'+col+'" stroke-width="8"/>'+
    '<g transform="translate(95.3 101.6) rotate(-25)"><rect x="-6.5" y="-5" width="13" height="10" rx="2.5" '+st+'/></g>'+
  '</svg>';
}

/* Foto con el cinturón anudado alrededor. */
export function fotoHtml(inner,belt,stripes,clase){
  var c=info(belt);
  return '<span class="avw '+(clase||'')+(c?' con':'')+'"><span class="avatar">'+inner+'</span>'+bandaHtml(belt,stripes)+'</span>';
}
