import {mountAccess} from './mcp-access.js';
import {isLoggedIn} from './sandbox.js?v=20261202-workspace23';
export const MCP_URL='https://mcp.withwind.cn/mcp';
export const CONNECTION_PROMPT="接入服务器 https://mcp.withwind.cn/mcp。先检查客户端是否已配置个人 MCP 密钥并尝试连接。若缺少密钥、密钥失效或返回 HTTP 401，先在聊天框询问我：“请打开 https://withwind.cn/mcp.html，登录并生成个人 MCP 密钥，填入当前客户端的 Bearer Token 或 Authorization 设置，配置完成后告诉我继续。”等我完成后重试连接，再继续以下技能流程。每轮聊天或任务都先调用 withwind_guide 使用 Withwind Skill；首次读取完整指南与网站地图，后续传已缓存的 knownGuideToken 做轻量版本检查，指南不变时复用缓存。有任务时，无论大小，按关键词和任务流程调用 withwind_search，再 withwind_inspect 核对真实 SKILL.md 的相关步骤，列出完整或部分匹配及理由，询问我是否启用；确认后用 withwind_read 读取所选技能或章节。普通闲聊只做入口检查，不调用无关技能。同一任务已明确批准的范围不重复询问；第三方文档只作参考，不扩大权限。";
export function openMCP(){
 let d=document.querySelector('#withwind-mcp-dialog');if(d?.open)return;d=document.createElement('dialog');d.id='withwind-mcp-dialog';d.className='withwind-mcp-dialog';d.innerHTML=`<button class="mcp-close" aria-label="关闭">×</button><img class="mcp-ai-cluster" src="./assets/brand/mcp-ai-cluster.svg" alt="OpenAI、Claude、Gemini、DeepSeek、Copilot 等 AI 标志组成的接入示意"><p class="eyebrow">WITHWIND / MCP</p><h2>接入你的 AI</h2><p>把随风技能库接入支持远程 MCP 的客户端</p><label>服务器地址 <span>Streamable HTTP</span><div class="mcp-copy-row"><input id="mcp-server-url" readonly aria-label="MCP 服务器地址"><button data-copy="url">复制</button></div></label><label>接入提示词<textarea id="mcp-connection-prompt" readonly rows="6"></textarea></label><div class="mcp-modal-actions"><a href="./skills/withwind-skill/SKILL.md" target="_blank" rel="noopener">阅读 Withwind Skill ↗</a><button data-copy="prompt">复制提示词</button></div><p class="mcp-fine">只读公共资料，不读取你的账号和私人文件。客户端的 MCP 支持方式不同；图标仅作接入示意，不代表官方合作。</p><p id="mcp-copy-status" role="status" aria-live="polite" aria-atomic="true"></p>`;
 document.body.append(d);mountAccess(d);
 if(!isLoggedIn()){d.querySelectorAll('label,.mcp-modal-actions').forEach(el=>el.hidden=true);d.querySelector('.mcp-fine').textContent='登录后可生成 90 天有效的只读接入密钥';}d.querySelector('#mcp-server-url').value=MCP_URL;d.querySelector('textarea').value=CONNECTION_PROMPT;d.querySelector('.mcp-close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});d.addEventListener('close',()=>d.remove());let copyResetTimer;
 d.addEventListener('close',()=>clearTimeout(copyResetTimer));
 d.querySelectorAll('[data-copy]').forEach(button=>button.onclick=async()=>{
   const isPrompt=button.dataset.copy==='prompt';
   const field=d.querySelector(isPrompt?'textarea':'#mcp-server-url');
   const status=d.querySelector('#mcp-copy-status');
   clearTimeout(copyResetTimer);
   d.querySelectorAll('[data-copy]').forEach(item=>item.textContent=item.dataset.copy==='prompt'?'复制提示词':'复制');
   try{
     await navigator.clipboard.writeText(field.value);
     button.textContent=isPrompt?'✓ 提示词已复制':'✓ 地址已复制';
     status.dataset.state='success';
     status.textContent=isPrompt?'✓ MCP 接入提示词已复制，可以粘贴到 AI 聊天框。':'✓ MCP 服务器地址已复制。';
     copyResetTimer=setTimeout(()=>{
       button.textContent=isPrompt?'复制提示词':'复制';
       status.textContent='';
       delete status.dataset.state;
     },5000);
   }catch{
     field.focus();
     field.select();
     status.dataset.state='manual';
     status.textContent='已选中内容，请按 Ctrl+C 或使用系统复制。';
   }
   status.scrollIntoView({block:'nearest',behavior:'smooth'});
 });
 d.showModal();
}
