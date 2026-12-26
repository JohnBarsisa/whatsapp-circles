'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),{execFile}=require('node:child_process');
const {extract,ImportError}=require('./backup.cjs');
const {promisify}=require('node:util');
const command=promisify(execFile);
async function choose(){
  if(process.platform!=='win32')throw new ImportError('The native file chooser requires Windows. Use CSV here.');
  const script=String.raw`
    $ErrorActionPreference='Stop'
    [Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
    Add-Type -AssemblyName System.Windows.Forms
    $dialog=New-Object System.Windows.Forms.OpenFileDialog
    $dialog.Title='Select the Apple backup Manifest.db or WhatsApp ChatStorage.sqlite'
    $dialog.Filter='Supported databases|Manifest.db;ChatStorage.sqlite'
    $root=Join-Path $env:USERPROFILE 'Apple\MobileSync\Backup'
    if (!(Test-Path -LiteralPath $root)) { $root=Join-Path $env:APPDATA 'Apple Computer\MobileSync\Backup' }
    if (Test-Path -LiteralPath $root) { $dialog.InitialDirectory=$root }
    $owner=New-Object System.Windows.Forms.Form
    $owner.TopMost=$true
    if($dialog.ShowDialog($owner) -eq 'OK'){[Console]::Write($dialog.FileName)}
    $dialog.Dispose()
    $owner.Dispose()
  `;
  try{
    const {stdout}=await command('powershell.exe',['-NoProfile','-STA','-Command',script],{windowsHide:true,encoding:'utf8'});
    return stdout.trim()
  }catch{throw new ImportError('Windows could not open the file picker. Check Windows PowerShell availability or use CSV.')}
}
function launch(picker=choose){
  const prefix='/'+crypto.randomBytes(24).toString('hex')+'/';
  const cloud=require('./cloud.cjs'),api=cloud.gateway();
  const files=['signals.js','guide.js','writing.js','business.js','index.html','style.css','app.js','core.js','bulk.js','import.js','season.js','workspace.js','folder.js','reader.js','excel.js','app.webmanifest','icon-192.png','icon-512.png'];
  let busy=false;
  const server=http.createServer(async(req,res)=>{
    const host='127.0.0.1:'+server.address().port;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('Referrer-Policy','no-referrer');
    const fail=code=>{res.writeHead(code);res.end()};
    if(req.headers.host!==host||!req.url.startsWith(prefix))return fail(404);
    const name=req.url.slice(prefix.length)||'index.html';
    if(name==='business'){
      if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-circles']!=='local')return fail(403);
      return cloud.handle(req,res,api)
    }
    if(name==='read-backup'){
      if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-circles']!=='local')return fail(403);
      if(busy)return fail(409);
      busy=true;
      res.setHeader('Content-Type','application/json; charset=utf-8');
      try{
        const file=await picker();
        if(!file){res.end(JSON.stringify({cancelled:true}));return}
        res.end(JSON.stringify(extract(file)))
      }catch(e){
        res.end(JSON.stringify({error:e instanceof ImportError?e.message:'The database could not be read. Check that the backup has finished, or import an iMazing CSV.'}))
      }finally{busy=false}
      return
    }
    if(req.method!=='GET'||!files.includes(name))return fail(404);
    if(name.endsWith('.png')){res.setHeader('Content-Type','image/png');res.end(fs.readFileSync(path.join(__dirname,'docs',name)));return}
    const mime=name.endsWith('webmanifest')?'application/manifest+json':name.endsWith('html')?'text/html':name.endsWith('css')?'text/css':'text/javascript';
    res.setHeader('Content-Type',mime+'; charset=utf-8');
    let body=fs.readFileSync(path.join(__dirname,'docs',name),'utf8');
    if(name==='index.html')body=body.replace("connect-src 'none'","connect-src 'self'").replace('<head>','<head><meta name="circles-desktop" content="windows">');
    res.end(body)
  });
  return new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen(0,'127.0.0.1',()=>resolve({server,url:'http://127.0.0.1:'+server.address().port+prefix}))
  })
}
if(require.main===module){
  launch().then(({url})=>{
    console.log('Circles V4 is running on this PC. Keep this window open.\n'+url+'\nPress Ctrl+C after saving your encrypted list.');
    if(process.platform==='win32')execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],err=>{if(err)console.log('Open the local link shown above in Edge or Chrome.')})
  }).catch(()=>{console.error('Could not start Circles. Check that the app was extracted and Node.js 24 LTS is installed.');process.exitCode=1})
}
module.exports={launch};
