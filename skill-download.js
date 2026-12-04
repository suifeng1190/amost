import JSZip from './vendor/zip.js';
export function addPublicSkill(zip,skill,prefix=''){
  const name=skill.callName||skill.id;
  if(skill.installGuide){zip.file(prefix+'SKILL.md',skill.body);zip.file(prefix+'README.md',skill.name+'\n\n'+skill.description+'\n\n官方来源 '+skill.source+'\n');return;}
  if(name==='withwind-skill'){zip.file(prefix+'SKILL.md',skill.body);zip.file(prefix+'README.md','# Withwind Skill\n\n完整参考资料：https://github.com/suifeng1190/amost/tree/main/skills/withwind-skill\nMCP：https://mcp.withwind.cn/mcp\n');return;}
  const source=skill.source||(name.startsWith('remotion-')?'https://github.com/remotion-dev/skills':name==='find-skills'?'https://github.com/vercel-labs/skills/tree/main/skills/find-skills':'');
  const description=skill.description.replace(/包含.*(?:源码|版本|安装脚本).*$/,'从官方资料安装并集成到项目');
  const manifest=`---\nname: ${name}\ndescription: ${JSON.stringify(description)}\n---\n\n# ${skill.name}\n\n${description}\n\n## 执行步骤\n\n1. 阅读当前项目的 README、运行环境和依赖\n2. ${source?'打开官方资料 '+source+'，按官方安装流程获取组件、依赖和示例':'确认用户已有的本地技能或查找上游官方仓库，再按照官方安装流程获取依赖'}\n3. 根据项目的语言与样式方案选择合适版本，实际接入页面或工程\n4. 运行项目检查并验证效果、键盘操作和移动端\n5. 保留上游许可，不将受限组件原件重新打包分发\n\n## 包的范围\n\n这是可导入的技能安装指引，不含第三方组件源码或私人原件。组件与其他依赖通过官方渠道安装。\n`;
  zip.file(prefix+'SKILL.md',manifest);
  zip.file(prefix+'README.md',`# ${skill.name}\n\n把本目录放入宿主 Agent 的技能目录，并按宿主要求刷新技能\n\n调用：使用 $${name}\n\n本包提供技能安装指引，第三方源码和依赖按 SKILL.md 从官方渠道获取\n${source?'\n官方资料：'+source+'\n':''}`);
  zip.file(prefix+'skill.json',JSON.stringify({name,description,source,format:'amost-install-guide/1',containsThirdPartySource:false},null,2));
}
export async function publicSkillBlob(skill){const zip=new JSZip();if(['withwind-skill','vscode-web-editor','vscode-environment-setup'].includes(skill.callName||skill.id)){const id=skill.callName||skill.id;const files=id==='vscode-environment-setup'?['SKILL.md','references/languages.md','references/workflow.md','scripts/Inspect-Environment.ps1']:id==='withwind-skill'?['SKILL.md','agents/openai.yaml','references/site-map.md','references/examples.md','references/mcp.md']:['SKILL.md','references/integration.md','scripts/build.mjs','assets/workbench-editor.js','assets/python-diagnostics.worker.js','assets/create-files.js','assets/create-files.css','assets/create-runtime.js','references/workspace.md'];for(const path of files){const response=await fetch('./skills/'+id+'/'+path);if(!response.ok)throw Error('Withwind 技能参考文件读取失败');zip.file(path,await response.text());}}else addPublicSkill(zip,skill);return zip.generateAsync({type:'blob',compression:'DEFLATE'});}
