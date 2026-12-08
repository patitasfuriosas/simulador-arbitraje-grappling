/* Reduce una foto a un cuadrado de 256 px (recorte centrado) y devuelve un data URL webp/jpeg.
   Solo navegador (usa canvas). */
export var MAX_ENTRADA=15*1024*1024;

export function redimensionarAvatar(archivo,lado){
  lado=lado||256;
  return new Promise(function(ok,ko){
    if(!archivo||!/^image\/(jpeg|png|webp|gif|heic|avif)$/.test(archivo.type))return ko(new Error('Elige una imagen JPG, PNG o WebP.'));
    if(archivo.size>MAX_ENTRADA)return ko(new Error('La imagen pesa demasiado (máx. 15 MB).'));
    var url=URL.createObjectURL(archivo),img=new Image();
    img.onload=function(){
      var w=img.naturalWidth,h=img.naturalHeight,l=Math.min(w,h);
      var cv=document.createElement('canvas');cv.width=cv.height=lado;
      cv.getContext('2d').drawImage(img,(w-l)/2,(h-l)/2,l,l,0,0,lado,lado);
      URL.revokeObjectURL(url);
      var d=cv.toDataURL('image/webp',0.85);
      if(d.indexOf('data:image/webp')!==0)d=cv.toDataURL('image/jpeg',0.85);
      ok(d);
    };
    img.onerror=function(){URL.revokeObjectURL(url);ko(new Error('No se pudo leer la imagen.'))};
    img.src=url;
  });
}
