const fs=require('node:fs'),assert=require('node:assert/strict');
const {loadPyodide}=require('./public/runtime/pyodide.js');
global.document={baseURI:'https://example.org/ray-study-pages/'};
global.fetch=async()=>({json:async()=>JSON.parse(fs.readFileSync('public/content.json'))});
const storage=new Map();
global.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
const request=new Function('loadPyodide',fs.readFileSync('public/browser.js','utf8')+';return browserRequest')(()=>loadPyodide({indexURL:__dirname+'/public/runtime/'}));
(async()=>{
 const s=await request();
 assert.equal(s.plan,null);
 assert.equal(Object.keys(s.classes).length,28);
 assert.deepEqual(s.logs,{});
 const data={action:'profile',profile:{G:0,S:0,B:1,E:[2,3],H:[0,1],T:2},memo:['','','','']};
 await request(data,0);
 assert.equal((await request()).plan.schedule.length,7);
 await assert.rejects(request(data,0),/其他页面/);
 console.log('OK: empty profile, 28 lessons, plan, persistence, stale edits');
})().catch(e=>{console.error(e.message);process.exitCode=1});
