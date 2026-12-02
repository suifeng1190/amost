// Execute JavaScript in an opaque-origin iframe and a dedicated Worker.
// The iframe's CSP is inherited by its blob worker: no credentials or network access.
export function runBrowserJavaScript(code,onMessage,onError){
 const frame=document.createElement('iframe');frame.sandbox='allow-scripts';frame.hidden=true;frame.title='隔离代码运行环境';const nonce=crypto.randomUUID();
 const workerSource=`const send=(kind,args)=>postMessage({kind,text:args.map(x=>{try{return typeof x==='string'?x:JSON.stringify(x)}catch{return String(x)}}).join(' ')});for(const kind of ['log','info','warn','error'])console[kind]=(...args)=>send(kind,args);onerror=e=>send('error',[e.message]);Promise.resolve().then(()=>{\n${code}\n}).then(()=>postMessage({done:true})).catch(e=>send('error',[e.stack||e.message]));`;
 const encoded=JSON.stringify(workerSource).replace(/</g,'\\u003c');
 frame.srcdoc=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; connect-src 'none'"><script>const nonce=${JSON.stringify(nonce)};try{const url=URL.createObjectURL(new Blob([${encoded}],{type:'text/javascript'}));const worker=new Worker(url);URL.revokeObjectURL(url);worker.onmessage=e=>parent.postMessage({nonce,data:e.data},'*');worker.onerror=e=>parent.postMessage({nonce,error:e.message},'*');}catch(e){parent.postMessage({nonce,error:e.message},'*');}<\/script>`;
 const listener=e=>{if(e.source!==frame.contentWindow||e.data?.nonce!==nonce)return;if(e.data.error)onError(e.data.error);else onMessage(e.data.data);};window.addEventListener('message',listener);document.body.append(frame);return{terminate(){window.removeEventListener('message',listener);frame.remove();}};
}
