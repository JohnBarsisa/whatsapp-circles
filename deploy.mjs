import {execFileSync} from 'node:child_process';
import {mkdtempSync,copyFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const src=fileURLToPath(new URL('.',import.meta.url));
const args=process.argv.slice(2);
if(args.length!==1||!['--public','--private','--check'].includes(args[0])){
  console.log('Use node deploy.mjs --check, --private or --public. Pages normally publishes a public website with either option.');
  process.exit(2);
}
const folder=mkdtempSync(join(tmpdir(),'whatsapp-circles-'));
mkdirSync(join(folder,'docs'));
for(const file of ['cloud.cjs','v4.test.cjs','docs/signals.js','docs/guide.js','docs/writing.js','docs/business.js','docs/index.html','docs/style.css','docs/app.js','docs/core.js','docs/sw.js','docs/reader.js','docs/workspace.js','docs/season.js','docs/excel.js','docs/folder.js','docs/icon-192.png','docs/icon-512.png','docs/app.webmanifest','docs/bulk.js','docs/import.js','backup.cjs','desktop.cjs','Start-Circles.cmd','v2.test.cjs','v3.test.cjs','README.md','test.js','deploy.mjs','.gitignore']){
  copyFileSync(join(src,file),join(folder,file))
}
writeFileSync(join(folder,'docs','.nojekyll'),'');
const run=(bin,argv,input)=>execFileSync(bin,argv,{cwd:folder,stdio:[input?'pipe':'ignore','inherit','inherit'],input});
run(process.execPath,['--check','docs/app.js']);
run(process.execPath,['--test','test.js','v2.test.cjs','v3.test.cjs','v4.test.cjs']);
run('git',['init','-b','main']);
run('git',['add','--','docs','README.md','test.js','deploy.mjs','.gitignore','cloud.cjs','backup.cjs','desktop.cjs','Start-Circles.cmd','v2.test.cjs','v3.test.cjs','v4.test.cjs']);
run('git',['status','--short']);
console.log('Prepared clean source in',folder);
if(args[0]==='--check')process.exit(0);
const owner=execFileSync('gh',['api','user','--jq','.login'],{encoding:'utf8',cwd:folder}).trim();
if(!/^[a-zA-Z0-9-]+$/.test(owner))throw Error('Check GitHub sign-in.');
const repo=owner+'/whatsapp-circles';
console.log('Creating',repo,args[0]);
run('git',['-c','user.name='+owner,'-c','user.email='+owner+'@users.noreply.github.com','commit','-m','Add Circles personal greeting organiser']);
run('gh',['repo','create',repo,args[0],'--source=.','--remote=origin','--push']);
console.log('Repository created. If Pages setup fails, choose Settings → Pages → Deploy from a branch → main → /docs.');
run('gh',['api','--method','POST','repos/'+repo+'/pages','--input','-'],JSON.stringify({source:{branch:'main',path:'/docs'}}));
console.log('Check the deployment status at https://github.com/'+repo+'/settings/pages');
