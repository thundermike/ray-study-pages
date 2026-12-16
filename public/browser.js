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
async function browserRequest(data,version){
  const processState=await rayReady;
  const key='ray-study-pages:v1';
  const apply=()=>{
    try {
      const [saved,view]=JSON.parse(processState(localStorage.getItem(key)||'',data?JSON.stringify({...data,version}):''));
      if(data)localStorage.setItem(key,JSON.stringify(saved));
      return view;
    } catch(e) {
      if(e.name==='PythonError')throw Error(e.message.trim().split('\n').pop());
      throw e;
    }
  };
  return navigator.locks?navigator.locks.request(key,apply):apply();
}
