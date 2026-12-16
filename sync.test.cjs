const assert=require('node:assert/strict');
const make=require('./public/cloud.js');
let row={revision:0,payload:null};
const api=async(url,options)=>{
 const {method,headers,body}=options;
 if(url.includes('/auth/v1/token'))return Response.json({access_token:'session',expires_in:3600,user:{id:'owner'}});
 assert.equal(headers.Authorization,'Bearer session');
 if(method==='PATCH'){
  if(!url.includes('revision=eq.'+row.revision))return Response.json([]);
  row=JSON.parse(body);
 }
 return Response.json([row]);
};
(async()=>{
 const [a,b]=[1,2].map(()=>make('https://example.supabase.co','sb_publishable_test',api));
 await assert.rejects(a.read(),/登录/);
 for(const device of [a,b])await device.login('test@example.org','password');
 const initial=await b.read();
 await a.write({version:1,logs:{test:1}},0);
 await assert.rejects(b.write({version:1},initial.revision),/更新/);
 assert.equal((await b.read()).payload.logs.test,1);
 console.log('OK: login required, two devices, conflict protection');
})().catch(e=>{console.error(e);process.exitCode=1});
