export const $=function(s,r){return (r||document).querySelector(s)};
var toastT=null;
export function toast(m){var t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){t.hidden=true},4200)}
