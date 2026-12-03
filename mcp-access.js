import {api} from './auth-client.js?v=20261202-workspace23';
import {isLoggedIn} from './sandbox.js?v=20261202-workspace23';
export function mountAccess(dialog) {
  const panel=document.createElement('section');panel.className='mcp-access';dialog.querySelector('.mcp-fine').before(panel);
  const render=async()=>{
    panel.replaceChildren();
    if(!isLoggedIn()){
      const link=document.createElement('a');link.href='login.html?next=mcp.html';link.textContent='登录后接入 MCP';panel.append(link);return;
    }
    const status=document.createElement('p');panel.append(status);
    try{
      const data=await api('mcp-key');
      status.textContent=data.expires?'当前密钥有效至 '+new Date(data.expires).toLocaleDateString():'创建个人只读密钥，填入支持 Bearer Token 的 MCP 客户端';
      const issue=document.createElement('button');issue.type='button';issue.textContent=data.expires?'更换密钥':'生成接入密钥';panel.append(issue);
      issue.onclick=async()=>{
        if(data.expires&&!confirm('更换将立即停用当前密钥，继续吗？'))return;
        issue.disabled=true;
        try{const result=await api('mcp-key?action=issue',{method:'POST'});await render();
          const input=document.createElement('input');input.type='password';input.readOnly=true;input.value=result.token;input.setAttribute('aria-label','MCP 只读密钥');
          const copy=document.createElement('button');copy.type='button';copy.textContent='复制密钥';copy.onclick=async()=>{try{await navigator.clipboard.writeText(input.value);copy.textContent='已复制';}catch{input.type='text';input.select();}};
          const hint=document.createElement('p');hint.textContent='仅显示一次。将其填入客户端的 Bearer Token 字段，或设为 Authorization 请求头的 Bearer 值。';panel.append(hint,input,copy);
        }catch(e){status.textContent=e.message;issue.disabled=false;}
      };
      if(data.expires){const revoke=document.createElement('button');revoke.type='button';revoke.textContent='撤销密钥';revoke.onclick=async()=>{if(!confirm('撤销后，已配置的客户端将失去接入权限。继续吗？'))return;revoke.disabled=true;try{await api('mcp-key?action=revoke',{method:'POST'});await render();}catch(e){status.textContent=e.message;revoke.disabled=false;}};panel.append(revoke);}
    }catch(e){status.textContent=e.message;}
  };void render();
}