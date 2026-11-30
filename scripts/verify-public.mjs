import fs from 'node:fs';
import assert from 'node:assert/strict';
const data=JSON.parse(fs.readFileSync('asset/catalog.json','utf8'));
assert.equal(data.visibility,'public');
assert.equal(data.skills.length,data.total);
assert.equal(data.categories.reduce((n,c)=>n+c.count,0),data.total);
for(const s of data.skills){assert.deepEqual(s.parts,[]);assert.equal(s.downloadAvailable,false);assert(!s.body.startsWith('---'));assert(s.callName&&s.description);}
assert(!fs.existsSync('asset/downloads'));
assert(!fs.existsSync('.env'));
assert(fs.existsSync('dist/index.html')&&fs.existsSync('dist/library/index.html'));
const js=fs.readdirSync('dist/js').filter(p=>p.endsWith('.js')).map(p=>fs.readFileSync('dist/js/'+p,'utf8')).join('\n');
assert(!js.includes('/qa-library'));
console.log(`Public build verified: ${data.total} directory entries, ${data.categories.length} categories, no private skill packages.`);
