function createCloud(url,key,send=fetch){
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!key.startsWith('sb_publishable_'))throw Error('云端配置有误');
 let session,expires,refreshing;
 async function call(path,method,body,auth){
  const headers={apikey:key,'Content-Type':'application/json'};
  if(auth)headers.Authorization='Bearer '+auth;
  if(method==='PATCH')headers.Prefer='return=representation';
  const r=await send(url+path,{method,headers,body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!r.ok){
   if(r.status===429)throw Error('请求过于频繁，请稍后重试');
   if(path.endsWith('=password')&&r.status===400)throw Error('邮箱或密码不正确');
   if(r.status===401||path.endsWith('=refresh_token'))throw Error('登录已过期，请刷新后重新登录');
   throw Error('云端请求失败，请检查连接后重试');
  }
  return r.status===204?null:r.json();
 }
 async function token(grant,body){
  session=await call('/auth/v1/token?grant_type='+grant,'POST',body);
  expires=Date.now()+(session.expires_in-90)*1000;
 }
 async function query(filter='',body){
  if(!session)throw Error('请先登录');
  if(Date.now()>=expires){
   refreshing??=token('refresh_token',{refresh_token:session.refresh_token}).finally(()=>refreshing=null);
   await refreshing;
  }
  const rows=await call('/rest/v1/rayfit?select=revision,payload'+filter,body?'PATCH':'GET',body,session.access_token);
  if(rows.length!==1)throw Error(body?'另一设备已更新，请刷新后重试':'此账号无权访问或尚未初始化');
  return rows[0];
 }
 return {
  login:(email,password)=>token('password',{email,password}),
  read:()=>query(),
  write:(payload,revision)=>query('&revision=eq.'+Number(revision),{revision:revision+1,payload}),
  async logout(){
   const old=session;session=null;
   if(old)await call('/auth/v1/logout?scope=local','POST',undefined,old.access_token);
  }
 };
}
if(typeof module!=='undefined')module.exports=createCloud;
