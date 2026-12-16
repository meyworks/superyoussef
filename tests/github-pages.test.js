import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import config from '../vite.config.js';
test('Pages uses the actual repository name while local builds keep their existing scope',async()=>{
 const pages=config({command:'build',mode:'github-pages'}),local=config({command:'build',mode:'production'});
 assert.equal(pages.base,'/superyoussef/');assert.equal(pages.build.outDir,'dist-pages');assert.equal(local.base,'./');assert.equal(local.build.outDir,'dist');
});
test('service worker and manifest retain directory-relative identity and cache URLs',async()=>{
 const m=JSON.parse(await readFile('public/manifest.webmanifest','utf8')),root=new URL('https://meyworks.github.io/superyoussef/manifest.webmanifest');
 for(const value of [m.id,m.start_url,m.scope,...m.icons.map(i=>i.src)])assert(new URL(value,root).pathname.startsWith('/superyoussef/'));
 const template=await readFile('scripts/sw-template.js','utf8');assert.match(template,/new URL\('\.\/',self.location.href\)/);assert.match(template,/if\(!response.ok\|\|response.redirected\)/);
});
test('Pages workflow deploys only the audited production artifact',async()=>{
 const workflow=await readFile('.github/workflows/pages.yml','utf8');assert.match(workflow,/run: npm test/);assert.match(workflow,/run: npm run audit:pages/);assert.match(workflow,/path: dist-pages/);assert(!workflow.includes('path: .\n'));assert(!workflow.includes('pull_request_target'));
});
