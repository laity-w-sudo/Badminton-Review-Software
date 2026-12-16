import {clamp,defaultCorners,courtMap,nearest,flight,keyPlayer,dist} from './engine.mjs'
import {ico,svg,hero,diagram,colors,athlete,stage,curve,topView,skeleton} from './art.mjs'
import {scan,seek} from './scan.mjs'
import {demo,diagnosis} from './coach.mjs'

const $=q=>document.querySelector(q),app=$('#app'),nav=$('#nav'),file=$('#file'),film=$('#film'),sheet=$('#sheet')
const host='https://github.com/laity-w-sudo/Badminton-Review-Software',version='1.0.0',date='2026.12.16'
let cfg,result,at=0,who=0,tab=0,shot=0,t=0,rate=1,loop=true,play=false,view=0,url='',lastTime,anim,abort,route='home',toastTimer,restore=false,corner=0,points=[],latest,registration,activeView=''
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=t=>{const n=Math.round(10*t);return Math.floor(n/600)+':'+((n%600)/10).toFixed(1).padStart(4,'0')}
function toast(s){let z=$('#toast');z.textContent=s;z.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>z.hidden=true,3600)}
const btn=(a,label,cl='',title='')=>`<button type="button" class="${cl}" data-do="${a}" ${title?'aria-label="'+title+'"':''}>${label}</button>`
const press=(a,i,title,cl='round')=>btn(a,ico(i),cl,title)
const group=(key,labels,n,cls='group')=>`<div class="${cls}">${labels.map((s,i)=>btn(key+':'+i,s,n===i?'on':'')).join('')}</div>`
const header=(s,back='home',extra='')=>`<header>${press(back,'back','返回')}<h2 class="grow ellipsis">${s}</h2>${extra}</header>`
const section=(s,extra='')=>`<div class="section"><h2>${s}</h2>${extra}</div>`
const row=(a,i,s,extra='')=>btn(a,`${ico(i)}<span class="grow">${s}</span>${extra}${ico('next',16)}`,'line')
const tag=(s,warm=false)=>`<span class="tag ${warm?'warm':''}">${s}</span>`
const modeNames=['单打','男双','女双','混双']
const label=()=>cfg.swing?'个人挥拍':modeNames[cfg.mode]
const openSheet=(title,html)=>{sheet.innerHTML=`<div class="between"><h2>${title}</h2>${press('close','close','关闭')}</div>${html}`;sheet.showModal()}
const available=()=>!!url&&!result?.demo
function stop(){
 play=false;film.pause();cancelAnimationFrame(anim)
 if($('#play'))$('#play').innerHTML=ico('play',23)
}
function detach(){
 stop();film.hidden=true;film.removeAttribute('controls');document.body.append(film)
}
function release(){
 detach()
 if(url){URL.revokeObjectURL(url);url='';film.removeAttribute('src');film.load()}
 file.value=''
}
function screen(name,html){
 route=name;app.className=name;app.innerHTML=html
 nav.hidden=!['home','history','me'].includes(name)
 nav.innerHTML=[['home','复盘','home'],['history','记录','book'],['me','我的','user']].map(([k,l,i])=>btn(k,ico(i,22)+l,k===name?'on':'')).join('')
 window.scrollTo(0,0)
}
const db=new Promise((resolve,reject)=>{
 const req=indexedDB.open('laity-review',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('reports',{keyPath:'created'})
 req.onsuccess=()=>resolve(req.result)
 req.onerror=()=>reject(req.error)
})
async function store(method,param){
 const ref=(await db).transaction('reports','readwrite')
 const req=ref.objectStore('reports')[method](param)
 return new Promise((resolve,reject)=>{ref.oncomplete=()=>resolve(req.result);ref.onabort=()=>reject(ref.error)})
}
const save=async()=>{if(!result.demo)try{await store('put',result)}catch{toast('本机存储空间不足，记录未保存')}}
let records=[]
async function home(history=false){
 release();result=null
 records=(await store('getAll').catch(()=>[])).reverse()
 const head=`<header><img class="mark" src="icon-192.png"><span class="title grow">中羽在线复盘</span>${press('feedback','chat','问题反馈')}</header>`
 const modes=`<div class="modes">${btn('setup:0',svg('0 0 66 54',athlete(26,51,colors[0],1,.97,.62))+'<b>个人挥拍姿势</b><small>挥拍节奏 · 关节角度</small><span class="up">'+ico('up',19)+'</span>','lime')}${btn('setup:1',svg('0 0 76 54',athlete(25,45,colors[2],-1,.8,.45)+athlete(49,52,colors[3],1,.94,.65))+'<b>对局分析</b><small>单打 · 男双 · 女双 · 混双</small><span class="up">'+ico('up',19)+'</span>')}</div>`
 const list=records.slice(0,history?records.length:3).map((r,i)=>`<div class="tile"><span class="badge">${ico('clip')}</span>${btn('record:'+i,`<div class="grow ellipsis">${escape(r.cfg.title)}<br><small>${new Date(r.created).toLocaleDateString()} · ${r.cfg.swing?'挥拍':modeNames[r.cfg.mode]} · ${r.rallies.length} 段</small></div>`,'left grow tight')}${history?press('remove:'+i,'trash','删除','tight muted'):ico('next')}</div>`).join('')
 screen(history?'history':'home',(history?header('复盘记录'):head)+(!history?`<div class="hero">${hero()}<div class="eyebrow">RALLY  /  REPLAY</div><h1>看懂每一拍</h1><p>从球路到脚步，再看一次。</p>${btn('demo',ico('play',15)+'体验示例','primary')}</div>${section('开始分析',tag(ico('lock',12)+'本机处理'))}${modes}`:'')+section(history?'全部记录':'最近复盘',history?tag(records.length+' 份'):btn('history','查看全部'+ico('next',13)))+`<div class="stack">${list||`<div class="empty">${ico('book',26)}<h3>还没有复盘记录</h3><p>选择上方分析模式，导入你的第一段视频。</p></div>`}</div><p class="small gap center">分析报告保存在本机，原视频不会上传。</p>`)
 if(latest&&newer(latest.version))app.insertAdjacentHTML('afterbegin',btn('update','发现新版本 '+escape(latest.version)+' · 点击更新','full secondary'))
}
function me(){
 screen('me',header('我的')+`<div class="card center"><img width="76" style="border-radius:22px" src="icon-192.png"><h2 class="gap1">中羽在线复盘</h2><p class="gap1">制作人 Laity</p><p class="num lime">v${version} · ${date}</p></div>
 <div class="card gap"><details><summary>历代版本与更新日期</summary><div id="versions">${versions()}</div></details>
 ${row('update','loop','检查更新',tag(latest&&newer(latest.version)?'新版本 '+escape(latest.version):'v'+version))}
 ${row('install','download','手机安装说明')+row('feedback','chat','问题与建议')+row('about','info','分析说明与隐私')}</div><p class="gap small center">Laity  /  2026</p>`)
}
const versions=()=>(latest?.history||[{version,date,notes:'首次发布，支持挥拍姿态、单双打复盘、球路标注与本地报告。'}]).map(x=>`<p class="num">v${escape(x.version)} · ${escape(x.date)}</p><p class="small">${escape(x.notes)}</p>`).join('')
function setup(swing){
 release()
 cfg={swing,mode:0,hand:'右',corners:defaultCorners,calibrated:false,layout:0}
 guide()
}
function guide(){
 let {swing,mode}=cfg
 const tips=swing?['手机放在持拍手一侧的斜后方，机位约与胸口等高。','离人约 3–5 米，让双脚、头顶和整个挥拍轨迹入镜。','尽量单人入镜，固定手机，保留动作前后各一秒。']:['正对中线，手机在底线后约 3–5 米，条件允许时架高至约 2.5 米。','横屏固定，全程拍到双打场地四角、网带和所有球员。',mode?'让两位搭档都入镜，减少前后重叠，交换场地后另选一段。':'避开邻场干扰，保留发球到落地的完整过程。']
 screen('guide',header(swing?'个人挥拍姿势分析':'对局分析')+(!swing?group('mode',modeNames,mode,'group lit'):group('hand',['右手持拍','左手持拍'],cfg.hand==='右'?0:1,'group lit'))+
 `<div class="card gap"><div class="between"><h2>推荐拍摄角度</h2>${tag(swing?'持拍侧斜后方':'底线正后方')}</div><div class="guide">${diagram(swing,mode>0)}</div><div class="stack">${tips.map(s=>'<div class="bullet">'+s+'</div>').join('')}</div></div>${section('复盘画面')}${group('layout',['实拍 + 模拟','仅模拟'],cfg.layout)}<p class="small gap">建议用 1080p、60 fps 原速拍摄。手机性能和清晰度会影响识别效果。</p>${btn('choose',ico('upload')+'从相册导入视频','full primary gap')}<p class="small center gap1">视频只在本机读取 · 优先使用 MP4 / H.264</p>`)
}
function attach(dest,controls=false){
 $(dest).prepend(film);film.hidden=false;film.controls=controls;film.playsInline=true
}
function preview(){
 corner=0;points=[]
 const dur=film.duration
 cfg.start=0;cfg.end=Math.min(dur,cfg.swing?10:30)
 cfg.names=cfg.swing?['我']:cfg.mode?['近场左','近场右','远场左','远场右']:['近场','远场']
 screen('preview',header(label()+' · 准备分析','guide')+`<div class="video" id="preview"></div><p class="small gap1 ellipsis">${escape(cfg.title)} · ${fmt(dur)}</p>
 <div class="card gap"><h3>选取分析片段</h3><div class="grid gap1">${['开始','结束'].map((s,i)=>`<label>${s}时间（秒）<input type="number" id="time${i}" min="0" max="${dur}" step=".01" value="${i?cfg.end.toFixed(2):0}">${btn('settime:'+i,'用当前画面','secondary small full gap1')}</label>`).join('')}</div><p class="small gap1">可选整场。长视频耗时较久，请保持应用在前台。</p>${btn('all','选择整段 · '+fmt(dur),'tight mint')}</div>
 ${cfg.swing?'':`<div class="card gap"><div class="between"><h3>校准场地</h3><span id="calState">${tag('默认机位',true)}</span></div><p class="small gap1">在四角清楚的一帧暂停，按顺序点选双打外线的四个角。跳过时使用默认透视，估算偏差会更大。</p>
 ${btn('calibrate','标定四角','secondary full gap1')}<div class="gap1" id="calPanel" hidden><p id="hint" class="lime"></p><canvas class="full marking" id="calCanvas"></canvas></div></div>`}
 <div class="card gap"><h3>分析对象</h3><p class="small">可修改名字。双打以开局左右区分，交叉跑位可能换人。</p><div class="grid gap1">${cfg.names.map((n,i)=>`<label>${'ABCD'[i]} · ${n}<input maxlength="12" id="name${i}" value="${n}"></label>`).join('')}</div></div>
 ${btn('analyse','开始本机分析 '+ico('arrow'),'primary full gap')}`)
 attach('#preview',true)
}
function drawCorners(){
 const c=$('#calCanvas'),g=c.getContext('2d')
 c.width=800;c.height=800/cfg.aspect;g.drawImage(film,0,0,c.width,c.height)
 g.strokeStyle='#c4fa52';g.lineWidth=4;g.beginPath()
 points.forEach(([x,y],i)=>{g.lineTo(x*c.width,y*c.height);g.fillStyle='#c4fa52';g.fillRect(x*c.width-6,y*c.height-6,12,12)})
 if(points.length===4)g.closePath()
 g.stroke()
 $('#hint').textContent=points.length===4?'标定完成 · 可重新标定':'请点选 '+['① 近左','② 近右','③ 远右','④ 远左'][points.length]
}
function calibrate(){
 film.pause();$('#calPanel').hidden=false;points=[];drawCorners()
 $('#calCanvas').onclick=e=>{
  if(points.length===4)return
  let r=e.target.getBoundingClientRect()
  points.push([(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height])
  if(points.length===4){
   try{
    courtMap(points)
    const [a,b,c,d]=points
    if(a[0]>=b[0]||d[0]>=c[0]||a[1]<=d[1]||b[1]<=c[1])throw Error()
    cfg.corners=points.slice();cfg.calibrated=true;$('#calState').innerHTML=tag('已标定')
   }catch{points=[];toast('四角位置无效，请按顺序重试')}
  }
  drawCorners()
 }
}
async function analyse(){
 cfg.start=+$('#time0').value;cfg.end=Math.min(film.duration,+$('#time1').value)
 if(!(cfg.start>=0&&cfg.end-cfg.start>=.45))return toast('请选取至少 0.45 秒的有效片段')
 cfg.names=cfg.names.map((s,i)=>$('#name'+i).value.trim()||s)
 detach();abort=new AbortController()
 screen('working',`<div class="card gap2">${hero()}<span class="eyebrow">LOCAL ANALYSIS</span><div class="between"><h2>正在分析画面</h2><h2 class="lime" id="pct">0%</h2></div><div class="progress gap"><div style="width:0"></div></div><p id="step" class="gap">正在加载姿态模型…</p><p class="small">请保持屏幕亮起，避免切换应用。</p>${btn('cancel','取消分析','full secondary gap')}</div>`)
 let lock
 try{
  lock=await navigator.wakeLock?.request('screen').catch(()=>null)
  const r=await scan(film,cfg,(p,n,i)=>{$('#pct').textContent=Math.floor(p*100)+'%';$('.progress div').style.width=p*100+'%';$('#step').textContent='已检查 '+i+' 帧 · '+n+' 帧检出人体'},abort.signal)
  if(abort.signal.aborted)throw Error('已取消')
  result=r;await save();review()
 }catch(e){console.error(e);toast(e.message);preview()}finally{lock?.release();abort=null}
}
file.onchange=()=>{
 const f=file.files[0];if(!f)return
 if(url)URL.revokeObjectURL(url)
 url=URL.createObjectURL(f)
 film.onerror=()=>{if(url)toast('此视频无法解码，请改用 H.264 MP4')}
 film.onloadedmetadata=()=>{
  film.onloadedmetadata=null
  if(!Number.isFinite(film.duration)||!film.videoWidth){toast('无法读取时长或分辨率');return}
  if(restore){
   if(Math.abs(film.duration-cfg.duration)>.25||f.name!==cfg.title){release();return toast('请选择生成本报告的原视频')}
   view=0;render();return
  }
  cfg.title=f.name;cfg.duration=film.duration;cfg.aspect=film.videoWidth/film.videoHeight
  preview()
 }
 film.src=url;film.load()
}

const rally=()=>result.rallies[at]
const curr=()=>rally().shots[shot]
const poseAt=time=>{
 const f=nearest(result.poses,time)
 return f&&Math.abs(f.t-time)<.36?f.people:{}
}
function review(){
 cfg=result.cfg;view=available()?cfg.layout:1
 at=who=shot=tab=0;rate=1;loop=true
 t=rally().shots[0]?.from??rally().peak
 render()
}
function render(){
 detach()
 const r=rally()
 activeView=''
 screen('review',header(result.demo?'混双 · 教学示例':escape(cfg.title),'home',result.demo?tag('模拟数据',true):press('share','up','分享报告'))+
 `<div class="viewer"><div class="player">
 <div class="between"><h3>${cfg.swing?'动作':'回合'} ${at+1}<small> / ${result.rallies.length}</small></h3>${available()?group('view',['双屏','仅模拟','实拍'],view):result.demo?tag('仅模拟'):btn('restore','关联原视频','secondary small')}</div>
 <div class="chips gap1" id="rallies">${result.rallies.map((x,i)=>btn('rally:'+i,'第 '+(i+1)+(cfg.swing?' 次':' 回合'),at===i?'on':'')).join('')}</div>
 <div id="display" class="screen gap1 ${view===0?'split':''}"><div class="video" id="original" ${view===1?'hidden':''}><div class="overlay" id="overlay"></div><span class="label">实拍</span></div><div id="sim" class="sim" ${view===2?'hidden':''}></div></div>
 <div class="between time gap1"><span id="timer"></span><span>${cfg.swing?'姿态投影':result.demo?'教学模拟':cfg.calibrated?'四角已标定':'默认透视 · 低置信'}</span></div>
 <input type="range" aria-label="时间轴" id="scrub" min="${r.start}" max="${r.end}" step=".001" value="${t}">
 <div class="controls">${btn('rate',rate+'×','num','切换倍速')+press('step:-1','prev','后退 0.05 秒','')+btn('play','<span id="play">'+ico('play',23)+'</span>','play','播放或暂停')+press('step:1','skip','前进 0.05 秒','')+press('loop','loop','循环播放',loop?'lime':'muted')}</div>
 <div id="shotlist"></div>
 ${!result.demo?`<div class="between gap1">${btn('range',ico('edit',15)+'编辑片段','small tight')+(!cfg.swing?btn('addshot',ico('plus',15)+'手动标球路','mint small tight'):'')}</div>`:''}
 ${result.warning?'<p class="small orange gap1">'+escape(result.warning)+'</p>':''}
 </div><div class="tabarea">
 ${cfg.swing?'':section('分析对象')+group('who',cfg.names.map((s,i)=>'<span style="color:'+colors[i]+'">'+'ABCD'[i]+'</span><span class="ellipsis">'+escape(s)+'</span>'),who,'group lit')}
 <div class="gap">${group('tab',['问题与建议','数据分析'],tab)}</div>
 <div id="details"></div>
 <details class="small"><summary>结果依据与局限</summary>${notes()}</details>
 </div></div>`)
 if(available()){
  attach('#original');$('#original').style.setProperty('--vw',Math.min(200,cfg.aspect*63)+'dvh');film.currentTime=t;film.playbackRate=rate
 }
 $('#scrub').oninput=e=>{stop();jump(+e.target.value)}
 paint()
 const active=$('#rallies .on')
 if(active)$('#rallies').scrollLeft=active.offsetLeft-$('#rallies').offsetLeft-70
}
function notes(){return `<p class="small">以画面运动间隔划分片段，可能会漏分或多分。手腕速度峰值只代表候选挥拍。关节角为摄像画面二维投影。双打身份按半场和相邻帧位置推测，遮挡和交叉跑位可能错位。</p>
 <p class="small gap1">自动球路根据连续亮点、两端挥拍和脚下投影推测。默认起止高度为 1.8 / 1.5 米，可在球路编辑中改正。水平速度按指数衰减、竖直方向按抛物线估算，速度和高度仅供训练参考。单机位无法精确测速或自动裁决得分。</p>`}
function jump(v){t=clamp(v,rally().start,rally().end);if(available())film.currentTime=t;paint()}
function toggle(){
 if(play){stop();paint();return}
 if(t>=rally().end-.02)jump(rally().start)
 play=true;lastTime=performance.now()
 $('#play').innerHTML=ico('pause',23)
 if(available())film.play().catch(()=>{stop();toast('播放失败，请检查原视频')})
 anim=requestAnimationFrame(tick)
}
function tick(now){
 if(!play)return
 if(now-lastTime<36){anim=requestAnimationFrame(tick);return}
 t=available()?film.currentTime:t+(now-lastTime)/1000*rate;lastTime=now
 if(t>=rally().end-.01||available()&&film.ended){
  if(!loop){stop();jump(rally().end);return}
  jump(rally().start);if(available())film.play().catch(stop)
 }
 paint();anim=requestAnimationFrame(tick)
}
function paint(){
 const r=rally(),people=poseAt(t),b=people[who]
 let idx=r.shots.findIndex(s=>t>=s.from&&t<s.to)
 if(idx<0&&r.shots.length)idx=r.shots.findLastIndex(s=>s.from<=t)
 shot=Math.max(0,idx)
 let s=curr(),live=s&&t>=s.from-.01&&t<=s.to+.01
 $('#timer').textContent=fmt(t-r.start)+' / '+fmt(r.end-r.start)+(result.demo?'':' · 原片 '+t.toFixed(2)+'s')
 $('#scrub').value=t
 if(view!==2)$('#sim').innerHTML=(cfg.swing?(skeleton(b,who)||'<small>此帧未检出姿态</small>'):stage(people,live?s:null,t,who)+(Object.keys(people).length||live?'':'<small class="overlay center" style="top:69%">此帧站位未确认</small>'))+'<span class="label">'+(cfg.swing?'姿态':'模拟')+'</span>'
 if(view!==1){
  let track=live&&s.path?nearest(s.path,t):null
  const issue=b?diagnosis(result,r,who,t)[0]:''
  const callout=issue&&b.points&&b.points[11][2]>.45&&!play?`<span class="callout" style="left:${clamp(b.points[11][0],.32,.68)*100}%;top:${clamp(b.points[11][1]-.13,.25,.82)*100}%">${escape(issue)}</span>`:''
  $('#overlay').innerHTML=skeleton(b,who,false)+callout+(track&&Math.abs(track.t-t)<.1?`<i style="position:absolute;left:${track.p[0]*100}%;top:${track.p[1]*100}%;width:10px;height:10px;border-radius:50%;border:2px solid yellow;transform:translate(-50%,-50%)"></i>`:'')
 }
 const k=[who,tab,shot,Math.floor(t*4)].join('/')
 if(k!==activeView||!play){
  if(!activeView||activeView.split('/')[2]!==String(shot)){
   $('#shotlist').innerHTML=r.shots.length?group('shot',r.shots.map((v,i)=>'球路 '+(i+1)),shot,'chips gap1'):''
   const a=$('#shotlist .on');if(a)a.parentNode.scrollLeft=a.offsetLeft-a.parentNode.offsetLeft-65
  }
  activeView=k
  if(!tab||cfg.swing||!s)panel()
 }
 if(tab&&!cfg.swing&&s)panel()
}
const stat=(k,n,u)=>`<div><small>${k}</small><b class="num">${n??'—'} <small>${u}</small></b></div>`
function panel(){
 const r=rally(),s=curr(),el=$('#details'),name=escape(cfg.names[who])
 const [issue,advice,moment]=diagnosis(result,r,who,t)
 const key=keyPlayer(r,cfg)
 const keyCard=cfg.swing?'':`<div class="card gap"><div class="between"><h3>制胜关键人物</h3>${!result.demo?btn('confirm',ico('edit',15)+'确认','small tight'):tag('示例')}</div>
 ${key?`<h2 style="color:${colors[key.id]}">${escape(cfg.names[key.id])} ${tag(key.confirmed?'已确认':'候选',!key.confirmed)}</h2><p class="gap1">${escape(key.reason)}</p>`:'<p class="gap1">未能判断得分归属，请回看最后一拍并确认关键球员和原因。</p>'}</div>`
 if(!tab){
  el.innerHTML=`<div class="card gap">${tag(name+' · '+fmt(t-r.start))}<div class="accent gap"><h3>${issue}</h3><p>${advice}</p></div>
 ${moment!=null?btn('moment:'+moment,ico('play',16)+'慢放这一拍','secondary full'):''}</div>${keyCard}`
  return
 }
 let b=poseAt(t)[who]
 if(cfg.swing){
  let events=r.events.filter(e=>e.id===who)
  el.innerHTML=`<div class="card gap"><h3>当前姿态 · ${cfg.hand}手</h3><div class="stats gap">${stat('肘关节',b?.elbow,'°')+stat('膝关节',b?.knee,'°')+stat('躯干倾角',b?.trunk,'°')}</div>
  <p class="gap">共检测到 ${events.length} 个手腕运动峰值，点击逐个回看。</p><div class="chips">${events.map(e=>btn('moment:'+e.t,fmt(e.t-r.start))).join('')}</div><p class="small">关节被遮挡时显示 —。单人近景不能确定全场球速和高度。</p></div>`
  return
 }
 const pos=b?.feetOK&&b.pos
 const data=`<p class="small gap">${name} · ${pos?'估计距网 '+Math.abs(pos[1]-6.7).toFixed(1)+' 米':'此帧站位未确认'} · 片段长 ${(r.end-r.start).toFixed(2)} 秒</p>`
 if(!s){
  el.innerHTML=`<div class="card gap"><h3>球路证据不足</h3><p class="gap1">没有同时追踪到连续球影和两端的击球动作。请标记击球、接球或落地时刻与位置，生成球速和飞行曲线。</p>${btn('addshot','标注一条球路','primary full gap')}${data}</div>`
  return
 }
 const f=flight(s,t)
 el.innerHTML=`<div class="card gap"><div class="between"><h3>球路 ${shot+1} · ${escape(cfg.names[s.id])}</h3>${tag(s.source,true)}</div>
 <p class="small gap1">${t<s.from?'显示起点':t>s.to?'显示终点':'当前时刻'} · 以下为模型估算</p>
 <div class="stats gap">${stat('推测球速',Math.round(f.v),'km/h')+stat('离地高度',f.h.toFixed(2),'m')+stat('飞行总时长',f.dt.toFixed(2),'s')}</div>
 <div class="grid gap"><div><small>速度曲线 · km/h</small>${curve(s,t)}</div><div><small>俯视轨迹 · 起点 → 终点</small>${topView(s,t)}</div></div>
 <p class="small">初速约 ${Math.round(flight(s,s.from).v)} km/h · 水平距离 ${dist(s.a,s.b).toFixed(1)} m</p>${data}${!result.demo?btn('editshot','修改球路与高度','full secondary gap'):''}</div>`
}
function editShot(edit){
 stop()
 const r=rally(),s=edit?curr():null
 let a=s?.a,b=s?.b
 const z=Math.min(t,r.end-.2)
 openSheet(edit?'修正球路':'标注球路',`<p class="gap">时间为原视频内的秒数。选中起止时刻后，依次点选俯视场地的起点和终点，左侧对应近场。</p>
 <label class="gap1">击球人<select id="hitter">${options(s?.id??who)}</select></label>
 <div class="grid gap1"><label>击球时间（秒）<input type="number" step=".01" id="from" value="${(s?.from??z).toFixed(2)}"></label><label>接球 / 落地（秒）<input type="number" step=".01" id="to" value="${(s?.to??Math.min(r.end,z+.75)).toFixed(2)}"></label>
 <label>起始高度（米）<input type="number" step=".1" id="high" value="${s?.h??1.8}"></label><label>终点高度（米）<input type="number" step=".1" id="low" value="${s?.z??0}"></label></div>
 <p class="small gap1">落地请填 0，接球请估计接触高度。</p>
 <div class="cal gap1" id="flat"></div><p class="lime" id="pointHint"></p>
 <p class="orange" id="err"></p>${btn('saveShot','保存并计算','full primary gap1')}${edit?btn('delshot','删除这条球路','danger full'):''}`)
 function refresh(){
  $('#flat').innerHTML=topView(null,0,a,b)
  $('#pointHint').textContent=b?'已标记起点和终点 · 再点重新标记':a?'② 请选择终点':'① 请选择击球起点'
 }
 refresh()
 $('#flat').onclick=e=>{
  const box=$('#flat svg').getBoundingClientRect()
  const p=[6.1*clamp(((e.clientY-box.top)/box.height*101.4-8)/85.4),13.4*clamp(((e.clientX-box.left)/box.width*203.6-8)/187.6)]
  if(!a||b){a=p;b=null}else b=p
  refresh()
 }
 $('[data-do=saveShot]').onclick=()=>{
  const from=+$('#from').value,to=+$('#to').value,h=+$('#high').value,z=+$('#low').value,id=+$('#hitter').value
  if(!a||!b||to-from<.08||to-from>5||from<r.start-.006||to>r.end+.006||h<0||z<0||h>5||z>5||dist(a,b)<.1)return $('#err').textContent='请在片段内标记不同的两点，飞行 0.08–5 秒，高度 0–5 米。'
  if(r.shots.some(v=>v!==s&&from<v.to-.005&&to>v.from+.005))return $('#err').textContent='时间与已有球路重叠，请调整起止时刻。'
  r.shots=r.shots.filter(v=>v!==s).concat({from,to,a,b,h,z,id,source:'手动估算'}).sort((a,b)=>a.from-b.from)
  t=clamp(from+.001,r.start,r.end);tab=1;sheet.close();save();render()
 }
}
const options=n=>cfg.names.map((name,i)=>`<option value="${i}" ${i===n?'selected':''}>${escape(name)}</option>`).join('')
function confirmKey(){
 stop()
 const r=rally()
 openSheet('确认制胜关键人物',`<label class="gap">球员<select id="winner">${options(keyPlayer(r,cfg)?.id??who)}</select></label><label class="gap">制胜原因<textarea maxlength="240" id="reason" rows="3" placeholder="例如，封住网前后逼出短球">${escape(r.reason)}</textarea></label><p class="orange" id="err"></p>${btn('setkey','保存到本回合','primary full gap')}${btn('resetkey','清除手动判断','full muted')}`)
}
function range(){
 stop()
 const r=rally()
 openSheet('编辑片段',`<p class="gap">时间相对于原视频。可修正自动切分位置，或在当前播放点拆分。修改边界后请复核关键人物。</p><div class="grid gap"><label>开始（秒）<input type="number" id="rs" value="${r.start.toFixed(2)}"></label><label>结束（秒）<input type="number" id="re" value="${r.end.toFixed(2)}"></label></div><p id="err" class="orange"></p>${btn('trim','保存范围','primary full gap')+btn('split','在 '+fmt(t)+' 拆分','full secondary gap1')+(at+1<result.rallies.length?btn('merge','与下一段合并','full secondary gap1'):'')}`)
}
function adjust(op){
 const rs=result.rallies,r=rally(),start=+$('#rs').value,end=+$('#re').value
 const chunk=(a,b,src=r)=>({...src,start:a,end:b,key:null,reason:'',peak:clamp(src.peak,a,b),shots:src.shots.filter(s=>s.from>=a-.006&&s.to<=b+.006),events:src.events.filter(e=>e.t>=a&&e.t<=b)})
 if(op==='split'){
  if(t-r.start<.2||r.end-t<.2)return $('#err').textContent='两段需各保留至少 0.2 秒。'
  rs.splice(at,1,chunk(r.start,t),chunk(t,r.end));at++
 }else if(op==='merge'){
  const x=rs[at+1];rs.splice(at,2,chunk(r.start,x.end,{...r,shots:r.shots.concat(x.shots),events:r.events.concat(x.events)}))
 }else{
  const lo=rs[at-1]?.end??cfg.start,hi=rs[at+1]?.start??cfg.end
  if(start<lo-.006||end>hi+.006||end-start<.2)return $('#err').textContent='请在 '+lo.toFixed(2)+' 至 '+hi.toFixed(2)+' 秒内选择至少 0.2 秒。'
  rs[at]=chunk(Math.max(start,lo),Math.min(hi,end))
 }
 t=rally().start;sheet.close();save();render()
}

const native=location.hostname==='appassets.androidplatform.net'
const newer=v=>/^\d+\.\d+\.\d+$/.test(v)&&v.localeCompare(version,'en',{numeric:true})>0
async function updates(manual){
 try{
  const path=native?'https://laity-w-sudo.github.io/Badminton-Review-Software/version.json':'./version.json'
  const response=await fetch(path+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error()
  latest=await response.json()
  if(manual&&$('#versions'))$('#versions').innerHTML=versions()
  if(!newer(latest.version)){if(manual)toast('已是最新版本 v'+version);return}
  if(!manual&&route!=='home')return
  if(!manual){
   if(!$('#notice'))app.insertAdjacentHTML('afterbegin','<div id="notice">'+btn('update','发现新版本 '+escape(latest.version)+' · 点击更新','full secondary')+'</div>')
   return
  }
  openSheet('发现新版本 v'+escape(latest.version),`<p class="gap">${escape(latest.date)} · ${escape(latest.history[0].notes)}</p><p class="gap">${native?'下载完成后按系统提示确认安装。':'下载后重新打开，保留本机记录。'}</p>${btn('apply','立即更新','primary full gap')}`)
 }catch{if(manual)toast('暂时无法连接更新服务，请稍后重试')}
}
async function apply(){
 sheet.close()
 if(native){location.href='laity://update/'+latest.version;return}
 if(!registration)return location.reload()
 try{
  await registration.update()
  let waiting=registration.waiting||registration.installing
  if(!waiting){location.reload();return}
  toast('正在下载新版本，请保持页面打开')
  navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
  const activate=()=>{if(waiting.state==='installed')waiting.postMessage('activate');if(waiting.state==='redundant')toast('下载失败，已保留原版本')}
  waiting.addEventListener('statechange',activate);activate()
 }catch{toast('网络不可用，请稍后再试')}
}
if(!native&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>registration=reg).catch(console.warn)
function feedback(){
 openSheet('问题与建议',`<p class="gap">反馈将前往本项目的 GitHub Issues，需登录后确认发布。内容公开，请勿填写个人隐私。不会附带视频。</p>
 <select id="kind" class="gap"><option>分析结果</option><option>视频导入</option><option>安装与更新</option><option>体验建议</option></select><textarea id="msg" rows="5" maxlength="500" placeholder="描述问题、手机型号和重现步骤…" class="gap"></textarea><p id="err" class="orange"></p>${btn('send','前往 GitHub 提交 '+ico('up',16),'primary full gap')}`)
}
function outside(url){
 if(native||window.webkit?.messageHandlers?.laity)location.href=url
 else window.open(url,'_blank','noopener,noreferrer')
}
async function share(){
 stop()
 let text=['中羽在线复盘 · '+label()+' · '+cfg.title,'Laity v'+version,'单机位推测，仅供训练参考。']
 result.rallies.forEach((r,i)=>{
  const k=keyPlayer(r,cfg)
  text.push('','第 '+(i+1)+' 段 '+fmt(r.start)+' – '+fmt(r.end))
  if(k)text.push('关键人物'+(k.confirmed?'':'（候选）')+' '+cfg.names[k.id]+' · '+k.reason)
  cfg.names.forEach((n,j)=>{const [issue,advice]=diagnosis(result,r,j,r.peak);text.push(n+' · '+issue+'。'+advice)})
  r.shots.forEach((s,j)=>text.push('球路 '+(j+1)+' · '+cfg.names[s.id]+' · '+s.source+' · 初速约 '+Math.round(flight(s,s.from).v)+' km/h · '+(s.to-s.from).toFixed(2)+' 秒'))
 })
 text=text.join('\n')
 if(navigator.share)try{await navigator.share({title:'中羽在线复盘',text});return}catch(e){if(e.name==='AbortError')return}
 openSheet('复盘报告',`<textarea class="gap" readonly rows="12" id="report">${escape(text)}</textarea>${btn('copy','复制报告','primary full gap')}`)
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');if(!b)return
 const [a,v]=b.dataset.do.split(':'),n=Number(v)
 switch(a){
 case 'home':return home()
 case 'history':return home(true)
 case 'me':return me()
 case 'close':return sheet.close()
 case 'setup':return setup(!n)
 case 'guide':release();return guide()
 case 'mode':cfg.mode=n;return guide()
 case 'hand':cfg.hand=n?'左':'右';return guide()
 case 'layout':cfg.layout=n;return guide()
 case 'choose':case 'restore':restore=a==='restore';file.value='';return file.click()
 case 'settime':$('#time'+n).value=film.currentTime.toFixed(2);return
 case 'all':$('#time0').value=0;$('#time1').value=film.duration.toFixed(3);return
 case 'calibrate':return calibrate()
 case 'analyse':return analyse()
 case 'cancel':abort?.abort();return
 case 'demo':release();result=demo();return review()
 case 'record':result=records[n];return review()
 case 'remove':return openSheet('删除本地记录？','<p class="gap">只删除分析记录，保留原视频。</p>'+btn('delete:'+n,'确认删除','danger full secondary gap'))
 case 'delete':await store('delete',records[n].created);sheet.close();return home(true)
 case 'view':view=n;return render()
 case 'tab':tab=n;break
 case 'who':who=n;break
 case 'loop':loop=!loop;b.className=loop?'lime':'muted';return
 case 'play':return toggle()
 case 'step':stop();return jump(t+n*.05)
 case 'rate':rate=({1:.25,.25:.5,.5:.75,.75:1})[rate];film.playbackRate=rate;b.textContent=rate+'×';return
 case 'rally':at=n;shot=0;t=rally().start;return render()
 case 'shot':stop();return jump(rally().shots[n].from+.001)
 case 'moment':stop();rate=.5;film.playbackRate=rate;$('[data-do=rate]').textContent='0.5×';jump(n-.42);return toggle()
 case 'addshot':return editShot(false)
 case 'editshot':return editShot(true)
 case 'delshot':rally().shots.splice(shot,1);sheet.close();save();return render()
 case 'range':return range()
 case 'trim':case 'merge':case 'split':return adjust(a)
 case 'confirm':return confirmKey()
 case 'setkey':case 'resetkey':{
  const reason=a==='setkey'?$('#reason').value.trim():''
  if(a==='setkey'&&!reason)return $('#err').textContent='请写下这位球员的制胜原因。'
  rally().reason=reason;rally().key=reason?+$('#winner').value:null
  sheet.close();save();return panel()
 }
 case 'feedback':return feedback()
 case 'send':{
  const msg=$('#msg').value.trim()
  if(!msg)return $('#err').textContent='请填写反馈内容'
  outside(host+'/issues/new?title='+encodeURIComponent('['+$('#kind').value+'] '+msg.slice(0,32))+'&body='+encodeURIComponent(msg+'\n\n中羽在线复盘 v'+version))
  return
 }
 case 'share':return share()
 case 'copy':$('#report').select();try{await navigator.clipboard.writeText($('#report').value);sheet.close();toast('报告已复制')}catch{if(document.execCommand('copy')){sheet.close();toast('报告已复制')}}return
 case 'update':return updates(true)
 case 'apply':return apply()
 case 'install':return openSheet('手机安装',`<h3 class="gap">iPhone</h3><p>在 Safari 打开本站，轻点分享，选择“添加到主屏幕”，开启“作为网页 App 打开”后添加。首次打开时请联网，等模型缓存完成。</p><h3 class="gap">安卓</h3><p>从 GitHub 发布页下载 APK，按系统提示安装。也可从浏览器添加到主屏幕。</p>${btn('apk','前往下载 APK','full primary gap')}`)
 case 'apk':return outside(host+'/releases/latest')
 case 'about':return openSheet('分析与隐私',notes()+'<p class="gap">视频、姿态点和报告均在本机处理。清除站点数据或卸载可能丢失报告。联网仅用于获取程序资源、检查更新和用户主动发起的反馈、分享。</p><p class="small gap">使用 Google MediaPipe Pose Landmarker Lite 和 Tasks Vision，遵循 Apache License 2.0。</p>'+btn('license','查看开源许可','mint full'))
 case 'license':return outside(host+'/blob/main/THIRD_PARTY.md')
 default:return
 }
 for(const child of b.parentNode.children)child.classList.toggle('on',child===b)
 activeView='';paint()
})
window.addEventListener('pagehide',stop)
let checked=Date.now()
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stop()
 else if(Date.now()-checked>3600000){checked=Date.now();updates(false)}
})
window.addEventListener('offline',()=>toast('已离线，本地视频仍可分析'))
home().then(()=>updates(false))
