export function mountLandingDither(host){
 const surface=document.createElement('div');surface.className='landing-dither';surface.setAttribute('aria-hidden','true');host.prepend(surface);let live=null,enabled=true,disposed=false;
 import('./landing-background.js?v=20261202-workspace23').then(({mountDither})=>{if(disposed)return;live=mountDither(surface,enabled);surface.dataset.ready='true';}).catch(()=>{surface.dataset.ready='fallback';});
 return {setMotion(value){enabled=value;live?.setMotion(value);},dispose(){disposed=true;live?.dispose();surface.remove();}};
}
