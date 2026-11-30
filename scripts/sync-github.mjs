import path from 'node:path';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {root,run} from './runtime.mjs';

run(process.execPath,['scripts/sync-skills.mjs']);
run(process.execPath,['scripts/prepare-public.mjs']);
if(process.argv.includes('--prepare-only'))process.exit(0);
const stage=path.join(root,'.sync-state/public-repo');
const remote='https://github.com/suifeng1190/amost.git';
const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'};
function git(args,check=true){const r=spawnSync('git',args,{cwd:stage,env,encoding:'utf8',windowsHide:true});if(check&&(r.error||r.status!==0))throw Error(r.stderr||r.error?.message||'git failed');return r;}
try{
 if(!fs.existsSync(path.join(stage,'.git'))){git(['init','-b','main']);git(['remote','add','origin',remote]);}
 const url=git(['remote','get-url','origin']).stdout.trim();if(url!==remote)throw Error('Unexpected remote; refusing to push.');
 git(['fetch','origin','main']);
 const remoteHead=git(['rev-parse','origin/main']).stdout.trim();
 const local=git(['rev-parse','HEAD'],false);
 if(local.status!==0)git(['reset','--mixed',remoteHead]);
 else if(local.stdout.trim()!==remoteHead){const ahead=git(['merge-base','--is-ancestor',remoteHead,'HEAD'],false);if(ahead.status!==0)throw Error('Remote changed; inspect differences and reconcile before syncing.');}
 git(['add','--all']);
 if(git(['diff','--cached','--quiet'],false).status===1)git(['-c','user.name=TMY Skill Orbit','-c','user.email=sites@users.noreply.openai.com','commit','-m','Update website and public skill catalog']);
 git(['push','origin','HEAD:main']);
 const head=git(['rev-parse','HEAD']).stdout.trim();
 console.log('GitHub synchronized:',remote,head);
}catch(error){
 console.error('Public files are prepared but GitHub push is NOT confirmed. '+error.message);
 console.error('Complete Git/Git Credential Manager login, or let Codex upload .sync-state/github-tree.json with its connected GitHub tools.');
 process.exitCode=2;
}
