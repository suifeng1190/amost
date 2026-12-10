function loadEditorStyles(){
 const link=document.createElement('link');
 link.rel='stylesheet';link.href='./workbench-editor.css?v=20261202-editor22';
 const loaded=new Promise((resolve,reject)=>{
   link.onload=resolve;link.onerror=()=>{link.remove();reject(Error('编辑器样式加载失败'));};
 });
 const overrides=document.querySelector('link[href^="./create-editor.css"]');
 if(overrides)overrides.before(link);else document.head.append(link);
 return loaded;
}
export async function enableCodeEditor(area,language,mode){
 area.setAttribute('aria-label','代码：高级编辑器正在加载');
 try{const [{mountCodeEditor}]=await Promise.all([import('./workbench-editor.js?v=20261202-workspace23'),loadEditorStyles()]);return mountCodeEditor(area,language,mode);}catch(error){area.hidden=false;area.setAttribute('aria-label','代码');const note=document.createElement('p');note.className='editor-load-error';note.textContent='高级编辑器暂未加载，已保留基础编辑和全部内容。刷新页面可重试';area.after(note);console.error('Editor load failed',error);return null;}
}
