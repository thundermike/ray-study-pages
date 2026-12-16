'use strict';
const $=s=>document.querySelector(s), root=$('#root'), modal=$('#dialog');
const paths={
 study:'M2 8l10-5 10 5-10 5z M6 10v6q6 5 12 0v-6 M22 8v8',
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 plan:'M8 5H5v16h14V5h-3 M9 3h6v4H9z M8 12l1 1 2-2 M14 12h2 M8 17l1 1 2-2 M14 17h2',
 trends:'M3 4v17h18 M6 15l5-6 4 3 6-8',
 profile:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
 library:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15',
 export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',plus:'M12 5v14M5 12h14',arrow:'M4 12h16m-6-6 6 6-6 6',
 weight:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M7 9q5-5 10 0M12 12l2-4',
 waist:'M3 8q0-4 7-4t7 4-7 4-7-4v8q0 4 7 4h11v-8H10m7-4v4m-2 0v3m-5-3v4m-4-4v2',
 training:'M3 8v8m3-11v14m12-14v14m3-11v8M6 12h12',
 walk:'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 12l2-4 5-1-2 7 5 3 1 5m-7-5-4 5M12 7l4 5h4',
 check:'M5 12l4 4L19 6', x:'M6 6l12 12M6 18 18 6', calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4',
 clock:'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v5l4 2', edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4'
};
function icon(name,n=19){return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||paths.trends}"/></svg>`}
const pages={home:'概览',plan:'学习与锻炼',study:'每日课',trends:'历史趋势',profile:'基础档案',library:'知识库'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const dateStr=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dateStr(new Date()),short=d=>d.slice(5).replace('-','/');
const shift=(d,days)=>{let t=new Date(d+'T12:00');t.setDate(t.getDate()+days);return dateStr(t)};
const pretty=n=>Number(n.toFixed(2));
const btn=(a,label,cls='',v='')=>`<button type="button" data-do="${a}" data-v="${esc(v)}" class="${cls}">${label}</button>`;
function page(){
 const key=location.hash.slice(1).split('/')[0];
 return Object.hasOwn(pages,key)?key:'home';
}
let state,metric='weight',period=30,exercise='',step=0,day=0,timer,busy=false,notice='',lesson=0,historyLimit=15;
$('#backup').innerHTML=icon('export');
function toast(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').className='visible';timer=setTimeout(()=>$('#toast').className='',3400)}
async function request(data){
 return browserRequest(data, state?.version);
}
async function save(data,msg){
 if(busy)return false;
 busy=true;
 try{
  state=await request(data);
  if(modal.open)modal.close();
  if(['review','restart'].includes(data.action))day=0;
  if(['note','quiz','revise'].includes(data.action))dirty=false;
  render();toast(msg);return true;
 }catch(e){toast(e.message);if(modal.open)$('#err').textContent=e.message;return false}
 finally{busy=false}
}
function render(){
 if(!state)return;
 let p=page();
 $('#nav').innerHTML=Object.entries(pages).map(([k,v])=>`<a href="#${k}" class="${p===k?'chosen':''}">${icon(k)}${v}</a>`).join('');
 const date=new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
 const ttl=p==='home'?'训练概览':pages[p];
 root.innerHTML=`<div class="title"><div><h1>${ttl}</h1><small>${date}</small></div>${btn('log',icon('plus')+'记录数据','primary')}</div>`+({home,plan,study,trends,profile,library}[p]());
}
function welcome(){return '<section><h2>创建你的第一周计划</h2><p>在前两份问卷中选择目标、身体情况、运动频率和可用场地。保存后即可查看安排。</p><a class="primary" href="#profile">填写问卷 →</a></section>'}
function sorted(){return Object.keys(state.logs).sort()}
function points(k){
 return sorted().flatMap(d=>{
  const e=state.logs[d];
  const x=['load','reps'].includes(k)?sets(e).find(row=>row.exercise===exercise&&row[k]!=null):e;
  return x?.[k]!=null?[[d,x[k]]]:[];
 });
}
function kpis(){
 return '<div class="kpis">'+['weight','waist','training','walk'].map((k,i)=>{
  let [label,unit]=state.metrics[k],all=points(k),sum=i>1;
  let arr=sum?all.filter(([d])=>d>=shift(today(),-6)&&d<=today()):all;
  let val=sum?pretty(arr.reduce((a,b)=>a+b[1],0)):arr.at(-1)?.[1];
  let delta=arr.length>1?pretty(val-arr.at(-2)[1]):null;
  const base=!sum&&!arr.length?state.profile[i===0?'当前体重（公斤）':'当前腰围（厘米）']:null;
  let sub=base?'问卷基线 · 待记录':sum?('近 7 天 · 已记录 '+arr.length+' 天'):delta!=null?'较上次 '+(delta>0?'+':'')+delta+' '+unit:arr.length?'最近 '+arr.at(-1)[0]:'添加首次测量';
  return `<button class="kpi tone${i}" data-do="${arr.length?'chart':'log'}" data-v="${k}"><div><i>${icon(k,21)}</i>${label}</div><strong>${arr.length?val:base??'—'}</strong> ${unit}<small>${sub} ${icon('arrow',14)}</small></button>`;
 }).join('')+'</div>'
}
function home(){
 let p=state.plan;
 let hero=p?`<div class="hero"><div class="kicker"><span class="dot"></span>第 ${String(p.week).padStart(2,'0')} 周　/　阶段 ${p.stage+1} · 共 4 阶段</div>
 <h2>${p.title}</h2><p>本周重点 · ${p.focus}</p>
 <a href="#plan" class="primary">查看学习与锻炼计划 ${icon('arrow',17)}</a></div>`:welcome();
 return hero+(p&&!state.completed?dual(p):state.completed?complete():'')+kpis()+`<div class="columns">${chart()}${recall()}</div>`;
}
function chart(){
 const strength=['load','reps'].includes(metric);
 let choices=moves();
 if(!choices.includes(exercise))exercise=choices[0]||'';
 let all=points(metric), start=period?shift(today(),1-period):all[0]?.[0]||today();
 let arr=all.filter(([d])=>d>=start&&d<=today());
 let [label,unit]=state.metrics[metric];
 let data='';
 if(arr.length){
  let diff=pretty(arr.at(-1)[1]-arr[0][1]);
  data=`<div class="caption"><b>${arr.at(-1)[1]} ${unit}</b> ${arr.length>1?'区间变化 '+(diff>0?'+':'')+diff+' '+unit:'已记录首个数据点'} · ${arr.length} 条</div>`+plot(arr,start,unit);
 }else data=`<div class="empty">${icon('trends',33)}<b>${all.length?'这段时间没有记录':'还没有'+label+'记录'}</b><small>${all.length?'切换时间范围，或补录当天数据':'记录两次后，就能看到变化曲线'}</small>${btn('log','记录'+label+' ＋','link',metric)}</div>`;
 return `<section id="chart"><div class="row"><h2>变化趋势</h2><select aria-label="时间范围" id="period">${[7,30,90,0].map(n=>`<option value="${n}" ${n===period?'selected':''}>${n?'近 '+n+' 天':'全部时间'}</option>`).join('')}</select></div>
 <div class="tabs">${Object.keys(state.metrics).map(k=>btn('metric',state.metrics[k][0],k===metric?'selected':'',k)).join('')}</div>
 ${strength&&choices.length?`<select aria-label="训练动作" id="exercise">${choices.map(v=>`<option ${v===exercise?'selected':''}>${esc(v)}</option>`).join('')}</select> <small>按同名动作当天首个有值的组比较</small>`:''}${data}</section>`
}
function plot(arr,start,unit){
 const values=arr.map(t=>t[1]),lo=Math.min(...values),hi=Math.max(...values),pad=Math.max(.5,(hi-lo)*.15);
 const span=Math.max(1,(Date.parse(today())-Date.parse(start))/86400000);
 const coords=arr.map(([d,v])=>[58+((Date.parse(d)-Date.parse(start))/86400000/span)*532,16+(hi+pad-v)/(hi-lo+pad*2)*164]);
 const line=coords.map(([x,y])=>x+','+y).join(' ');
 return `<svg class="plot" viewBox="0 0 620 216" role="img" aria-label="${state.metrics[metric][0]}趋势图"><defs><linearGradient id="grad" x2="0" y2="1"><stop stop-color="#66ba93" stop-opacity=".35"/><stop offset="1" stop-color="#66ba93" stop-opacity=".02"/></linearGradient></defs>
 ${[0,1,2,3,4].map(i=>`<path d="M58 ${16+i*41}h532" stroke="#e4e9e4" stroke-dasharray="4 4"/><text x="47" y="${21+i*41}" text-anchor="end">${pretty(hi+pad-i*(hi-lo+pad*2)/4)}</text>`).join('')}
 <polygon points="${coords[0][0]},180 ${line} ${coords.at(-1)[0]},180" fill="url(#grad)"/>
 <polyline points="${line}" fill="none" stroke="#16765f" stroke-width="3" stroke-linejoin="round"/>
 ${coords.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${arr.length>50?3:5}" stroke="white" stroke-width="2" fill="#14735c"><title>${arr[i][0]} · ${arr[i][1]} ${unit}</title></circle>`).join('')}
 ${[...new Set([0,.25,.5,.75,1].map(i=>Math.round(span*i)))].map(i=>`<text x="${58+532*i/span}" y="207" text-anchor="middle">${short(shift(start,i))}</text>`).join('')}</svg>`
}
function trends(){
 let ds=sorted().reverse();
 return kpis()+chart()+`<section><div class="row"><h2>每日记录</h2><small>共 ${ds.length} 天</small></div>`+
 (ds.length?ds.slice(0,historyLimit).map(d=>{
  const e=state.logs[d];
  return `<div class="record"><b>${d}</b><div>${sets(e).map(r=>'<small>'+setLabel(r)+'</small>').join('')} ${Object.keys(state.metrics).filter(k=>k in e&&!['load','reps'].includes(k)).map(k=>`<span>${state.metrics[k][0]} ${e[k]} ${state.metrics[k][1]}</span>`).join('')}<small>${esc(e.note)}</small></div>${btn('log',icon('edit',15)+' 编辑','link',d)}</div>`;
 }).join(''):'<p>可以补录过去的测量或训练。没有填写的指标不会按零计算。</p>')+(historyLimit<ds.length?btn('more','查看更多','soft'):'')+'</section>';
}
function md(text){
 return esc(text).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,name,url)=>url.startsWith('https://')?`<a href="${url}" target="_blank" rel="noreferrer">${name} ↗</a>`:name);
}
function complete(){return '<h2>四阶段已完成</h2><p>复盘已存入历史。可以开始新一轮，或修改问卷目标。</p>'+btn('restart','开始新一轮','primary')}
function plan(){
 const p=state.plan;
 if(!p)return welcome();
 return (state.completed?`<section>${complete()}</section>`:`${dual(p)}<section><div class="row"><h2>第 ${p.week} 周 · ${p.focus}</h2><a href="#profile">调整问卷 →</a></div>
 <p><b>本周成果　</b>${esc(p.task)}</p><p>${esc(p.body)}</p><p>${esc(p.ability)}。 ${esc(p.notes)}</p>
 <div class="budget">${p.minutes.map((m,i)=>`<span>${['学习','训练与休息','记录'][i]} <b>${m} 分钟</b></span>`).join('')}</div>
 <h3>力量与恢复</h3><p class="pre">${md(p.strength)}</p><p class="warning">如有不适就停下，胸痛、严重气短或头晕等警示信号需要立即寻求医疗帮助。<a href="#library">查看训练手册</a></p></section>
 ${roadmap(p)}<section><div class="row"><h2>七天安排</h2><small>活动打卡 ${state.done.length} / 7 天</small></div>
 ${p.schedule.map(([q,a],i)=>`<div class="record">${btn('done',(state.done.includes(i)?icon('check',16):'')+'第 '+(i+1)+' 天',state.done.includes(i)?'primary':'soft',i)}<div>${p.course?jump(7*p.stage+i+1,state.classes[7*p.stage+i+1].title+' · '+statusOf(7*p.stage+i+1),'inline'):esc(q)}<small>${esc(a)}</small></div>${btn('log','记录','link')}</div>`).join('')}
 <details><summary>第六天参考答案</summary><p>${esc(p.key)}</p></details><p>阶段验收 · ${esc(p.exam)}</p>
 ${btn('review','填写本周复盘 '+icon('arrow'),'primary')}</section>`)+
 (state.archive.length?`<section><h2>往期复盘</h2>${state.archive.slice().reverse().map(a=>`<details><summary>第 ${a.plan.week} 周 · ${a.plan.focus}　${a.done.length}/7 天　${a.date}</summary>${a.learned&&a.plan.course?`<p>归档时本阶段通过 ${a.learned.filter(n=>unitOf(n)===a.plan.stage).length}/7 课</p>`:''}<p>${state.reviewItems.map(([k,,opts])=>opts[a.review[k]]).join(' · ')}</p><p>${esc(a.note)}</p>${a.plan.schedule.map(([q,t],i)=>`<p>${a.done.includes(i)?'✓':'—'} 第 ${i+1} 天　${esc(q)} · ${esc(t)}</p>`).join('')}</details>`).join('')}</section>`:'');
}
function choices(items,answers){
 return items.map(([k,q,opts])=>{
  const multi=state.multi.includes(k);
  return `<fieldset><legend>${esc(q)} ${multi?'<small>多选</small>':''}</legend>${opts.map((o,i)=>`<label class="option"><input type="${multi?'checkbox':'radio'}" name="${k}" value="${i}" ${[].concat(answers[k]).includes(i)?'checked':''}>${esc(o)}</label>`).join('')}</fieldset>`;
 }).join('');
}
function num(k,name,min,max,v){return `<label>${name}<input type="number" step="${['年龄（周岁）','两次间隔（天）','reps'].includes(k)?'1':'any'}" name="${k}" placeholder="可留空" min="${min}" max="${max}" value="${esc(v)}"></label>`}
function profile(){
 const f=state.forms[step], p=state.profile;
 const fields=Object.keys(state.fields).filter((k,i)=>step===0?i<7:step===1&&i===7);
 return `<div class="split"><aside>${state.forms.map(({title,questions},i)=>btn('step',`<b>0${i+1}　${title}</b><small>${questions.filter(([k])=>k in p).length} / ${questions.length} 已保存</small>`,step===i?'active':'',i)).join('')}<p>每页保存后更新当前计划。网页数据和原 Markdown 独立保存。</p></aside>
 <section><form id="questions"><h2>${f.title}</h2>
 ${fields.length?`<p>${step===0?'以下基线仅用于计划。历史趋势请用右上角「记录数据」填写测量日期，计划优先采用最近的有日期记录。':'通勤按平常一天的步行距离填写。'}</p><div class="fields">${fields.map(k=>num(k,k,...state.fields[k],p[k])).join('')}</div>`:''}
 ${choices(f.questions,p)}
 ${f.help?`<details><summary>核对理论自测</summary><p class="pre">${esc(f.help.split('\n').slice(3).join('\n').replaceAll('> ',''))}</p></details>`:''}
 <label>个人补充（可选，留给自己复盘）<textarea maxlength="2500" name="memo">${esc(state.memo[step])}</textarea></label>
 <div class="foot"><button class="primary" type="submit">保存${step===3?'并查看计划':'并继续'} ${icon('arrow',16)}</button></div></form></section></div>`;
}
function article(lines){
 let content='', table=false;
 for(let line of lines){
  if(line.startsWith('|')){
   if(!table)content+='<div class="scroll"><table>';
   table=true;
   if(!/^\|[ -]+\|/.test(line))content+='<tr>'+line.split('|').slice(1,-1).map(s=>'<td>'+md(s)+'</td>').join('')+'</tr>';
  }else{
   if(table){content+='</table></div>';table=false}
   if(line)content+=line.startsWith('## ')?'<h3>'+md(line.slice(3))+'</h3>':'<p>'+md(line)+'</p>';
  }
 }
 return content+(table?'</table></div>':'');
}
const books=['活动与体重','训练与记录','身体指标比较','健身房动作','能量平衡与复盘','导读与综合案例','减脂原理','增肌原理','训练理论'];
function library(){
 const notes=state.lessons.map(t=>t.split('\n'));
 const number=+location.hash.split('/')[1];
 if(notes[number])lesson=number;
 return `<div class="split"><aside><a class="soft" href="#study">每日课与复习 ${icon('arrow',16)}</a>
 ${[5,6,7,8,0,1,2,3,4].map(i=>`<a class="book ${lesson===i?'active':''}" href="#library/${i}">${books[i]}</a>`).join('')}</aside><div><section class="article"><h2>${esc(notes[lesson][0].slice(2))}</h2>
 ${lesson>=5?`<div class="tabs">${numbers().filter(n=>state.classes[n].sections.some(key=>+key.split('.')[0]===lesson-5)).map(n=>jump(n,'第 '+n+' 课','soft')).join('')}</div>`:''}
 ${article(notes[lesson].slice(3))}</section>${recall()}</div></div>`;
}
function popup(title,body,kind){
 modal.innerHTML=`<form id="${kind}"><div class="row"><h2>${title}</h2>${btn('close',icon('x'),'close')}</div>${body}<p id="err"></p><div class="foot">${btn('close','取消','plain')}<button class="primary" type="submit">${kind==='entry'?'保存记录':'完成本周复盘'}</button></div></form>`;
 if(!modal.open)modal.showModal();
}
function log(day,focus){
 const e=state.logs[day]||{}, editing=day in state.logs;
 popup(editing?'编辑记录':'记录数据',`<label>记录日期<input type="date" id="date" max="${today()}" min="1900-01-01" value="${day}" required></label>
 <p>按需填写，同一天的记录合并为一条。切换日期会载入对应记录。</p>
 <div class="fields">${Object.entries(state.metrics).slice(0,6).map(([k,[label,unit,min,max]])=>num(k,label+' ('+unit+')',min,max,e[k])).join('')}</div>
 ${setEditor(e,focus)}
 <label>当天笔记<textarea name="note" maxlength="2000" placeholder="学习收获、训练感受或恢复情况">${esc(e.note)}</textarea></label>
 ${editing?btn('delete','删除这条记录','danger',day):''}`,'entry');
 modal.querySelectorAll('.set').forEach(lastTime);
 if(focus&&state.metrics[focus])modal.querySelector('[name="'+focus+'"], [data-field="'+focus+'"]')?.focus();
}
function download(){
 const {profile,memo,logs,archive,plan,done,recall,learning,classes}=state;
 const url=URL.createObjectURL(new Blob([JSON.stringify({profile,memo,logs,archive,plan,done,recall,learning,classes},null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='RayFit-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
let dirty=false;
function discard(){if(dirty&&!confirm('本页内容尚未保存。放弃这些改动？'))return false;dirty=false;return true}
document.addEventListener('input',e=>{if(e.target.closest('#questions, #notebook'))dirty=true});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.dataset.field==='exercise')lastTime(el.closest('.set'));
 if(el.id==='date'&&el.value&&el.validity.valid)log(el.value);
 if(el.id==='period'||el.id==='exercise'){
  if(el.id==='period')period=Number(el.value);else exercise=el.value;
  $('#chart').outerHTML=chart();
 }
 if(el.type==='checkbox'&&['X','H'].includes(el.name)&&el.checked){
  let els=[...el.closest('fieldset').querySelectorAll('input')];
  if(el===els.at(-1))els.slice(0,-1).forEach(x=>x.checked=false);else els.at(-1).checked=false;
 }
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');if(!b||busy)return;
 const act=b.dataset.do,v=b.dataset.v;
 if(act==='close')modal.close();
 if(act==='export')popupExport();
 if(act==='download'){download();modal.close()}
 if(act==='log'){
  if(dirty&&$('#notebook')&&!await storeNote(+$('#notebook').dataset.number))return;
  if(discard())log(v?.includes('-')?v:today(),v);
 }
 if(act==='delete'&&confirm('删除 '+v+' 的记录？此操作无法撤销。'))await save({action:'delete',date:v},'已删除');
 if(act==='metric'){metric=v;$('#chart').outerHTML=chart()}
 if(act==='chart'){metric=v;$('#chart').outerHTML=chart();$('#chart').scrollIntoView({behavior:'smooth',block:'center'})}
 if(act==='planDay')day=+v;
 if(act==='day'){day=+v;$('.focus').outerHTML=dual(state.plan)}
 if(act==='addSet')$('#setRows').insertAdjacentHTML('beforeend',setRow());
 if(act==='removeSet')b.closest('.set').remove();
 if(act==='read')location.hash='library/'+v;
 if(act==='again'||act==='knew')await save({action:'recall',index:+v,knew:act==='knew'},'已安排下次复习');
 if(act==='done'){
  if(await save({action:'day',day:+v},'进度已保存')&&state.done.includes(day)&&state.done.length<7){
   day=state.plan.schedule.findIndex((_,i)=>!state.done.includes(i));render();
  }
 }
 if(act==='step'&&discard()){step=+v;render();window.scrollTo(0,0)}

 if(act==='more'){historyLimit+=15;render()}
 if(act==='finishReading'){
  if(dirty&&!await storeNote(+v))return;
  if(await save({action:'read',number:+v},'已保存阅读进度'))$('#test')?.scrollIntoView({block:'center'});
 }
 if(act==='review')popup('第 '+state.week+' 周复盘','<p>提交后本周计划将归档，并根据反馈进入下一周。恢复反馈优先于旧的疲劳选项。</p>'+choices(state.reviewItems,{})+'<label>本周收获与下周调整<textarea name="note" maxlength="2000"></textarea></label>','review');
 if(act==='restart')await save({action:'restart'},'新一轮已开始');
});
function popupExport(){
 modal.innerHTML=`<div class="row"><h2>数据与隐私</h2>${btn('close',icon('x'))}</div><p>记录保存在个人云端账号。导出的 JSON 包含个人问卷、训练记录、学习笔记、答题历史、计划和复盘，未加密，请妥善保管。</p>${btn('download',icon('export')+' 导出 JSON','primary')}`;
 modal.showModal();
}
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,fd=new FormData(f);
 if(f.id==='notebook')await storeNote(+f.dataset.number);
 else if(f.id==='test'){
  const number=+f.dataset.number;
  if(dirty&&!await storeNote(number))return;
  if(await save({action:f.dataset.mode,number,choice:+fd.get('choice')},'答题记录已保存')){
   $('#feedback')?.scrollIntoView({block:'center'});
  }
 }else if(f.id==='entry'){
  const entry={},rows=readSets();if(rows.length)entry.sets=rows;
  for(let [k,v] of fd)if(v.trim())entry[k]=k in state.metrics?Number(v):v.trim();
  await save({action:'log',entry,date:$('#date').value},'已保存，趋势已更新');
 }else if(f.id==='questions'){
  const profile={...state.profile},memo=state.memo.slice();
  for(const [key] of state.forms[step].questions){
   const values=fd.getAll(key).map(Number);
   if(values.length)profile[key]=state.multi.includes(key)?values:values[0];
   else delete profile[key];
  }
  for(let key of Object.keys(state.fields))if(fd.has(key)){
    if(fd.get(key))profile[key]=Number(fd.get(key));else delete profile[key];
  }
  memo[step]=fd.get('memo');
  if(await save({action:'profile',profile,memo,step},'问卷已保存')){
    dirty=false;if(step===3)location.hash='plan';else{step++;render();window.scrollTo(0,0)}
  }
 }else if(f.id==='review'){
  const review={};for(let k of ['R','U','D'])if(fd.has(k))review[k]=+fd.get(k);
  if(await save({action:'review',review,note:fd.get('note')},'复盘已归档'))window.scrollTo(0,0);
 }
});
window.onhashchange=e=>{
 if(!discard()){history.replaceState(null,'',e.oldURL);return}
 modal.close();render();window.scrollTo(0,0);
};
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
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
function sets(e){
 return e.sets || (e.exercise?[e]:[]);
}
function moves(){
 return [...new Set(sorted().reverse().flatMap(d=>sets(state.logs[d]).map(x=>x.exercise)))];
}
function setLabel(row){
 return [row.exercise,row.load!=null?row.load+' kg':'',row.reps!=null?row.reps+' 次':'',row.effort].filter(Boolean).map(esc).join(' · ');
}
function setRow(row={}){
 return `<div class="set"><div class="row"><label>动作名称<input data-field="exercise" list="movements" maxlength="80" placeholder="例如 腿举" value="${esc(row.exercise)}"></label>${btn('removeSet','移除','danger')}</div>
 <div class="triple"><label>负重 kg<input data-field="load" type="number" step="any" min="0" max="600" value="${esc(row.load)}"></label><label>次数<input data-field="reps" type="number" min="1" max="1000" value="${esc(row.reps)}"></label>
 <label>感受<select data-field="effort">${['','轻松','适中','吃力','不适'].map(x=>`<option value="${x}" ${x===row.effort?'selected':''}>${x||'选填'}</option>`).join('')}</select></label></div>
 <small class="prior"></small></div>`
}
function lastTime(row){
 let name=row.querySelector('[data-field=exercise]').value.trim();
 const d=sorted().reverse().find(d=>d<$('#date').value&&sets(state.logs[d]).some(x=>x.exercise===name));
 row.querySelector('.prior').textContent=d?'上次 '+d+'　'+sets(state.logs[d]).filter(x=>x.exercise===name).map(x=>[x.load!=null?x.load+' kg':'',x.reps!=null?x.reps+' 次':'',x.effort].filter(Boolean).join(' · ')).join(' / '):'';
}
function setEditor(entry,focus){
 let rows=sets(entry);
 return `<details id="weights" ${rows.length||['reps','load'].includes(focus)?'open':''}><summary>力量训练 · 逐组记录</summary>
 <datalist id="movements">${[...new Set([...moves(),'腿举','坐站','器械推胸','哑铃卧推','坐姿划船'])].map(x=>`<option value="${esc(x)}"></option>`).join('')}</datalist>
 <div id="setRows">${(rows.length?rows:[{}]).map(setRow).join('')}</div>
 ${btn('addSet','＋ 添加一组','soft')}</details>`
}
function readSets(){
 return [...document.querySelectorAll('.set')].map(div=>{
  const val=k=>div.querySelector('[data-field='+k+']').value.trim();
  const num=k=>val(k)===''?null:Number(val(k));
  return {exercise:val('exercise'),load:num('load'),reps:num('reps'),effort:val('effort')};
 }).filter(r=>r.exercise||r.reps!=null||r.load!=null||r.effort)
}
function dueCards(){
 return (state.cards||[]).map((_,i)=>i).filter(i=>{
  const info=state.recall?.[i];
  return info?info.due<=today():i<3*(1+state.stage);
 }).sort((i,j)=>(state.recall?.[i]?.due||'9999').localeCompare(state.recall?.[j]?.due||'9999'))
}
function recall(){
 const queue=dueCards(), i=queue[0];
 if(i==null){
  const next=Object.values(state.recall||{}).map(x=>x.due).sort()[0];
  return `<section><h2>本次复习已完成</h2><p>下次复习 · ${next||'下一阶段'}</p></section>`;
 }
 const [q,a]=state.cards[i];
 return `<section class="recall"><div class="row"><h2>闭卷复习</h2><small>待复习 ${queue.length} 张</small></div>
 <h3>${esc(q)}</h3><small>先口答，再对照解释。</small>
 <details><summary>查看解释</summary><p>${esc(a)}</p><div class="budget">${btn('again','还不熟 · 明天再练','plain',i)}${btn('knew','能独立解释','primary',i)}</div></details></section>`
}
function dual(p){
 const slots=p.slots||[], workout=slots.includes(day);
 const reading=p.course&&p.stage===0?[2,0,1,1,2,1,2][day]:p.lesson??0;
 const n=7*p.stage+day+1;
 return `<section class="focus">
 <div class="row"><h2>第 ${day+1} 天 · ${workout?'力量练习':'学习与恢复'}</h2><small>活动打卡 ${state.done.length} / 7 天</small></div>
 <div class="days">${p.schedule.map((_,i)=>btn('day',(state.done.includes(i)?'✓ ':'')+'第 '+(i+1)+' 天',(day===i?'active ':'')+(state.done.includes(i)?'done':''),i)).join('')}</div>
 <div class="pair">
 <div><h3>${icon('library')}学习计划 <small>${p.minutes[0]} 分钟</small></h3><p>${p.course?'<b>第 '+n+' 课 · '+esc(state.classes[n].title)+'</b><br>':''}${esc(p.schedule[day][0])}</p>
 ${p.course?`<div class="learnLinks">${jump(n,statusOf(n)+' →','primary')}<a href="#study">已学 ${passed().length}/28 · 待复习 ${due().length}</a></div>`:btn('read','阅读「'+books[reading]+'」 →','link',reading)}</div>
 <div><h3>${icon('training')}锻炼计划 <small>${workout?'最多 '+p.minutes[1]+' 分钟':'按体力安排'}</small></h3><p>${esc(p.schedule[day][1])}</p>
 ${workout?'<details open><summary>动作顺序与组次</summary><p class="pre">'+md(p.strength)+'</p></details>':''}
 ${btn('read','查看动作与恢复要点 →','link',3)}</div>
 </div>
 <div class="row actions"><small>最后 ${p.minutes[2]} 分钟写一句收获。${workout?'若取消力量课，只写记录即可。':'休息日无需凑满一小时。'}</small><div>${btn('log','写记录','plain',workout?'load':'')}${btn('done',state.done.includes(day)?'撤销完成':workout?'已完成训练' :'完成活动安排','primary',day)}</div></div></section>`;
}
function roadmap(p){
 if(!p.course)return '';
 return `<section class="road"><div class="row"><h2>四周学习路线</h2><a href="#study">进度与复习 →</a></div>
 ${p.course.map((c,i)=>`<details ${i===p.stage?'open':''}><summary>0${i+1}　${esc(c.title)} ${i===p.stage?' · 当前':''}</summary>
 <p>${esc(c.output)}</p><ol>${c.study.map((text,j)=>`<li>${jump(i*7+j+1,state.classes[i*7+j+1].title+' · '+statusOf(i*7+j+1),'inline')}　${esc(text)}</li>`).join('')}</ol>${btn('read','阅读配套笔记 →','link',c.lesson)}</details>`).join('')}</section>
 ${p.workouts?`<section class="road"><h2>力量训练进度</h2><p>按实际恢复与完成情况推进。以下是恢复良好时的参考顺序，本周以当天计划为准。</p>
 ${p.workouts.map((w,i)=>`<div class="milestone ${i===p.trainingPhase?'now':''}"><b>0${i+1}　${esc(w.timing)}${i===p.trainingPhase?' · 当前':''}</b><span>${esc(w.detail)}</span></div>`).join('')}
 <p>本轮选取熟悉动作建立基准，后续再逐步补齐其他肌群。如果疲劳持续数周原因不明或影响生活，请就医评估。<a href="https://www.nhs.uk/symptoms/tiredness-and-fatigue/" target="_blank" rel="noreferrer">NHS 疲劳说明 ↗</a></p></section>`:''}`;
}

// Course progress follows a lesson across repeated weeks and plan changes.
const numbers=()=>Object.keys(state.classes).map(Number);
const unitOf=n=>Math.floor((n-1)/7);
const recordOf=n=>state.learning[n]||{attempts:[]};
const passed=()=>numbers().filter(n=>recordOf(n).passed);
const due=()=>passed().filter(n=>recordOf(n).due<=today()).sort(byDate);
const byDate=(a,b)=>recordOf(a).due.localeCompare(recordOf(b).due);
const jump=(n,label,cls='',review=false)=>`<a class="${cls}" href="#study/${n}${review?'/review':''}">${esc(label)}</a>`;
const statusOf=n=>recordOf(n).passed?'已通过':recordOf(n).attempts.length?'待订正':recordOf(n).read?'去答题':'开始学习';
const units=()=>state.plan?.course||state.units;
function nextStudy(){
 const order=numbers().filter(n=>!recordOf(n).passed);
 return order.find(n=>unitOf(n)===state.stage)||order[0];
}
function study(){
 const [,id,mode]=location.hash.split('/');
 const n=Number(id);
 if(state.classes[n])return classroom(n,mode==='review');
 const all=numbers(),complete=passed(), queue=due(),next=nextStudy();
 const reviews=all.flatMap(k=>recordOf(k).attempts).filter(a=>a.review);
 const fixed=all.filter(k=>recordOf(k).attempts.length&&!recordOf(k).passed);
 const upcoming=complete.filter(k=>!queue.includes(k)).sort(byDate);
 const list=(arr,review)=>arr.map(k=>`<a class="studyrow" href="#study/${k}${review?'/review':''}"><span>${esc(state.classes[k].title)}</span><small>${recordOf(k).due}</small></a>`).join('');
 return `<section class="overview">
 <div><div class="kicker">四周课程　·　减脂、增肌与训练</div>
 <h2>${next?'第 '+next+' 课　'+esc(state.classes[next].title):'28 节课已全部通过'}</h2>
 <p>${next?esc(units()[unitOf(next)].study[(next-1)%7]):'接下来按复习日期回顾，或从目录重读讲义。'}</p>
 <div class="learnLinks">${next?jump(next,statusOf(next)+' →','primary'):''}${queue.length?jump(queue[0],'开始复习 · '+queue.length,'plain',true):'<a href="#library/5">阅读完整讲义 →</a>'}</div></div>
 <div class="score"><div class="row"><b>已通过 ${complete.length} / 28 课</b><b>${Math.round(complete.length/28*100)}%</b></div>
 <progress max="28" value="${complete.length}" aria-label="课程完成度"></progress>
 <small>已读 ${all.filter(k=>recordOf(k).read).length} 课　·　待订正 ${fixed.length} 课　·　到期复习 ${queue.length} 课</small></div></section>
 <div class="columns courseGrid"><section><div class="row"><h2>课程目录</h2><a href="#plan">查看周计划 →</a></div>
 <p>每天一课。答对计入进度，活动另行打卡。可随时回看或补学。</p>
 ${units().map((unit,i)=>{
  const week=all.filter(k=>unitOf(k)===i);
  return `<details ${i===(next?unitOf(next):state.stage)?'open':''}><summary>阶段 ${i+1}　${esc(unit.title)}　<small>${week.filter(n=>recordOf(n).passed).length} / 7</small></summary>
  ${week.map(k=>`<a class="studyrow ${k===next?'now':''}" href="#study/${k}"><small>第 ${(k-1)%7+1} 天</small><span>${esc(state.classes[k].title)}</span><small>${statusOf(k)} →</small></a>`).join('')}</details>`;
 }).join('')}</section>
 <div class="stack"><section><div class="row"><h2>间隔复习</h2><small>到期 ${queue.length} 课</small></div>
 <p>先回忆，再重做。首次通过后次日复习，连续答对后间隔 3、7、14、30 天。答错次日再练。</p>
 ${list(queue,true)||'<b>今天没有到期课程</b>'}
 ${upcoming.length?`<details open><summary>即将复习 · ${upcoming.length}</summary>${list(upcoming,false)}</details>`:''}
 <p>累计复习 ${reviews.length} 次　·　答对 ${reviews.filter(a=>a.correct).length} 次</p></section>
 ${fixed.length?`<section><h2>待订正</h2>${fixed.map(k=>jump(k,state.classes[k].title+' →','studyrow')).join('')}</section>`:''}
 <section><h2>学习记录</h2>${activityLog()}</section></div></div>`;
}
function activityLog(){
 const entries=numbers().flatMap(n=>{
  const r=recordOf(n);
  return [...r.attempts.slice().reverse().map(a=>({date:a.date,text:(a.review?'复习':'练习')+(a.correct?'答对':'答错')})),
   ...r.note?[{date:r.edited,text:'笔记'}]:[],...r.read?[{date:r.read,text:'已读'}]:[]].map(x=>({...x,n}));
 }).sort((a,b)=>b.date.localeCompare(a.date));
 const row=a=>jump(a.n,a.date+'　'+a.text+' · '+state.classes[a.n].title,'event');
 return entries.length?entries.slice(0,5).map(row).join('')+(entries.length>5?`<details><summary>更多记录</summary>${entries.slice(5).map(row).join('')}</details>`:''):'<p>保存阅读、写笔记或提交练习后，在这里回看。</p>';
}
function excerpt(item){
 return item.sections.map(key=>{
  const i=5+Number(key.split('.')[0]);
  const part=state.lessons[i].split('\n## ').find(s=>s.startsWith(key+'　'));
  if(!part)return `<p><a href="#library/${i}">查看${books[i]}原文 →</a></p>`;
  const [title,...lines]=part.split('\n');
  return `<h3><a href="#library/${i}">${books[i]} ${key}</a>　${esc(title.split('　').slice(1).join('　'))}</h3>${article(lines)}`;
 }).join('');
}
function storeNote(number){
 return save({action:'note',number,note:$('#notebook textarea').value},'笔记已保存');
}
function testForm(n,item,review){
 // Rotate options so a later attempt requires reading the choices again.
 const options=item.choices.map((_,i)=>(i+recordOf(n).attempts.length)%item.choices.length);
 return `<form id="test" data-number="${n}" data-mode="${review?'revise':'quiz'}"><fieldset><legend>${esc(item.question)}</legend>
 ${options.map(i=>`<label class="option"><input type="radio" name="choice" value="${i}" required>${esc(item.choices[i])}</label>`).join('')}</fieldset>
 <button class="primary" type="submit">${review?'提交复习':'提交练习'}</button></form>`;
}
function classroom(n,wantReview){
 const item=state.classes[n],r=recordOf(n),u=unitOf(n),i=(n-1)%7;
 const last=r.attempts.at(-1),pending=due(),review=wantReview&&pending.includes(n);
 const next=nextStudy(),mins=state.plan?.minutes[0]||15;
 const header=`<div class="row classNav"><a href="#study">← 课程目录</a><small>阶段 ${u+1} · 第 ${i+1} 天　/　共 28 课</small></div>`;
 if(review)return header+`<section class="reviewSheet"><div class="kicker">闭卷复习　·　到期 ${r.due}</div><h2>第 ${n} 课　${esc(item.title)}</h2>
 <p>先用自己的话回忆上次的要点，再选择答案。提交后查看解析。</p>
 ${n===27?excerpt({sections:['0.4']}):''}${testForm(n,item,true)}</section>`;
 const task=units()[u].study[i];
 const timing=mins===15?'回忆 2 分钟 · 阅读 6 分钟 · 练习 4 分钟 · 笔记 3 分钟':mins+' 分钟 · 先读重点，再完成一道题，可分次学习';
 const reviews=r.attempts.filter(a=>a.review);
 const feedback=last?`<div id="feedback" class="${last.correct?'now':'warning'}" role="status"><b>${last.review?'复习':'练习'}${last.correct?'答对了':last.review?'答错了，明天再练':'答错了，读完解析再试一次'}</b>
 <p>你的选择　${esc(item.choices[last.choice])}</p>${last.correct?'':'<p>正确答案　'+esc(item.choices[item.answer])+'</p>'}<p>${esc(item.why)}</p>
 ${r.due?'<b>下次复习　'+r.due+'</b>':''}</div>`:'';
 const links=`<div class="learnLinks">${pending.length?jump(pending[0],'到期复习 · '+pending.length+' →','primary',true):''}
 ${next&&r.passed?jump(next,'继续第 '+next+' 课 →','soft'):''}<a href="#study">查看进度</a></div>`;
 const answer=last&&r.passed?`<p>${esc(item.question)}</p>`:'';
 const exercise=`<section class="quiz"><h2>课后练习</h2>${answer}${feedback}${r.passed?links:testForm(n,item,false)}</section>`;
 return header+`<div class="columns courseGrid"><div class="stack">
 ${wantReview?exercise:''}
 <section class="article reading"><div class="kicker">${timing}</div><h2>第 ${n} 课　${esc(item.title)}</h2>
 <p class="now"><b>带着任务读　</b>${esc(task)}</p>${excerpt(item)}
 ${r.read?'<small>已读 · '+r.read+'</small>':btn('finishReading','标为已读，去练习 →','soft',n)}</section>
 ${wantReview?'':exercise}
 <section><form id="notebook" data-number="${n}"><h2>实践笔记</h2><p>${esc(task)}</p>
 <label>用自己的记录或讲义案例作答<textarea name="note" maxlength="2000" placeholder="我观察到……这说明……下次我会……">${esc(r.note)}</textarea></label>
 <div class="learnLinks"><button class="primary" type="submit">保存笔记</button><small>${r.edited?'已保存 · '+r.edited:'选填，单独保存'}</small></div></form></section>
 </div><div class="stack"><section><div class="row"><h2>本课进度</h2><b>${statusOf(n)}</b></div>
 <p>${r.passed?'通过于 '+r.passed:'答对课后题即可通过。'}　·　复习 ${reviews.length} 次</p>
 ${r.due?`<p>下次复习　${r.due}</p>`:''}
 ${pending.includes(n)?jump(n,'开始本课复习','primary',true):''}
 ${last?`<details open><summary>作答历史 · ${r.attempts.length} 次</summary>${r.attempts.slice().reverse().map(a=>`<div class="event">${a.date}　${a.review?'复习':'练习'} · ${a.correct?'答对':'答错'}<small>${esc(item.choices[a.choice])}</small></div>`).join('')}</details>`:''}
 </section>
 ${state.plan?.course&&u===state.stage&&!state.completed?`<section><h2>第 ${i+1} 天的活动</h2><p>${esc(state.plan.schedule[i][1])}</p><a class="inline" href="#plan" data-do="planDay" data-v="${i}">查看当日计划 →</a></section>`:''}
 <section><h2>${esc(units()[u].title)}</h2>${numbers().filter(k=>unitOf(k)===u).map(k=>jump(k,(recordOf(k).passed?'✓ ':'')+k+'　'+state.classes[k].title,'studyrow '+(n===k?'now':''))).join('')}</section>
 </div></div>`;
}
