import {memberCatalog} from './member-catalog.js';
import JSZip from './vendor/zip.js';
let index;
export async function reactBitsBlob(skill){
  index??=await fetch('./guest-sources.json').then(r=>r.json());if(!index[skill.id])index=await memberCatalog('react-bits-sources.json');
  const m=(await index)[skill.id];if(!m)throw Error('未找到组件源码目录');
  const zip=new JSZip();
  await Promise.all(Object.entries(m.files).map(async([path,sha])=>{
    const url='https://raw.githubusercontent.com/DavidHDev/react-bits/'+m.commit+'/'+path;
    const r=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('官方源码下载失败，请检查 GitHub 网络连接');
    const b=await r.arrayBuffer(),actual=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
    if(actual!==sha){
      // The installed Windows manifest hashes CRLF checkout bytes; GitHub raw serves LF.
      const text=new TextDecoder('utf-8',{fatal:true}).decode(b).replace(/\r?\n/g,'\r\n');
      const normalized=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');
      if(normalized!==sha)throw Error('官方源码校验失败');
    }
    zip.file(path,b);
  }));
  const license=await fetch('https://raw.githubusercontent.com/DavidHDev/react-bits/'+m.commit+'/LICENSE.md',{signal:AbortSignal.timeout(30000)});if(!license.ok)throw Error('许可文件下载失败');zip.file('LICENSE.md',await license.text());
  zip.file('用途.md',`# ${m.zh} · ${m.component}\n\n${skill.description}\n\n官方资料：${skill.source}\n版本：${m.commit}\n`);
  zip.file('参数.md',m.props);zip.file('使用示例.md',m.usage);
  zip.file('SKILL.md',`---\nname: ${skill.callName}\ndescription: ${JSON.stringify(m.zh+'，安装并集成 '+m.component+' 组件')}\n---\n\n# ${m.zh}\n\n1. 检查目标工程的 React、语言、样式方案\n2. 在 src/content、src/tailwind、src/ts-default、src/ts-tailwind 中选择匹配的版本，仅使用其中一套\n3. 根据以下版本清单安装依赖，再参考使用示例.md 与参数.md 接入组件\n4. 补齐示例素材，验证桌面、移动端、键盘操作和减少动态效果偏好\n5. 保留 LICENSE.md，遵守上游许可\n\n## 各版本入口与依赖\n\n${Object.entries(m.variants).map(([v,x])=>`- ${v}：入口 ${x.entry}；依赖 ${x.dependencies.join('、')||'无额外运行依赖'}`).join('\n')}\n\n源码由使用者浏览器直接从官方仓库下载，完整版本与路径见 source.json\n`);
  zip.file('source.json',JSON.stringify(m,null,2));return zip.generateAsync({type:'blob',compression:'DEFLATE'});
}
