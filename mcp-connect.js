import {mountAccess} from './mcp-access.js';
import {isLoggedIn} from './sandbox.js?v=20261202-workspace23';
export const MCP_URL='https://mcp.withwind.cn/mcp';
export const CONNECTION_PROMPT = `请把 Withwind（随风技能库）添加到当前 AI 客户端的用户级／全局 MCP 配置，让同一客户端中新开的对话和其他项目也能使用。

1. 先确认当前客户端及其配置权限。打开客户端的「添加 MCP 服务器」界面，选择用户级或全局范围。若客户端没有界面但允许你修改用户配置，按该客户端的官方格式添加。如果是 Codex 桌面端，可打开 codex://settings，进入「MCP 服务器」→「添加服务器」并保存、重启。保留已有配置。服务器名称填 Withwind，传输方式选 Streamable HTTP，地址填 https://mcp.withwind.cn/mcp。
2. 如果需要密钥且当前还没有，先在浏览器打开 https://withwind.cn/mcp.html。若你不能打开浏览器，就把该链接发给我。请我登录随风，在接入页生成或使用已有的个人密钥，再在客户端的 Bearer Token、私密环境变量或凭据设置中填写。不要让我把密钥粘贴到聊天。等我完成后继续。
3. 保存并重新加载配置。先核对客户端的用户级 MCP 列表有 Withwind（Codex 可用 codex mcp list 核对），再调用真正的 withwind_guide 工具。两项均通过后，报告配置范围和实际返回的 guideRevision；如果需要重开客户端或新开对话才能验证，请准确提示所需操作。
4. 如果你没有修改全局设置的权限，优先打开客户端的添加入口让我确认。打不开就给出该客户端的具体设置路径。如果当前客户端只支持项目级／会话级配置或不支持 Bearer，明确指出限制，并说明实际完成到哪一步。只有读取网页、收到提示词或单次 HTTP 请求成功时，请将状态如实写为「尚未验证全局接入」。

全局接入验证后，每轮聊天或任务先调用 withwind_guide。首次读取完整指南；后续传已缓存的 knownGuideToken 做轻量检查。有任务时用 withwind_search 按关键词和流程查找技能，再用 withwind_inspect 核对 SKILL.md。列出符合的技能或章节并询问我是否启用，确认后用 withwind_read 读取所选内容。普通闲聊只检查指南。`;
export function openMCP(){
 let d=document.querySelector('#withwind-mcp-dialog');if(d?.open)return;d=document.createElement('dialog');d.id='withwind-mcp-dialog';d.className='withwind-mcp-dialog';d.innerHTML=`<button class="mcp-close" aria-label="关闭">×</button><img class="mcp-ai-cluster" src="./assets/brand/mcp-ai-cluster.svg" alt="OpenAI、Claude、Gemini、DeepSeek、Copilot 等 AI 标志组成的接入示意"><p class="eyebrow">WITHWIND / MCP</p><h2>接入你的 AI</h2><p>在 AI 客户端添加全局 MCP，让之后的新对话也能使用随风技能库</p><label>服务器地址 <span>Streamable HTTP</span><div class="mcp-copy-row"><input id="mcp-server-url" readonly aria-label="MCP 服务器地址"><button data-copy="url">复制</button></div></label><details class="mcp-codex" data-member-only>
  <summary>Codex 桌面端 · 添加到全局</summary>
  <ol>
    <li>在下方生成个人密钥，或使用你已经保存的密钥。</li>
    <li><a href="codex://settings">打开 Codex 设置 ↗</a>，选择「MCP 服务器」→「添加服务器」。</li>
    <li>名称填 <code>withwind</code>，传输选 <strong>Streamable HTTP</strong>，URL 用上面的服务器地址。若界面支持添加请求头，填 <code>Authorization</code>，值为 <code>Bearer 你的个人密钥</code>。若只显示环境变量字段，填 <code>WITHWIND_MCP_TOKEN</code>，在操作系统的用户环境变量中保存同名变量，值为个人密钥。</li>
    <li>保存并重启 Codex，在新对话输入 <code>/mcp</code> 查看 <code>withwind</code>，再请 Codex 实际调用 <code>withwind_guide</code>。</li>
  </ol>
  <p><a href="https://learn.chatgpt.com/docs/extend/mcp" target="_blank" rel="noopener noreferrer">查看 Codex 官方安装与凭据配置说明 ↗</a></p>
</details><label>全局接入提示词<textarea id="mcp-connection-prompt" readonly rows="6"></textarea></label><div class="mcp-modal-actions"><a href="./skills/withwind-skill/SKILL.md" target="_blank" rel="noopener">阅读 Withwind Skill ↗</a><button data-copy="prompt">复制全局接入提示词</button></div><p class="mcp-fine">只读公共资料，不读取你的账号和私人文件。客户端的 MCP 支持方式不同；图标仅作接入示意，不代表官方合作。</p><p id="mcp-copy-status" role="status" aria-live="polite" aria-atomic="true"></p>`;
 document.body.append(d);mountAccess(d);
 if(!isLoggedIn()){d.querySelectorAll('label,.mcp-modal-actions,[data-member-only]').forEach(el=>el.hidden=true);d.querySelector('.mcp-fine').textContent='登录后可生成 90 天有效的只读接入密钥';}d.querySelector('#mcp-server-url').value=MCP_URL;d.querySelector('textarea').value=CONNECTION_PROMPT;d.querySelector('.mcp-close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});d.addEventListener('close',()=>d.remove());let copyResetTimer;
 d.addEventListener('close',()=>clearTimeout(copyResetTimer));
 d.querySelectorAll('[data-copy]').forEach(button=>button.onclick=async()=>{
   const isPrompt=button.dataset.copy==='prompt';
   const field=d.querySelector(isPrompt?'textarea':'#mcp-server-url');
   const status=d.querySelector('#mcp-copy-status');
   clearTimeout(copyResetTimer);
   d.querySelectorAll('[data-copy]').forEach(item=>item.textContent=item.dataset.copy==='prompt'?'复制全局接入提示词':'复制');
   try{
     await navigator.clipboard.writeText(field.value);
     button.textContent=isPrompt?'✓ 全局接入提示词已复制':'✓ 地址已复制';
     status.dataset.state='success';
     status.textContent=isPrompt?'✓ 已复制。粘贴到 AI 客户端后，按提示保存全局配置并验证。':'✓ MCP 服务器地址已复制。';
     copyResetTimer=setTimeout(()=>{
       button.textContent=isPrompt?'复制全局接入提示词':'复制';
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
