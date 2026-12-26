'use strict';
let cancelScan=null;
function readSnapshot(file,task,status){
  if(!file?.size)throw Error('Empty database. Select a completed backup.');
  return new Promise((resolve,reject)=>{
    const worker=new Worker('./reader.js');
    function finish(value,err){worker.terminate();cancelScan=null;err?reject(Error(err)):resolve(value)}
    cancelScan=()=>finish(null,'Scan cancelled.');
    worker.onmessage=({data})=>{
      if(data.progress){status.textContent=data.progress;return}
      finish(data.result,data.error)
    };
    worker.onerror=()=>finish(null,'The reader could not start. Refresh this site or use CSV.');
    worker.postMessage({file,task,now:today()})
  })
}
async function findBackup(dir,status){
  const get=async(root,name)=>{
    try{return await (await root.getFileHandle(name)).getFile()}
    catch(e){if(e.name==='NotFoundError')return null;throw e}
  };
  const manifestFile=await get(dir,'Manifest.db');
  if(!manifestFile)throw Error('Select the individual device folder containing Manifest.db, one level below Backup.');
  if((await get(dir,'Manifest.db-wal'))?.size)throw Error('The backup index still has a journal. Wait for it to finish or use the Windows reader.');
  if(!status.isConnected)return;
  status.textContent='Reading the backup index locally…';
  const info=await readSnapshot(manifestFile,'index',status);
  async function fileFor(name){
    let file;
    try{file=await get(await dir.getDirectoryHandle(name.slice(0,2)),name)}
    catch(e){if(e.name!=='NotFoundError')throw e}
    file=file||await get(dir,name);
    if(!file)throw Error('A WhatsApp file is missing. Choose the complete device backup folder.');
    return file
  }
  if(info.wal&&(await fileFor(info.wal)).size)throw Error('This backup contains a separate WhatsApp journal. Use the Windows reader or CSV for a consistent snapshot.');
  return await fileFor(info.file)
}
async function browserBackup(mode,status,source={}){
  let file;
  if(mode==='folder'||mode==='refresh'){
    if(!window.showDirectoryPicker)throw Error('Use Chrome or Edge on your computer to choose a backup folder, or import CSV.');
    status.textContent='Select the device folder containing Manifest.db.';
    const dir=mode==='refresh'?source.dir:await window.showDirectoryPicker({mode:'read'});
    if(!dir)throw Error('Select the backup folder again.');
    if(mode==='refresh'&&dir.requestPermission&&await dir.requestPermission({mode:'read'})!=='granted')throw Error('Folder permission expired. Select it again.');
    source.dir=dir;
    file=await findBackup(dir,status)
  }else{
    const selected=Array.from($('#dbFile').files);
    if(selected.some(x=>/-wal$/i.test(x.name)&&x.size))throw Error('Use the Windows reader for a database with an active journal.');
    file=selected.find(x=>/^ChatStorage\.sqlite$/i.test(x.name));
    if(!file)throw Error('Choose a standalone ChatStorage.sqlite file.');
  }
  if(!status.isConnected)return;
  status.textContent='Reading WhatsApp activity locally…';
  const result=await readSnapshot(file,'chat',status);
  for(const x of result.entries){
    if(x.phone&&normal(x.phone)!==x.phone){x.phone='';x.uncertain=true}
  }
  return result
}
