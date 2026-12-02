export async function enableCodeEditor(area,language,mode){
 area.setAttribute('aria-label','代码：高级编辑器正在加载');
 try{const {mountCodeEditor}=await import('./workbench-editor.js?v=20261202-workspace23');return mountCodeEditor(area,language,mode);}catch(error){area.hidden=false;area.setAttribute('aria-label','代码');const note=document.createElement('p');note.className='editor-load-error';note.textContent='高级编辑器暂未加载，已保留基础编辑和全部内容。刷新页面可重试';area.after(note);console.error('Editor load failed',error);return null;}
}
