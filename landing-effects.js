export function mountLandingDither(host){
 const surface=document.createElement('div');surface.className='landing-dither';surface.setAttribute('aria-hidden','true');host.prepend(surface);let live=null,enabled=true,disposed=false;
 const enhance=()=>{if(disposed||!enabled||surface.dataset.loading)return;surface.dataset.loading='1';import('./landing-background.js?v=20261202-workspace23').then(({mountDither})=>{if(disposed)return;live=mountDither(surface,enabled);surface.dataset.ready='true';}).catch(()=>{surface.dataset.ready='fallback';delete surface.dataset.loading;});};if(!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion:reduce)').matches){if(document.readyState==='complete')setTimeout(enhance,900);else window.addEventListener('load',()=>setTimeout(enhance,900),{once:true})}
 return {setMotion(value){enabled=value;live?.setMotion(value);if(value&&document.readyState==='complete')enhance();},dispose(){disposed=true;live?.dispose();surface.remove();}};
}
