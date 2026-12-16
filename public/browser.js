const rayReady = (async () => {
  const [py, bundle] = await Promise.all([
    loadPyodide({indexURL: new URL('./runtime/',document.baseURI).href}),
    fetch('./content.json').then(r=>r.json())
  ]);
  for(const [file, text] of Object.entries(bundle.files)){
    const path='/ray/'+file;
    py.FS.mkdirTree(path.slice(0,path.lastIndexOf('/')));
    py.FS.writeFile(path,text);
  }
  py.runPython(bundle.engine);
  return py.globals.get('process');
})();
const cloud=createCloud(rayConfig.url,rayConfig.key);
async function cloudView(row){
 const processState=await rayReady;
 if(!row.payload||row.payload.version!==row.revision)throw Error('云端数据版本不匹配');
 return JSON.parse(processState(JSON.stringify(row.payload),''))[1];
}
async function browserRequest(data,version){
 const row=await cloud.read();
 if(!data)return cloudView(row);
 if(row.revision!==version)throw Error('另一设备已更新，请刷新后重试');
 const processState=await rayReady;
 let result;
 try{result=JSON.parse(processState(JSON.stringify(row.payload),JSON.stringify({...data,version})))}
 catch(e){throw Error(e.message.trim().split('\n').pop())}
 await cloud.write(result[0],version);
 document.getElementById('syncStatus').textContent='已保存到云端';
 return result[1];
}
