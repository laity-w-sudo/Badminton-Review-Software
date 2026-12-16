import {nearest,dist,lerp,clamp} from './engine.mjs'
export function demo(){
 const cfg={swing:false,mode:3,names:['小林','小羽','阿澈','小乔'],title:'混双 · 前后场轮转',layout:1,calibrated:true,aspect:1.778}
 const poses=[],rallies=[]
 const sets=[
 [[0,1.1,1.8,.83,2.1],[3,4.9,10.2,1.1,1.7],[1,3.8,5.1,.62,2.1],[2,1.6,8.5,.82,1.4],[0,2.4,3.6,.60,2.5],[null,5.5,12.5,0,0]],
 [[2,2.1,12.1,.75,2.2],[0,1.2,2.2,.87,1.3],[3,4.6,9.7,.67,2.3],[1,5,5.6,1.43,1.6],[null,.9,12.8,0,0]],
 [[1,4.7,4.8,.71,1.3],[2,1,8.5,1.25,1.55],[0,2.8,1.1,.85,2.2],[3,4.6,11.9,.68,2.4],[null,1.6,2.4,0,0]]]
 sets.forEach((arr,i)=>{
  let start=i*6,time=start,shots=[]
  for(let j=0;j<arr.length-1;j++){
   let [id,x,y,d,h]=arr[j],next=arr[j+1]
   shots.push({a:[x,y],b:next.slice(1,3),from:time,to:time+d,id,h,z:next[4],source:'教学模拟'})
   time+=d
  }
  for(let t=start;t<=time+.05;t+=.065){
   let people={}
   for(let id=0;id<4;id++){
    const base=[[1.85,2.8],[4.3,4.8],[1.7,10.9],[4.4,9]][id]
    let near=nearest(shots.filter(s=>s.id===id).map(s=>({...s,t:s.from})),t)
    const w=near?clamp(1-Math.abs(near.t-t)/1.1):0
    people[id]={pos:base.map((x,k)=>lerp(x,near?.a[k]||x,w)),raised:w>.69,feetOK:true}
   }
   poses.push({t,people})
  }
  rallies.push({start,end:time,shots,events:[],key:shots.at(-1).id,peak:shots.at(-1).from,reason:['小林在中前场抢到高点，突击远端空当，让对手来不及回位。','小羽在网前把球推到后场两个防守人的身后，拉开了纵深。','小乔从后场压向斜线，近场搭档都来不及补位。'][i]})
 })
 return {demo:true,cfg,rallies,poses}
}
export function diagnosis(report,r,id,t){
 const {cfg,poses}=report
 const samples=poses.filter(f=>f.t>=r.start&&f.t<=r.end&&f.people[id])
 const current=nearest(samples,t)
 if(cfg.swing){
  const peak=r.events.find(e=>e.id===id&&Math.abs(e.t-t)<.24)||r.events.filter(e=>e.id===id).sort((a,b)=>b.speed-a.speed)[0]
  const body=nearest(samples,peak?.t??r.peak)?.people[id]
  if(!body)return ['暂时无法判断挥拍姿势','没有检出清晰的身体关键点。请从持拍侧斜后方拍摄，避免球拍和躯干遮挡手臂。']
  if(!peak)return ['未定位到明显挥拍峰值','请在全身入镜的前提下拍摄一次完整挥拍。可拖动进度条查看各帧关节角度。']
  const notes=[]
  if(body.elbow!=null&&body.raised&&body.elbow<115)notes.push(['高位挥拍时肘部仍弯曲','此帧肘角约 '+body.elbow+'°。若练习高远球，可提前侧身，把击球位置移到肩的斜前上方，试着在触球前自然伸展。'])
  if(body.trunk!=null&&body.trunk>28)notes.push(['复查上身倾斜','画面内躯干偏离竖直方向约 '+body.trunk+'°。慢放检查击球后能否站稳，再练一次小步调整后挥拍。'])
  if(body.knee!=null&&body.knee>166)notes.push(['检查下肢是否过直','持拍侧膝角约 '+body.knee+'°。如果这时仍在准备发力，试着让膝盖保持弹性，用蹬转带动挥拍。'])
  if(notes.length)return [...notes[0],peak?.t??r.peak]
  return ['比较引拍与随挥的节奏','手腕在画面中的移动峰值约在第 '+(peak.t-r.start).toFixed(2)+' 秒。慢放观察肩、肘、手腕是否依次向前，随挥后是否能及时回到准备姿势。',peak.t]
 }
 if(!current)return ['该球员的站位证据不足','尝试标定场地或切换分析对象。也可以手动补充球路，再结合落区检查回位。']
 const reliable=samples.filter(f=>f.people[id].feetOK&&f.people[id].pos)
 if(!reliable.length)return ['脚部被遮挡','请保留脚下场线和身体全貌，再查看移动距离与搭档间距。']
 const f=nearest(reliable,t),b=f.people[id],p=b.pos,partner=f.people[id^1],when=f.t
 if(cfg.names.length===4&&partner?.feetOK&&dist(p,partner.pos)<1.85)return ['搭档覆盖区可能重叠','这一帧两人相距约 '+dist(p,partner.pos).toFixed(1)+' 米。对方进攻时检查两侧空当，主动叫球并分开防区。',when]
 const edge=Math.min(p[0],6.1-p[0])
 if(edge<1.25)return ['边线附近的回位','当前脚下投影距边线约 '+Math.abs(edge).toFixed(1)+' 米。对手回球前，先向场内垫一步，留意反方向空当。',when]
 const net=Math.abs(p[1]-6.7)
 if(net<1.92)return ['网前注意身后空当','此时距网约 '+net.toFixed(1)+' 米。封网时拍头抬起，看到对手挑球后及时让出后撤通道。',when]
 if(net>4.5)return ['留意后场击球后的第一步','估计站位距网 '+net.toFixed(1)+' 米。后场出球后及时向前回收，防止下一拍被吊到网前。',when]
 return ['检查对手出球时的准备姿势','站位投影距网约 '+net.toFixed(1)+' 米。对照对手触球瞬间，检查自己能否从小幅分腿垫步向两侧启动。',when]
}
