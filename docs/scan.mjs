import {assignBodies,frameSignals,shuttleTracks,splitRallies,buildRally} from './engine.mjs'
export function seek(v,t){
 return new Promise((ok,fail)=>{
  let timer
  function end(){v.removeEventListener('seeked',done);v.removeEventListener('error',err);clearTimeout(timer)}
  function done(){end();ok()}
  function err(){end();fail(Error('无法读取视频帧，请尝试普通速度的 H.264 MP4 视频。'))}
  if(v.readyState>=2&&Math.abs(v.currentTime-t)<.002&&!v.seeking)return ok()
  timer=setTimeout(err,9000)
  v.addEventListener('seeked',done)
  v.addEventListener('error',err)
  v.currentTime=t
 })
}
async function detector(n){
 const {PoseLandmarker,FilesetResolver}=await import('./assets/vision.mjs')
 const runtime=await FilesetResolver.forVisionTasks(new URL('./assets/wasm',location.href).href)
 return PoseLandmarker.createFromOptions(runtime,{baseOptions:{modelAssetPath:new URL('./assets/pose.task',location.href).href,delegate:'CPU'},runningMode:'VIDEO',numPoses:n,minPoseDetectionConfidence:.4,minTrackingConfidence:.42,minPosePresenceConfidence:.43})
}
export async function scan(v,cfg,status,signal){
 const {start,end,swing,names}=cfg
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 const w=canvas.width=Math.round(480*Math.min(1,cfg.aspect)),h=canvas.height=Math.round(w/cfg.aspect)
 let model,warning=''
 try{model=await detector(names.length)}catch(e){console.warn(e);warning='姿态模型未能加载，已使用画面运动检测。请联网完整打开一次，或检查设备的 WebGL 支持。'}
 let prev,last={},rows=[],poses=[],step=1/(swing?16:15),lastPose=-100
 try{
  for(let i=0;start+i*step<end;i++){
   if(signal.aborted)throw Error('分析已取消')
   let t=start+i*step
   await seek(v,t)
   ctx.drawImage(v,0,0,w,h)
   let {motion,g,spots}=frameSignals(ctx.getImageData(0,0,w,h).data,prev,w,h)
   prev=g
   const row={t,motion,spots}
   if(model&&t-lastPose>(swing?.115:.245)){
    lastPose=t
    try{
     const bodies=model.detectForVideo(canvas,Math.round(t*1000)).landmarks.map(p=>p.map(q=>[+q.x.toFixed(4),+q.y.toFixed(4),+(q.visibility??1).toFixed(2)]))
     row.people=assignBodies(bodies,last,cfg)
     Object.assign(last,row.people)
     if(Object.keys(row.people).length)poses.push({t,people:row.people})
    }catch(e){console.warn(e);model.close();model=null;warning='设备中断了姿态推理，后续仅分析画面运动。'}
   }
   rows.push(row)
   if(i%4===0){status((t-start)/(end-start),poses.length,i+1);await new Promise(r=>setTimeout(r,0))}
  }
 }finally{model?.close()}
 const tracks=shuttleTracks(rows)
 let groups=splitRallies(rows,tracks,swing)
 if(!groups.length){
  warning=warning||'没有识别出连续运动，已保留所选片段，供手动标注。'
  groups=[{start,end}]
 }
 const rallies=groups.map(g=>buildRally(rows,tracks,g.start,g.end,cfg))
 const used=poses.map(p=>({t:p.t,people:p.people}))
 return {cfg,poses:used,rallies,warning,frames:rows.length,created:Date.now()}
}
