import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {root} from './runtime.mjs';
let timer,running=false,dirty=false;
function trigger(){dirty=true;clearTimeout(timer);timer=setTimeout(sync,8000);}
function sync(){if(running)return;dirty=false;running=true;const p=spawn(process.execPath,['scripts/sync-github.mjs'],{cwd:root,stdio:'inherit',windowsHide:true});p.on('exit',code=>{running=false;console.log(code===0?'Sync completed.':'Sync needs attention; changes remain safely prepared.');if(dirty)trigger();});}
const ignored=/^(?:node_modules|dist|\.git|\.sync-state)(?:[\\/]|$)|^asset[\\/](?:downloads[\\/]|catalog\.json$)/;
fs.watch(root,{recursive:true},(event,file)=>{if(file&&!ignored.test(String(file)))trigger();});
const library=process.env.AMOST_SKILL_LIBRARY||path.join(os.homedir(),'Desktop/video skill');
if(fs.existsSync(library))fs.watch(library,{recursive:true},(event,file)=>{if(file&&!String(file).includes('updated.zip'))trigger();});
console.log('Watching website and desktop skills. Requires local Git authentication to push; Ctrl+C stops.');
