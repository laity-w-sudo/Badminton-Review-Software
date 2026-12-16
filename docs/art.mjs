import {flight,clamp,W,L,nearest} from './engine.mjs'
const paths={
 home:'M3 10L12 3L21 10V21H14V14H10V21H3Z',book:'M5 3H19V21L12 17L5 21Z',user:'M3 21Q3 14 12 14T21 21M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7',
 back:'M15 5L8 12L15 19',next:'M9 5L16 12L9 19',arrow:'M4 12H20M13 5L20 12L13 19',up:'M4 20L20 4M6 4H20V18',play:'M6 4L20 12L6 20Z',pause:'M8 5V19M16 5V19',prev:'M18 5L8 12L18 19ZM5 5V19',skip:'M6 5L16 12L6 19ZM19 5V19',upload:'M3 15V20H21V15M12 16V3M6 9L12 3L18 9',
 clip:'M3 5H21V19H3ZM8 5V19M16 5V19M3 10H8M3 14H8M16 10H21M16 14H21',clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14',chat:'M21 14Q21 18 17 18H10L4 22V17Q2 17 2 13V7Q2 3 6 3H17Q21 3 21 7ZM7 9H16M7 13H12',loop:'M19 6H7Q3 6 3 12M15 2L19 6L15 10M5 18H17Q21 18 21 12M9 14L5 18L9 22',edit:'M3 21L4 15L16 3L21 8L9 20ZM13 6L18 11',star:'M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z',download:'M3 16V21H21V16M12 3V16M7 11L12 16L17 11',lock:'M5 10H19V21H5ZM8 10V7A4 4 0 1 1 16 7V10M12 14V17',trash:'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',plus:'M3 12H21M12 3V21',close:'M5 5L19 19M19 5L5 19',expand:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',tick:'M3 12L9 18L21 6',info:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 11V17M12 7V7.2'
}
export const ico=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
export const colors=['#c4fa52','#75e3cd','#ff9670','#c2a6ff']
export const svg=(box,content,cls='')=>`<svg class="${cls}" viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${content}</svg>`
const line=(a,b,c,w=1,dash='')=>`<path d="M${a} L${b}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" fill="none" stroke-linecap="round"/>`
const dot=(p,r,c)=>`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}"/>`
const text=(x,y,str,c='#fff',size=11)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="700" text-anchor="middle">${str}</text>`
const chain=(ps,c,w=1,dash='')=>`<polyline points="${ps.join(' ')}" stroke="${c}" stroke-width="${w}" fill="none" stroke-dasharray="${dash}" stroke-linecap="round" stroke-linejoin="round"/>`
const polygon=(ps,c,stroke='none')=>`<polygon points="${ps.join(' ')}" fill="${c}" stroke="${stroke}"/>`
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
export function court(proj,fill='#165952'){
 let s=polygon([[0,0],[W,0],[W,L],[0,L]].map(proj),fill,'#a5e0d9')
 for(let x of [.46,5.64])s+=line(proj([x,0]),proj([x,L]),'#aad6d6',.72)
 for(let y of [.76,4.72,6.7,8.68,12.64])s+=line(proj([0,y]),proj([W,y]),'#aad6d6',.72)
 for(let y of [0,L])s+=line(proj([W/2,y]),proj([W/2,y?8.68:4.72]),'#aad6d6',.72)
 return s
}
const iso=([x,y,z=0])=>[27+y*21.5+x*11,141+x*13-y*4.8-z*21]
export function athlete(x,y,c,flip=1,k=1,reach=.4){
 return `<g transform="translate(${x} ${y}) scale(${k*flip} ${k})"><ellipse rx="17" ry="4" fill="#02142266"/><g stroke-linecap="round" stroke-linejoin="round" fill="none">
 <path d="M-10 -1L-4 -10L0 -20L10 -12L13 -2" stroke="#e5c4aa" stroke-width="4.5"/>
 <path d="M-10 -1h-5M13 -2h5" stroke="white" stroke-width="3"/>
 <path d="M-4 -14L0 -21L7 -16" stroke="#101927" stroke-width="8"/>
 <path d="M2 -33L-7 -28L-14 -33" stroke="#ffdab6" stroke-width="3.2"/>
 <path d="M-6 -36L6 -36L5 -22L-4 -21Z" fill="${c}" stroke="${c}" stroke-width="2"/>
 <g transform="translate(5 -34) rotate(${-80*reach})"><path d="M0 0L7 4L16 2" stroke="#ffdab6" stroke-width="3.4"/>
 <path d="M15 2L26 -2" stroke="#fff" stroke-width="1.4"/><ellipse cx="30" cy="-4" rx="6" ry="4.5" transform="rotate(-24 30 -4)" stroke="white" fill="#c0f8ed55"/></g></g>
 <circle cx="0" cy="-42" r="5.3" fill="#f7cbab"/><path d="M-5 -41C-11 -52 7 -52 6 -44L-2 -44L-3 -40Z" fill="#141b29"/></g>`
}
const trail=(s,t,proj)=>{
 if(!s)return ''
 let a=[],b=[]
 for(let i=0;i<=40;i++){
  const u=s.from+(s.to-s.from)*i/40,f=flight(s,u)
  a.push(proj([...f.p,f.h]))
  if(u<=t)b.push(a.at(-1))
 }
 let f=flight(s,t),p=proj([...f.p,f.h])
 return chain(a,'#f4eeb698',1.4,'4 4')+chain([...b,p],'#fff78b',2.5)+dot(proj(s.b),9,'#ff996650')+dot(proj(s.b),3,'#ffa56f')+dot(p,12,'#fff77825')+dot(p,7,'#fff77855')+dot(p,3.7,'#fffeca')
}
export function stage(people,s,t,id=0,hero=false){
 let g=seq(12,i=>line(iso([-2,i*1.8-3]),iso([9,i*1.8-3]),'#79dec21a',.65))+seq(9,i=>line(iso([i*1.5-2,-3]),iso([i*1.5-2,17]),'#79dec21a',.65))
 g+=polygon([[0,0],[W,0],[W,L],[0,L]].map(p=>{let [x,y]=iso(p);return [x,y+6]}),'#0b363c')+court(iso,'#146960')
 let net=(x,h)=>iso([x,6.7,h])
 g+=polygon([net(0,0),net(0,1.55),net(W,1.55),net(W,0)],'#09223390')+seq(15,i=>line(net(i*W/14,0),net(i*W/14,1.55),'#a0e7e244',.7))+seq(5,i=>line(net(0,i*.3),net(W,i*.3),'#a0e7e244',.7))
 for(let x of [0,W])g+=line(net(x,0),net(x,1.55),'#ebfdfa',2.6)
 g+=line(net(0,1.55),net(W,1.55),'#fff',2)
 for(let [i,b] of Object.entries(people||{})){
  if(!b.pos)continue
  const [x,y]=iso([clamp(b.pos[0],-.35,6.45),clamp(b.pos[1],-.35,13.75)])
  if(+i===id)g+=`<ellipse cx="${x}" cy="${y}" rx="20" ry="7" stroke="${colors[i]}" stroke-width="1.7" fill="${colors[i]}30"/>`
  g+=athlete(x,y,colors[i],b.pos[1]<6.7?1:-1,hero?1.15:.91,b.raised?.89:.26)
  if(!hero)g+=dot([x,y+10],8,colors[i])+text(x,y+13,'ABCD'[i],'#0a1722',9)
 }
 return svg('0 0 410 239',g+trail(s,t,iso),'stage')
}
export const hero=()=>stage({0:{pos:[3.8,1.45],raised:true},2:{pos:[2.3,11.7]}},{a:[3.8,1.45],b:[1.8,12.4],h:2.45,z:0,from:0,to:1.4},.57,0,true)
export function topView(s,t,a,b){
 const flat=([x,y])=>[8+y*14,8+x*14]
 return svg('0 0 203.6 101.4',court(flat)+(s?line(flat(s.a),flat(s.b),'#ffbb7e',2,'4 3')+dot(flat(s.a),3,'#dfff6a')+dot(flat(s.b),3,'#ff8b6d')+dot(flat(flight(s,t).p),4,'#fff'):'')+(a?dot(flat(a),4,colors[0]):'')+(b?dot(flat(b),4,colors[2]):''),'topview')
}
export function curve(s,t){
 const v=flight(s,s.from).v,p=u=>[7+183*u,79-flight(s,s.from+u*(s.to-s.from)).v/Math.max(1,v)*54]
 return svg('0 0 200 101',seq(4,i=>line([7,22+19*i],[190,22+19*i],'#344651',1,'3 4'))+chain(Array.from({length:40},(_,i)=>p(i/39)),'#c4fa52',2.6)+dot(p(flight(s,t).u),4,'#fff')+text(21,13,Math.round(v),colors[0])+text(175,96,(s.to-s.from).toFixed(2)+'s','#bac9d2',10))
}
export function diagram(swing,doubles){
 const map=([x,y])=>[87+y*13.5,27+x*13.5]
 let g=court(map)
 const near=map([3,3]),cam=swing?[82,145]:[35,68]
 g+=polygon([cam,...(swing?[[96,43],[174,47]]:[[273,9],[273,129]])],'#c4fa5225')
 for(let q of (swing?[[96,43],[174,47]]:[[273,9],[273,129]]))g+=line(cam,q,'#b6ef6477',1,'4 3')
 g+=line(cam,near,colors[0],1.5,'4 4')
 if(swing)g+=athlete(...near,colors[0],1,.85,.72)+text(137,139,'斜后方 45°',colors[0],12)
 else{
  for(let i=0;i<(doubles?4:2);i++){
   const p=map([doubles?(i%2?4.4:1.7):3,i<(doubles?2:1)?3:10.4])
   g+=dot(p,8,colors[doubles?i:i*2])+text(p[0],p[1]+3,'ABCD'[i],'#081920',9)
  }
  g+=text(46,99,'底线正后方',colors[0])+text(178,135,'球网居中 · 四角入镜','#abc6ca')
 }
 g+=`<g transform="translate(${cam})"><rect x="-12" y="-8" width="19" height="16" rx="3" fill="#c4fa52"/><path d="M7 -4L15 -8V8L7 4Z" fill="#c4fa52"/></g>`
 return svg('0 0 310 164',g)
}
export function skeleton(b,id,contain=true){
 if(!b?.points)return ''
 const ps=b.points,c=colors[id]
 let x=0,y=0,w=1,h=1
 if(contain){
  const good=ps.filter(p=>p[2]>.45),xs=good.map(p=>p[0]),ys=good.map(p=>p[1])
  x=Math.min(...xs);y=Math.min(...ys);w=Math.max(.02,Math.max(...xs)-x);h=Math.max(.02,Math.max(...ys)-y)
 }
 const scale=contain?Math.min(810/(w*(b.aspect||1)),455/h):1
 const pt=i=>contain?[500+(ps[i][0]-x-w/2)*scale*(b.aspect||1),280+(ps[i][1]-y-h/2)*scale]:[ps[i][0]*1000,ps[i][1]*560]
 let g=''
 for(let [a,d] of [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]])if(ps[a][2]>.4&&ps[d][2]>.4)g+=line(pt(a),pt(d),a%2?c:'#61e3ce',contain?13:4)
 for(let i of [11,12,13,14,15,16,23,24,25,26,27,28,31,32])if(ps[i][2]>.4)g+=dot(pt(i),contain?9:5,'#fff')
 if(ps[0][2]>.4)g+=dot(pt(0),contain?28:8,c)
 return `<svg class="bones" viewBox="0 0 1000 560" preserveAspectRatio="none">${g}</svg>`
}
