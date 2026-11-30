import fs from 'node:fs';
import {build} from 'vite';
await build();
fs.copyFileSync('dist/html/index.html','dist/index.html');
fs.mkdirSync('dist/library',{recursive:true});
fs.copyFileSync('dist/html/library.html','dist/library/index.html');
if(fs.existsSync('.openai/hosting.json')){
  fs.mkdirSync('dist/.openai',{recursive:true});
  fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
}
console.log('Built landing page, library route and Sites manifest.');
