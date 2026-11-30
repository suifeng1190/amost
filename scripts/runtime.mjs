import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
export const root=path.resolve(import.meta.dirname,'..');
export const config=fs.existsSync(path.join(root,'.amost-local.json'))?JSON.parse(fs.readFileSync(path.join(root,'.amost-local.json'),'utf8')):{};
export function python(){if(process.env.AMOST_PYTHON||config.python)return process.env.AMOST_PYTHON||config.python;const userPythons=path.join(os.homedir(),'AppData/Local/Python');if(fs.existsSync(userPythons)){const name=fs.readdirSync(userPythons).find(n=>n.startsWith('pythoncore-')&&fs.existsSync(path.join(userPythons,n,'python.exe')));if(name)return path.join(userPythons,name,'python.exe');}return process.platform==='win32'?'python':'python3';}
export function run(command,args,options={}){const r=spawnSync(command,args,{cwd:root,stdio:'inherit',windowsHide:true,...options});if(r.error)throw r.error;if(r.status!==0)throw Error(`${command} failed (${r.status})`);return r;}
