import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {root} from './runtime.mjs';

const stage=path.join(root,'.sync-state/public-repo');fs.mkdirSync(stage,{recursive:true});
const source=JSON.parse(fs.readFileSync(path.join(root,'asset/catalog.json'),'utf8'));
const skills=source.skills.map(s=>({id:s.id,name:s.name,callName:s.callName,categoryId:s.categoryId,category:s.category,description:s.description,tags:s.tags||[],source:s.source,files:s.files,bytes:s.bytes,parts:[],downloadAvailable:false,body:`# ${s.name}\n\n调用：$${s.callName}\n\n${s.description}\n\n本公开仓库仅包含网页与技能目录，不包含私人技能原件或完整组件包。请使用官方来源安装，或在个人本地导入已有 ZIP。\n${s.source||''}`}));
const catalog={updatedAt:source.updatedAt,total:skills.length,categories:source.categories,visibility:'public',skills};
const files=new Map();
function add(rel,data){files.set(rel,Buffer.isBuffer(data)?data:Buffer.from(data));}
function collect(dir){const full=path.join(root,dir);for(const entry of fs.readdirSync(full,{withFileTypes:true})){const rel=dir+'/'+entry.name;if(entry.isDirectory())collect(rel);else if(!entry.name.startsWith('.')&&!/\.(?:zip|part\d+|log|pem|key)$/i.test(entry.name))add(rel,fs.readFileSync(path.join(root,rel)));}}
collect('scripts');
for(const name of fs.readdirSync(root))if(/\.(?:html|js|css)$/.test(name))add(name,fs.readFileSync(path.join(root,name)));
if(fs.existsSync(path.join(root,'.github')))collect('.github');
for(const name of ['package.json','package-lock.json','vite.config.js','AGENTS.md'])if(fs.existsSync(path.join(root,name)))add(name,fs.readFileSync(path.join(root,name)));
add('asset/catalog.json',JSON.stringify(catalog));add('asset/favicon.svg',fs.readFileSync(path.join(root,'asset/favicon.svg')));
const ownSkill=path.join(root,'skills/magnetic-button');if(fs.existsSync(ownSkill))collect('skills');
const readmeTemplate=fs.existsSync(path.join(root,'PUBLIC-README.md'))?'PUBLIC-README.md':'README.md';
add('README.md',fs.readFileSync(path.join(root,readmeTemplate),'utf8').replace(/当前目录包含 \*\*\d+ 个技能、\d+ 类\*\*/,`当前目录包含 **${skills.length} 个技能、${source.categories.length} 类**`));
add('.gitignore','node_modules/\ndist/\n.sync-state/\n.amost-local.json\n.env\n.env.*\n*.log\n.openai/\n');
const previousFile=path.join(root,'.sync-state/public-files.json');
const previous=fs.existsSync(previousFile)?JSON.parse(fs.readFileSync(previousFile,'utf8')):[];
for(const old of previous){if(files.has(old))continue;const p=path.resolve(stage,old);if(p.startsWith(stage+path.sep)&&fs.existsSync(p))fs.renameSync(p,path.join(root,'.sync-state','removed-'+Date.now()+'-'+path.basename(old)));}
for(const [rel,data] of files){const dest=path.join(stage,rel);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
fs.writeFileSync(previousFile,JSON.stringify([...files.keys()]));
const treeElements=[...files].map(([path,data])=>({path,mode:'100644',type:'blob',content:data.toString('utf8')}));
const report={repository:'suifeng1190/amost',visibility:'public',stage,skillCount:skills.length,categoryCount:source.categories.length,files:[...files].map(([path,b])=>({path,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')}))};
fs.writeFileSync(path.join(root,'.sync-state/github-tree.json'),JSON.stringify(treeElements));
fs.writeFileSync(path.join(root,'.sync-state/public-report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({stage,files:files.size,skills:skills.length,categories:source.categories.length,bytes:[...files.values()].reduce((n,b)=>n+b.length,0)}));
