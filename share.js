export async function shareLink(title,url){
  try{if(navigator.share){await navigator.share({title,url});return '已打开分享';}await navigator.clipboard.writeText(url);return '链接已复制';}
  catch(e){if(e.name==='AbortError')return '';try{await navigator.clipboard.writeText(url);return '链接已复制';}catch{return '请复制地址：'+url;}}
}
