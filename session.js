const gate=document.getElementById('gate'), privateApp=document.getElementById('privateApp');
const signIn=document.getElementById('signIn'), statusLine=document.getElementById('syncStatus');
let syncing=false;
signIn.onsubmit=async event=>{
 event.preventDefault();
 const button=signIn.querySelector('button'), error=document.getElementById('loginError');
 button.disabled=true;button.textContent='正在登录…';error.textContent='';
 try {
  await cloud.login(signIn.elements.email.value.trim(),signIn.elements.password.value);
  signIn.reset();
  state=await request();
  day=Math.max(0,Array.from({length:7},(_,i)=>i).findIndex(i=>!state.done.includes(i)));
  render();gate.hidden=true;privateApp.hidden=false;
 }catch(e){error.textContent=e.message}
 finally{button.disabled=false;button.textContent='登录'}
};
async function syncCloud(){
 if(privateApp.hidden||document.hidden||busy||syncing||dirty||modal.open||!state)return;
 syncing=true;
 const before=state;
 try{
  const row=await cloud.read();
  if(before!==state||busy||dirty||modal.open||privateApp.hidden)return;
  if(row.revision>state.version){
   state=await cloudView(row);
   render();
  }
  statusLine.textContent='已同步 · '+new Date().toLocaleTimeString('zh-CN');
 }catch(e){statusLine.textContent='同步失败 · '+e.message}
 finally{syncing=false}
}
setInterval(syncCloud,30000);
document.addEventListener('visibilitychange',syncCloud);
window.addEventListener('online',syncCloud);
document.getElementById('signOut').onclick=async()=>{
 if(busy||!discard())return;
 dirty=false;privateApp.hidden=true;state=null;root.replaceChildren();
 try{await cloud.logout()}finally{location.reload()}
};
window.addEventListener('pagehide',()=>{privateApp.hidden=true});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
