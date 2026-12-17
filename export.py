from pathlib import Path
import json
src=Path(__file__).resolve().parent.parent/'ray-study'
out=Path(__file__).resolve().parent/'public'
def read(path):
    return (src/path).read_text()
def part(a,b):
    return code[code.index(a):code.index(b)]
code=read('server.py')
engine="""import json,math,re,runpy
from pathlib import Path
from datetime import date,timedelta
BASE=Path('/ray')
""" + part('G = runpy','DATA =') + part('FIELDS =','STATIC =') + part('REVIEW =','def state(') + """
def process(saved, request):
    s=json.loads(saved) if saved else seed(Path('/empty'))
    if request:
        body=json.loads(request)
        check(body['version']==s['version'],'其他页面已更新数据，请刷新后重试')
        update(s,body['action'],body)
        s['version']+=1
    view=""" + part('dict(s, plan=live_plan','local=not HOST)') + """local=True)
    return encode([s,view])
"""
paths=['scripts/'+x+'.py' for x in ['growth','topics','course']]
paths+=['notes/fitness/'+x+'.md' for x in 'activity practice progress gym balance review theory-cases theory-fat theory-muscle theory-training'.split()]
(out/'content.json').write_text(json.dumps(dict(engine=engine,files={x:read(x) for x in paths}),ensure_ascii=False))
html=read('web/index.html').replace('href="/','href="./').replace('src="/','src="./')
scripts=['runtime/pyodide.js','config.js','cloud.js','browser.js']
html=html.replace('<script defer',''.join(f'<script defer src="./{x}"></script>' for x in scripts)+'<script defer')
html=html.replace('<header>',Path('login.html').read_text()+'<header>').replace('</body>','</div></body>')
html=html.replace('<main','<div class="row" style="width:min(1180px,92%);margin:12px auto"><small id="syncStatus">已从云端读取</small><div class="row" style="gap:14px"><a class="androidMini" href="./downloads/RayFit-1.0.0.apk" download="RayFit-1.0.0.apk">下载安卓版</a><button id="signOut">退出登录</button></div></div><main')
(out/'index.html').write_text(html)
(out/'style.css').write_text(read('web/style.css').replace('url(/hills','url(./hills')+'\n'+Path('download.css').read_text())
(out/'hills.svg').write_text(read('web/hills.svg'))
js=read('web/app.js')
js=js[:js.index(' const r=await fetch')] + ' return browserRequest(data, state?.version);\n}\n' + js[js.index('async function save'):]
js=js[:js.index('request().then(')]+Path('session.js').read_text()+js[js.index('function sets('):]
(out/'app.js').write_text(js.replace("当前使用${state.local?'本机':'服务器'}数据库。","记录保存在个人云端账号。").replace('完整迁移请使用数据库备份。',''))
