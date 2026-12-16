import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {initial,SAVE_KEY,addEntry} from '../../src/domain.js';
const root=resolve('dist-pages'),evidence=resolve('qa/github-pages');await mkdir(evidence,{recursive:true});
const original=await readFile(resolve(root,'sw.js'),'utf8'),config=JSON.parse(original.match(/const CONFIG=(.*);\n/)[1]);let update=false,requests=[];
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');requests.push(u.pathname);if(!u.pathname.startsWith('/superyoussef/'))throw Error();
 let path=resolve(root,'.'+decodeURIComponent(u.pathname.slice('/superyoussef'.length)));if(path!==root&&!path.startsWith(root+sep))throw Error();if((await stat(path)).isDirectory())path=resolve(path,'index.html');let bytes=await readFile(path);
 if(update&&path.endsWith('sw.js')){const next=structuredClone(config);next.buildId+='-update-test';const f=next.files.find(f=>f.url==='./beta.json');f.revision=createHash('sha256').update('update-test').digest('hex');bytes=Buffer.from(original.replace(/const CONFIG=.*;\n/,`const CONFIG=${JSON.stringify(next)};\n`));}
 if(update&&path.endsWith('beta.json'))bytes=Buffer.from(JSON.stringify({version:config.version,buildId:config.buildId+'-update-test'}));
 res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(bytes);
 }catch{res.writeHead(404);res.end('Not found');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://localhost:${server.address().port}/superyoussef/`;
const report={target:'https://meyworks.github.io/superyoussef/',local:base,buildId:config.buildId,checks:[],errors:[],externalRequests:[],failures:[]};
const context=await chromium.launchPersistentContext(resolve(evidence,'chrome-profile'),{channel:'chrome',viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
const page=await context.newPage();page.setDefaultTimeout(25000);page.on('pageerror',e=>report.errors.push(e.stack));page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==new URL(base).origin)report.externalRequests.push(r.url());});
const seed=initial();Object.assign(seed.settings,{pin:'2468',audio:false,voice:false,reducedMotion:true});seed.roomLayout.legacy='preserved';seed.adventureProgress.checkpoint=5;addEntry(seed,'apple',new Date(),true);seed.inventory=[{id:'dino-egg',earnedAt:new Date().toISOString(),stage:0,placed:true}];
await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key:SAVE_KEY,seed});
const tap=async selector=>{await page.locator(selector).tap();await page.waitForTimeout(220);};
const device=async()=>{await tap('#settings-open');await tap('#device-parent-open');await page.locator('#parent-pin').fill('2468');await tap('#parent-continue');};
const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEY);
try{
 await page.goto(base);await page.locator('#nav-room').waitFor();
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;const deadline=Date.now()+120000;while(Date.now()<deadline){for(const name of await caches.keys()){const c=await caches.open(name);if(await c.match(new URL('__offline_manifest__',location.href)))return;}await new Promise(r=>setTimeout(r,200));}throw Error('Offline caching timeout');});
 await page.reload();await page.locator('#nav-room').waitFor();
 const cdp=await context.newCDPSession(page);report.installability=await cdp.send('Page.getInstallabilityErrors');assert.deepEqual(report.installability.installabilityErrors,[]);
 const manifest=await cdp.send('Page.getAppManifest');assert.equal(manifest.errors.length,0);const m=JSON.parse(manifest.data);for(const path of [m.id,m.start_url,m.scope,...m.icons.map(i=>i.src)])assert(new URL(path,manifest.url).pathname.startsWith('/superyoussef/'));
 assert.equal(await page.evaluate(()=>new URL(navigator.serviceWorker.controller.scriptURL).pathname),'/superyoussef/sw.js');
 assert(!requests.some(p=>!p.startsWith('/superyoussef/')));report.checks.push('Chrome installability, icons, manifest identity, service worker and every game request use /superyoussef/');
 await tap('#nav-room');await page.screenshot({path:resolve(evidence,'room.png')});
 for(const [width,height]of [[320,568],[360,640],[360,800],[390,844],[412,915],[430,932],[1280,900]]){await page.setViewportSize({width,height});await page.waitForTimeout(100);assert(await page.locator('#nav-home').isVisible());assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 await page.setViewportSize({width:390,height:844});report.checks.push('Room remains accessible after seven mobile/desktop viewport changes');
 await device();const downloading=page.waitForEvent('download');await tap('#backup-download');const downloaded=await downloading,backup=JSON.parse(await readFile(await downloaded.path(),'utf8'));assert.equal(backup.save.roomLayout.legacy,'preserved');assert.equal(backup.save.diaryEntries.length,1);
 await page.locator('#backup-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('invalid')});await page.waitForTimeout(200);assert.equal((await save()).roomLayout.legacy,'preserved');backup.save.roomLayout.restoreCheck=true;
 await page.locator('#backup-file').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});assert(await page.locator('#restore-confirm').isDisabled());await tap('label:has(#restore-approved)');await tap('#restore-confirm');await page.locator('#nav-room').waitFor();assert.equal((await save()).roomLayout.restoreCheck,true);
 await device();await tap('#backup-previous');await tap('#restore-previous-confirm');await page.locator('#nav-room').waitFor();assert.equal((await save()).roomLayout.restoreCheck,undefined);report.checks.push('Parent backup download, rejected invalid import, confirmed restore and reversible recovery work under /superyoussef/');
 await context.setOffline(true);await page.reload();await page.locator('#nav-room').waitFor();assert.equal((await save()).roomLayout.legacy,'preserved');await tap('#nav-fridge');await tap('#fridge-door-toggle');await page.waitForTimeout(400);await page.screenshot({path:resolve(evidence,'offline-fridge.png')});await tap('#food-carrot');await page.waitForSelector('#shell[data-screen="TummyWorld"]');await page.waitForTimeout(700);await page.screenshot({path:resolve(evidence,'offline-tummy.png')});
 await tap('#night-access');await page.screenshot({path:resolve(evidence,'offline-portal.png')});await tap('#portal-start');await page.locator('#story-continue').waitFor();await tap('#story-continue');for(const i of [0,1,2])await tap('#rescue-knot-'+i);await page.locator('#reward-room').waitFor();await tap('#reward-room');await page.locator('#room-egg:not([hidden])').waitFor();await page.screenshot({path:resolve(evidence,'offline-reward.png')});
 assert.equal((await save()).diaryEntries.length,1);assert.equal((await save()).inventory.length,1);report.checks.push('Cold offline Room, draggable-food screen, tap feeding, Tummy World, portal, checkpoint rescue, reward and persistent egg work');
 const audio=await page.evaluate(async()=>{const r=await fetch('./assets/adventure/voices/storyParty.mp3',{headers:{Range:'bytes=0-99'}});return {status:r.status,bytes:(await r.arrayBuffer()).byteLength};});assert.deepEqual(audio,{status:206,bytes:100});report.checks.push('Offline Egyptian Arabic audio supports byte ranges under the repository path');
 await context.setOffline(false);await tap('#nav-home');await device();const before=await save();update=true;requests=[];await tap('#beta-check');await page.locator('#beta-update:not([disabled])').waitFor({timeout:120000});await tap('#beta-update');await page.locator('#nav-room').waitFor();const after=await save();assert.deepEqual(after.diaryEntries,before.diaryEntries);assert.deepEqual(after.inventory,before.inventory);assert.equal(after.roomLayout.legacy,'preserved');assert(requests.filter(p=>!p.endsWith('/sw.js')).length<15);report.updateRequests=requests;report.checks.push('Parent-approved update reuses cached assets and preserves old save fields, food diary and rewards');
 await context.setOffline(true);await page.reload();await page.locator('#nav-room').waitFor();assert.equal((await save()).roomLayout.legacy,'preserved');report.checks.push('Updated PWA reloads offline with unchanged save compatibility');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.externalRequests,[]);
}catch(e){report.failures.push(e.stack);await page.screenshot({path:resolve(evidence,'failure.png')}).catch(()=>{});process.exitCode=1;}finally{await context.close();server.close();await writeFile(resolve(evidence,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
