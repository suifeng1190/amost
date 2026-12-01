function navigateDownload(url){const a=document.createElement('a');a.href=url;a.rel='noopener noreferrer';a.click();}
export async function downloadRegistrySkill(skill,notify=()=>{}){
 const url=new URL(skill.registryDownloadUrl);
 if(url.protocol!=='https:'||url.hostname!=='clawhub.ai'||url.pathname!=='/api/v1/download')throw Error('下载来源无效');
 const response=await fetch(url,{credentials:'omit'});
 if(!response.ok)throw Error('官方来源暂不可下载（'+response.status+'）');
 if((response.headers.get('Content-Type')||'').includes('application/json')){
  const source=await response.json();
  if(source.sourceRef!=='public-github'||!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(source.repo)||!/^[a-f0-9]{40}$/.test(source.commit))throw Error('官方来源信息不完整');
  navigateDownload('https://codeload.github.com/'+source.repo+'/zip/'+source.commit);
  notify('GitHub 来源包；技能位于 '+String(source.path||'仓库中'));return;
 }
 await response.body?.cancel();navigateDownload(url.href);notify('已请求官方原件');
}
