import path from 'node:path';
import fs from 'node:fs';
import {root,python,run} from './runtime.mjs';
const directory=process.env.AMOST_SKILL_LIBRARY;
if(directory&&!fs.existsSync(directory))throw Error('AMOST_SKILL_LIBRARY does not exist.');
run(python(),['-X','utf8',path.join(root,'scripts/export_skill_catalog.py')]);
