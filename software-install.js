import JSZip from './vendor/zip.js';
let catalogPromise;
const manifest=()=>catalogPromise ||= fetch('./software-manifest.json?v=20261201-install17').then(r=>{if(!r.ok)throw Error('软件目录读取失败');return r.json();});
const node=(tag,text,className)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(className)e.className=className;return e;};
const save=(blob,name)=>{const url=URL.createObjectURL(blob),a=node('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);};
const vbsString=value=>String(value).split(/\r?\n/).map(line=>'"'+line.replaceAll('"','""')+'"').join(' & vbCrLf & ');
function shortcutScript(app){
 const label=app.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').slice(0,100);
 return `Option Explicit\r\nDim shell, fs, here, icon, folder, target, cache, shortcut, answer\r\nSet shell = CreateObject("WScript.Shell")\r\nSet fs = CreateObject("Scripting.FileSystemObject")\r\nhere = fs.GetParentFolderName(WScript.ScriptFullName)\r\nicon = fs.BuildPath(here, "app.ico")\r\nIf Not fs.FileExists(icon) Then WScript.Echo "Original application icon missing": WScript.Quit 1\r\nfolder = shell.SpecialFolders("Desktop")\r\ntarget = fs.BuildPath(folder, ${vbsString(label+'.lnk')})\r\nIf WScript.Arguments.Named.Exists("preview") Then WScript.Echo target: WScript.Quit 0\r\nIf fs.FileExists(target) Then WScript.Echo "A shortcut already exists; nothing was overwritten.": WScript.Quit 1\r\nanswer = MsgBox(${vbsString('是否在桌面创建 '+app.name+' 的官网快捷方式？\n\n'+app.url+'\n\n仅创建快捷方式和保存原图标，不安装其他程序。')}, 4 + 32 + 256, "Withwind · 安装许可")\r\nIf answer <> 6 Then WScript.Quit 0\r\ncache = fs.BuildPath(shell.ExpandEnvironmentStrings("%LOCALAPPDATA%"), "Withwind")\r\nIf Not fs.FolderExists(cache) Then fs.CreateFolder cache\r\ncache = fs.BuildPath(cache, "ShortcutIcons")\r\nIf Not fs.FolderExists(cache) Then fs.CreateFolder cache\r\ncache = fs.BuildPath(cache, ${vbsString(app.id)})\r\nIf Not fs.FolderExists(cache) Then fs.CreateFolder cache\r\nicon = fs.BuildPath(cache, "app.ico")\r\nfs.CopyFile fs.BuildPath(here, "app.ico"), icon, True\r\nSet shortcut = shell.CreateShortcut(target)\r\nshortcut.TargetPath = fs.BuildPath(shell.ExpandEnvironmentStrings("%SystemRoot%"), "explorer.exe")\r\nshortcut.Arguments = Chr(34) & ${vbsString(app.url)} & Chr(34)\r\nshortcut.IconLocation = icon & ",0"\r\nshortcut.Description = "Publisher website shortcut created with permission"\r\nshortcut.Save\r\nWScript.Echo "快捷方式已创建"\r\n`;
}
function utf16(text){const bytes=new Uint8Array(2+text.length*2);bytes[0]=255;bytes[1]=254;for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);bytes[2+i*2]=c&255;bytes[3+i*2]=c>>8;}return bytes;}
export async function buildShortcutBlob(app){
 if(!/^[a-z0-9-]{1,60}$/.test(app.id)||!/^https:\/\//.test(app.url)||/["`\r\n<>]/.test(app.url)||!/^\.\/assets\/software\/[a-z0-9-]+\.ico$/.test(app.icon))throw Error('快捷方式资料有误');
 const [ir,tr]=await Promise.all([fetch(app.icon),fetch('./shortcut-installer.json?v=20261201-install17')]);if(!ir.ok||!tr.ok)throw Error('原图标或安装脚本读取失败');
 const icon=await ir.arrayBuffer(),header=new Uint8Array(icon);if(header[0]!==0||header[1]!==0||header[2]!==1||header[3]!==0)throw Error('图标格式不正确');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',icon)),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==app.iconSha256)throw Error('原图标校验失败');
 const templates=await tr.json(),zip=new JSZip();zip.file('app.ico',icon);zip.file('shortcut.json',JSON.stringify({id:app.id,name:app.name,url:app.url,icon:'app.ico',iconSha256:digest},null,2));
 zip.file('安装快捷方式.vbs',utf16(shortcutScript(app)));zip.file('Install-Shortcut.ps1','\ufeff'+templates.powershell);
 zip.file('说明书.md',`# ${app.name} 官网快捷方式\n\n目标：${app.url}\n\n1. 解压整个 ZIP\n2. 双击「安装快捷方式.vbs」\n3. 在系统许可提示中选择「是」，才会写入桌面\n\n也可查看并运行 Install-Shortcut.ps1。若系统限制脚本，请使用官网支持的浏览器安装网页应用。\n\n只创建一个带原软件图标的官网快捷方式，不安装原生应用，不修改系统安全设置。已有同名快捷方式不会被覆盖。删除桌面快捷方式即可移除入口；图标保存在当前用户 LocalAppData/Withwind/ShortcutIcons。\n\n图标及商标归原作者所有，仅用于标识所链接的软件。\n`);
 return zip.generateAsync({type:'blob',compression:'DEFLATE'});
}
function openPublisher(url){const u=new URL(url);if(u.protocol!=='https:')throw Error('只支持官方 HTTPS 地址');const a=node('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';document.body.append(a);a.click();a.remove();}
function permissionDialog(app,kind){
 const d=node('dialog',null,'software-install-dialog');d.setAttribute('aria-label','安装许可');
 const shortcut=kind==='shortcut',windows=/Win|Windows/i.test(navigator.userAgentData?.platform||navigator.platform),heading=node('h2',shortcut?'创建桌面快捷方式':app.kind==='publisher'?'前往官方安装入口':'下载官方安装包');
 d.append(heading,node('p',app.name,'software-install-name'));
 const description=shortcut?(windows?'确认后下载一个含原软件图标的 Windows 快捷方式包。解压并双击安装脚本，在系统提示中再次确认后才会写入桌面。':'打开软件官网后，使用浏览器的“安装网页应用”或“添加到主屏幕”功能；图标由软件官网提供。'):app.kind==='publisher'?app.permission:'从软件官方服务器下载 Windows x64 安装文件，下载后由你选择是否运行。';d.append(node('p',description));
 const address=shortcut?app.url:app.installer?.url||app.official;const source=node('a',new URL(address).hostname,'software-install-source');source.href=address;source.target='_blank';source.rel='noopener noreferrer';d.append(source);
 if(app.installer?.license){const a=node('a','查看软件许可');a.href=app.installer.source;a.target='_blank';a.rel='noopener noreferrer';d.append(a);}
 if(app.backup?.sha256&&!shortcut){const detail=node('details'),summary=node('summary','收录备份的校验信息'),hash=node('code',app.backup.sha256);detail.append(summary,hash,node('p','官方安装包可能更新；校验值对应本站记录的备份版本'));d.append(detail);}
 const label=node('label',null,'software-install-consent'),check=node('input');check.type='checkbox';check.setAttribute('aria-label','允许本次操作');label.append(check,node('span',shortcut?(windows?'我允许下载该快捷方式安装包':'我允许打开软件官网，并自行确认安装网页应用'):'我允许本次从官方渠道下载或打开安装入口'));d.append(label);
 const status=node('p',null,'software-install-status');status.setAttribute('role','status');d.append(status);
 const actions=node('div',null,'software-install-actions'),cancel=node('button','取消','button-line'),confirm=node('button',shortcut?'下载快捷方式包':app.kind==='publisher'?'打开官方入口':'开始下载','button-dark');cancel.type=confirm.type='button';confirm.disabled=true;check.onchange=()=>confirm.disabled=!check.checked;
 if(shortcut&&!windows)confirm.textContent='打开官网并安装';
 cancel.onclick=()=>d.close();confirm.onclick=async()=>{if(!check.checked)return;confirm.disabled=true;try{if(shortcut&&windows){status.textContent='正在校验原图标并打包…';save(await buildShortcutBlob(app),app.id+'-桌面快捷方式.zip');status.textContent='快捷方式包已准备，请查看浏览器下载；尚未在本机安装';confirm.textContent='已准备好';cancel.textContent='完成';}else{openPublisher(address);d.close();}}catch(e){status.textContent=e.message;confirm.disabled=false;}};
 actions.append(cancel,confirm);d.append(actions);document.body.append(d);d.onclose=()=>d.remove();d.showModal();cancel.focus();
}
export async function attachInstallControls(card,resource,platform='全部'){
 if(resource.category!=='apps')return;
 try{const data=await manifest(),app=data.items.find(x=>x.name===resource.name);if(!app||!card.isConnected)return;
 const holder=node('div',null,'software-install-controls');
 const primary=node('button',app.kind==='web'?'安装桌面快捷方式':app.kind==='publisher'?'官方安装入口':'下载 Windows 安装包','button-line');primary.type='button';primary.dataset.installApp=app.id;
 primary.onclick=()=>permissionDialog(app,app.kind==='web'?'shortcut':'installer');holder.append(primary);
 if(app.kind!=='web'&&app.shortcutAvailable){const b=node('button','创建官网快捷方式','text-button');b.type='button';b.onclick=()=>permissionDialog(app,'shortcut');holder.append(b);}
 const hint=app.kind==='web'?'网页入口 · Windows 原图标快捷方式':app.kind==='publisher'?app.permission:app.backup?.status==='downloaded'?'官方原始安装文件 · 已保存收录备份':'官方渠道';holder.append(node('p',hint,'software-install-hint'));
 if(app.shortcutAvailable){const mark=card.querySelector('.resource-mark');if(mark){const img=node('img');img.src=app.icon;img.alt='';img.width=32;img.height=32;mark.replaceChildren(img);}}
 card.append(holder);
 }catch(e){const p=node('p','安装信息暂不可用，请使用上方官方入口','software-install-hint');card.append(p);}
}
