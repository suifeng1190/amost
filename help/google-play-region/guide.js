const root=document.documentElement;
if (window.parent!==window && document.referrer && new URL(document.referrer).origin===location.origin) {
  root.classList.add('embedded');
  const sync=()=>{root.dataset.theme=parent.document.documentElement.dataset.theme||root.dataset.theme;};
  sync();
  parent.addEventListener('withwind:theme',sync);
  window.addEventListener('pagehide',()=>parent.removeEventListener('withwind:theme',sync),{once:true});
}
for(const a of document.querySelectorAll('a[href^="https:"]')){
  a.target='_blank';
  a.rel='noopener noreferrer';
}
const boxes=Array.from(document.querySelectorAll('fieldset input'));
function count(){
  const n=boxes.filter(box=>box.checked).length;
  document.querySelector('output').textContent=n+' / 4　'+(n===4?'已核对，可以打开商店查看可选地区':n?'请先确认剩余条件，再提交更改':'逐项核对，勾选只在本页生效');
}
document.querySelector('fieldset').addEventListener('change',count);
window.addEventListener('pageshow',count);
document.querySelector('#copy').onclick=async()=>{
  const sample=document.querySelector('#example'),notice=document.querySelector('#notice');
  try{
    await navigator.clipboard.writeText(sample.textContent);
    notice.textContent='已复制，请替换方括号内容';
  }catch{
    window.getSelection().selectAllChildren(sample);
    notice.textContent='请手动复制选中的文字';
  }
};
