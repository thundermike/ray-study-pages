const fs=require('node:fs'),assert=require('node:assert/strict');
const {loadPyodide}=require('./public/runtime/pyodide.js');
global.document={baseURI:'https://example.org/ray-study-pages/'};
global.fetch=async()=>({json:async()=>JSON.parse(fs.readFileSync('public/content.json'))});
let row={revision:0,payload:{profile:{T:2},memo:['','','',''],logs:{},week:1,stage:0,previous:{},done:[],archive:[],completed:false,version:0}};
document.getElementById=()=>({});
const mock={read:async()=>row,write:async(payload,revision)=>{assert.equal(row.revision,revision);row={payload,revision:revision+1}}};
const request=new Function('loadPyodide','createCloud','rayConfig',fs.readFileSync('public/browser.js','utf8')+';return browserRequest')(()=>loadPyodide({indexURL:__dirname+'/public/runtime/'}),()=>mock,{});
(async()=>{
 const s=await request();
 assert.equal(s.plan,null);
 assert.equal(Object.keys(s.classes).length,28);
 assert.deepEqual(s.logs,{});
 const data={action:'profile',profile:{G:0,S:0,B:1,E:[2,3],H:[0,1],T:2},memo:['','','','']};
 await request(data,0);
 assert.equal((await request()).plan.schedule.length,7);
 await assert.rejects(request(data,0),/另一设备/);
 console.log('OK: empty profile, 28 lessons, plan, persistence, stale edits');
})().catch(e=>{console.error(e.message);process.exitCode=1});
