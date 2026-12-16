export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const lerp=(a,b,t)=>a+(b-a)*t
export const W=6.1,L=13.4
export const defaultCorners=[[.06,.94],[.94,.94],[.70,.36],[.30,.36]]
// Solve a projective transform from normalized source coordinates to metres.
export function courtMap(corners){
 const a=[]
 corners.forEach(([x,y],i)=>{
  const [u,v]=[[0,0],[W,0],[W,L],[0,L]][i]
  a.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])
 })
 for(let k=0;k<8;k++){
  let j=k
  for(let r=k+1;r<8;r++)if(Math.abs(a[r][k])>Math.abs(a[j][k]))j=r
  ;[a[j],a[k]]=[a[k],a[j]]
  const m=a[k][k]
  if(Math.abs(m)<1e-8)throw Error('请按顺序重新标定四角')
  a[k]=a[k].map(v=>v/m)
  for(let r=0;r<8;r++)if(r!==k){
   let c=a[r][k]; a[r]=a[r].map((v,i)=>v-c*a[k][i])
  }
 }
 const h=a.map(r=>r[8])
 return ([x,y])=>{
  let d=h[6]*x+h[7]*y+1
  return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]
 }
}
export function frameSignals(data,prev,w,h){
 const g=new Uint8Array(w*h),mask=new Uint8Array(g.length),zones=[0,0,0,0]
 let changed=0
 for(let i=0,j=0;i<g.length;i++,j+=4){
  const c=g[i]=(data[j]+data[j+1]*2+data[j+2])>>2
  if(!prev)continue
  let delta=c-prev[i]
  if(Math.abs(delta)>27){
   changed++
   zones[(i%w>=w/2?1:0)+(i<w*h*.53?2:0)]++
  }
  if(delta>32&&c>162&&Math.max(data[j],data[j+1],data[j+2])-Math.min(data[j],data[j+1],data[j+2])<78)mask[i]=1
 }
 const spots=[],stack=[]
 for(let i=w+1;i<g.length-w-1;i++){
  if(!mask[i])continue
  let minX=w,minY=h,maxX=0,maxY=0,sx=0,sy=0,n=0,lum=0
  mask[i]=0;stack.push(i)
  while(stack.length){
   let j=stack.pop(),x=j%w,y=j/w|0
   sx+=x;sy+=y;n++;lum+=g[j]
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)
   for(const k of [j-1,j+1,j-w,j+w])if(mask[k]){stack.push(k);mask[k]=0}
  }
  if(n<2||n>95||maxX-minX>16||maxY-minY>16||minY<h*.035||maxY>h*.97)continue
  let x=Math.round(sx/n),y=Math.round(sy/n)
  const contrast=lum/n-(g[y*w+x-6]+g[y*w+x+6]+g[(y-6)*w+x]+g[(y+6)*w+x])/4
  if(contrast>26)spots.push({p:[sx/n/w,sy/n/h],q:(contrast+lum/n*.4)/240})
 }
 return {g,motion:changed/g.length,zones,spots:spots.sort((a,b)=>b.q-a.q).slice(0,14)}
}
// Connect only moving candidates supported by successive frames and consistent direction.
export function shuttleTracks(frames){
 let active=[],finished=[]
 for(const f of frames){
  const possible=[]
  for(let a of active){
   const b=a.at(-1),c=a.at(-2),dt=f.t-b.t
   if(dt>.20)continue
   for(let s of f.spots){
    let speed=dist(s.p,b.p)/dt
    if(speed<.03||speed>3.6)continue
    const estimate=c?b.p.map((v,i)=>v+(v-c.p[i])*dt/(b.t-c.t)):b.p
    let err=dist(estimate,s.p)
    if(c&&err>.046+dt*.52)continue
    possible.push({a,s,score:err-.022*s.q-.009*Math.min(a.length,6)})
   }
  }
  let used=new Set()
  for(let {a,s} of possible.sort((a,b)=>a.score-b.score)){
   if(used.has(a)||used.has(s))continue
   a.push({t:f.t,p:s.p});used.add(a);used.add(s)
  }
  active=active.filter(a=>{if(f.t-a.at(-1).t<.195)return true;finished.push(a);return false})
  for(const s of f.spots)if(!used.has(s))active.push([{t:f.t,p:s.p}])
 }
 return finished.concat(active).filter(a=>a.length>=4&&a.at(-1).t-a[0].t>=.16&&Math.max(...a.map(p=>dist(p.p,a[0].p)))>.075)
}
export function angle(a,b,c,aspect=1){
 const x=(a[0]-b[0])*aspect,y=a[1]-b[1],u=(c[0]-b[0])*aspect,v=c[1]-b[1]
 return Math.round(Math.acos(clamp((x*u+y*v)/(Math.hypot(x,y)*Math.hypot(u,v)||1),-1,1))*180/Math.PI)
}
export function bodyInfo(points,hand,aspect){
 const k=hand==='左'?0:1
 const [shoulder,elbow,wrist,hip,knee,ankle]=[11,13,15,23,25,27].map(i=>points[i+k])
 const good=(...pts)=>pts.every(p=>p&&p[2]>.45)
 const foot=[(points[27][0]+points[28][0])/2,Math.max(points[27][1],points[28][1])]
 const trunk=good(shoulder,hip)?Math.round(Math.atan2(Math.abs(shoulder[0]-hip[0])*aspect,hip[1]-shoulder[1])*180/Math.PI):null
 return {foot,wrist,aspect,elbow:good(shoulder,elbow,wrist)?angle(shoulder,elbow,wrist,aspect):null,
  knee:good(hip,knee,ankle)?angle(hip,knee,ankle,aspect):null,trunk,points,
  feetOK:good(points[27],points[28]),raised:good(shoulder,wrist)&&wrist[1]<shoulder[1]}
}
export function assignBodies(raw,last,cfg){
 const map=courtMap(cfg.corners)
 const candidates=raw.map(p=>bodyInfo(p,cfg.hand,cfg.aspect)).filter(b=>b.points[11][2]>.4&&b.points[23][2]>.35)
 const people={}
 if(cfg.swing){if(candidates[0])people[0]=candidates[0];return people}
 for(let b of candidates)b.pos=map(b.foot)
 for(let side=0;side<2;side++){
  const n=cfg.names.length/2
  let bs=candidates.filter(b=>b.pos[0]>-1&&b.pos[0]<7.1&&b.pos[1]>-2&&b.pos[1]<15.4&&+(b.pos[1]>6.7)===side)
  let slots=Array.from({length:n},(_,j)=>j+side*n)
  const pairs=bs.flatMap(b=>slots.map(i=>({b,i,d:dist(b.pos,last[i]?.pos||[n===1?3.05:i%2?4.6:1.5,side?10:3])})))
  for(let {b,i} of pairs.sort((a,b)=>a.d-b.d))if(!people[i]&&!Object.values(people).includes(b))people[i]=b
 }
 return people
}
export const nearest=(arr,t)=>arr.reduce((a,f)=>!a||Math.abs(f.t-t)<Math.abs(a.t-t)?f:a,null)
export function splitRallies(frames,tracks,swing){
 const sorted=frames.map(f=>f.motion).sort((a,b)=>a-b)
 const threshold=Math.max(.0014,Math.min(.035,sorted[Math.floor(sorted.length*.25)]*1.7))
 let groups=[]
 for(const f of frames){
  if(f.motion<threshold||f.motion>.62)continue
  let group=groups.at(-1)
  if(!group||f.t-group.end>(swing?.6:1.48))groups.push({start:f.t,end:f.t})
  else group.end=f.t
 }
 return groups.filter(g=>g.end-g.start>(swing?.18:.45)).map(g=>({
  start:Math.max(frames[0].t,g.start-.24),end:Math.min(frames.at(-1).t,g.end+.29)
 }))
}
export function buildRally(rows,tracks,start,end,cfg){
 const frames=rows.filter(f=>f.t>=start&&f.t<=end)
 const peaks=[],prev={}
 for(const f of frames){
  for(const [id,b] of Object.entries(f.people||{})){
   const last=prev[id]
   const shoulder=cfg.hand==='左'?11:12
   const rel=p=>[p.wrist[0]-p.points[shoulder][0],p.wrist[1]-p.points[shoulder][1]]
   let speed=last&&f.t-last.t<.5&&b.wrist[2]>.45&&last.body.wrist[2]>.45?dist(rel(b),rel(last.body))/(f.t-last.t):0
   prev[id]={t:f.t,id:+id,body:b,speed}
   peaks.push(prev[id])
  }
 }
 let events=[]
 for(const e of peaks.slice().sort((a,b)=>b.speed-a.speed)){
  if(e.speed<.15||events.some(x=>Math.abs(x.t-e.t)<(cfg.swing?.52:.30)))continue
  events.push(e)
 }
 events.sort((a,b)=>a.t-b.t)
 const shots=[]
 if(!cfg.swing){
  for(let i=1;i<events.length;i++){
   const a=events[i-1],b=events[i],t=b.t-a.t
   if(t<.18||t>2.5||!a.body.feetOK||!b.body.feetOK||Math.floor(a.id*2/cfg.names.length)===Math.floor(b.id*2/cfg.names.length))continue
   const track=tracks.filter(arr=>arr.filter(p=>p.t>=a.t&&p.t<=b.t).length>=4).sort((x,y)=>y.length-x.length)[0]
   if(!track)continue
   const path=track.filter(p=>p.t>=a.t&&p.t<=b.t)
   if(dist(path[0].p,a.body.wrist)>.4||dist(path.at(-1).p,b.body.wrist)>.4||dist(path[0].p,path.at(-1).p)<.09)continue
   const clean=p=>[clamp(p[0],0,W),clamp(p[1],0,L)]
   shots.push({a:clean(a.body.pos),b:clean(b.body.pos),from:a.t,to:b.t,id:a.id,source:'自动推测',h:1.8,z:1.5,path})
  }
 }
 const peak=frames.reduce((a,b)=>!a||b.motion>a.motion?b:a,null)
 return {start,end,shots,events:events.map(e=>({id:e.id,t:e.t,speed:e.speed})),peak:peak?.t??start,key:null,reason:''}
}
// Model horizontal drag using an exponential decay and a vertical parabolic arc.
// Heights and court endpoints are adjustable constraints, not triangulated coordinates.
export function flight(s,t){
 const dt=s.to-s.from,elapsed=clamp(t-s.from,0,dt),u=elapsed/dt,d=dist(s.a,s.b)
 const k=1.15,den=-Math.expm1(-k*dt),r=-Math.expm1(-k*elapsed)/den
 const vz=(s.z-s.h)/dt+4.905*dt
 const h=Math.max(0,s.h+vz*elapsed-4.905*elapsed*elapsed)
 return {p:s.a.map((a,i)=>lerp(a,s.b[i],r)),h,v:3.6*Math.hypot(d*k*Math.exp(-k*elapsed)/den,vz-9.81*elapsed),u,dt}
}
export function keyPlayer(r,cfg){
 if(cfg.swing)return null
 if(r.key!==null)return {id:r.key,reason:r.reason||'根据复看结果手动确认。',confirmed:true}
 const s=r.shots.at(-1)
 if(!s){
  const last=r.events.at(-1)
  if(!last||r.end-last.t>2.5)return null
  return {id:last.id,reason:'该球员在片段结束前 '+(r.end-last.t).toFixed(2)+' 秒出现最后一个明显的手腕运动峰值。未确认触球或得分，请回看并修正。',confirmed:false}
 }
 const zone=s.b[1]<2.5||s.b[1]>10.9?'后场':Math.abs(s.b[1]-6.7)<2.1?'网前':'中场'
 return {id:s.id,reason:'最后一条有效球路指向'+zone+'，横向调动约 '+Math.abs(s.a[0]-s.b[0]).toFixed(1)+' 米。请结合得分画面确认。',confirmed:false}
}
