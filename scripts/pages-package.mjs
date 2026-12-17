import {readFile,writeFile,readdir,mkdir,copyFile,lstat} from 'node:fs/promises';
import {resolve,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=resolve(fileURLToPath(new URL('..',import.meta.url))),folder=resolve(root,'deploy/github-pages');
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function walk(dir,{skipGit=false}={}){const files=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=resolve(dir,e.name);if(e.isSymbolicLink())throw Error('Symlink forbidden: '+p);if(skipGit&&e.name==='.git'&&e.isDirectory())continue;if(e.isDirectory())files.push(...await walk(p));else if(e.isFile())files.push(p);else throw Error('Unsupported file');}return files;}
export async function audit(){
 const approved=JSON.parse(await readFile(resolve(folder,'approved-files.json'),'utf8'));
 const inventory=[];
 for(const f of approved){const p=resolve(root,f.source);if(!p.startsWith(root+sep)||(await lstat(p)).isSymbolicLink())throw Error('Unsafe source');const bytes=await readFile(p);if(hash(bytes)!==f.sha256)throw Error('File changed since publication review: '+f.source);inventory.push({...f,bytes:bytes.length});}
 const publicSources=new Set(inventory.filter(f=>f.source.startsWith('public/')).map(f=>f.source));
 for(const p of await walk(resolve(root,'public')))if(!publicSources.has(relative(root,p).split(sep).join('/')))throw Error('Unreviewed public source: '+p);
 // CI also refuses tracked files outside the publication allowlist.
 let tracked;try{tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']});}catch{}
 if(tracked){const allowed=new Set([...inventory.map(f=>f.destination),'deploy/github-pages/approved-files.json']);for(const path of tracked.split('\0').filter(Boolean))if(!allowed.has(path))throw Error('Private/unreviewed tracked file: '+path);}
 const out=resolve(root,'dist-pages'),worker=await readFile(resolve(out,'sw.js'),'utf8'),config=JSON.parse(worker.match(/const CONFIG=(.*);\n/)[1]);
 const expected=new Map(config.files.map(f=>[f.url.slice(2),f.revision]));expected.set('sw.js',hash(Buffer.from(worker)));
 const built=[];
 for(const p of await walk(out)){
  const name=relative(out,p).split(sep).join('/'),bytes=await readFile(p);
  if(!/^(?:index\.html|manifest\.webmanifest|sw\.js|beta\.json|assets\/[A-Za-z0-9_./-]+\.(?:js|css|png|webp|svg|mp3|wav|json))$/.test(name)||name.includes('..')||expected.get(name)!==hash(bytes))throw Error('Unreviewed build output: '+name);
  if(name.startsWith('assets/')&&!/\.(js|css)$/.test(name)&&!inventory.some(f=>f.destination==='public/'+name&&f.sha256===hash(bytes)))throw Error('Asset is outside the reviewed source inventory: '+name);
  built.push({path:name,sha256:hash(bytes),bytes:bytes.length});
 }
 if(expected.size!==built.length)throw Error('Offline inventory incomplete');
 const report={version:config.version,buildId:config.buildId,repositoryFiles:inventory.length+1,siteFiles:built.length,siteBytes:built.reduce((n,f)=>n+f.bytes,0),repositoryInventory:inventory,siteInventory:built};
 return report;
}
export async function prepare(){
 const report=await audit(),out=resolve(folder,'repository');await mkdir(out,{recursive:true});if((await lstat(out)).isSymbolicLink())throw Error('Unsafe export directory');
 const expected=new Set([...report.repositoryInventory.map(f=>f.destination),'deploy/github-pages/approved-files.json']);
 for(const p of await walk(out,{skipGit:true}))if(!expected.has(relative(out,p).split(sep).join('/')))throw Error('Unexpected export file; inspect manually: '+p);
 for(const f of report.repositoryInventory){const target=resolve(out,f.destination);await mkdir(resolve(target,'..'),{recursive:true});await copyFile(resolve(root,f.source),target);}
 await copyFile(resolve(folder,'approved-files.json'),resolve(out,'deploy/github-pages/approved-files.json'));
 await writeFile(resolve(folder,'PUBLICATION_AUDIT.json'),JSON.stringify(report,null,2)+'\n');
 console.log(`LOCAL ONLY: ${report.repositoryFiles} repository files, ${report.siteFiles} site files; no push or deployment performed.`);return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.includes('--audit')){const r=await audit();console.log(`PASS: reviewed ${r.repositoryFiles} repository files and ${r.siteFiles} deployed files; build ${r.buildId}`);}else await prepare();
}
