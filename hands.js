export function classify(p,aspect=1){
 const dist=(a,b)=>Math.hypot((p[a].x-p[b].x)*aspect,p[a].y-p[b].y)
 const palm=Math.max(dist(0,9),dist(5,17),.001)
 const extended=[8,12,16,20].map(i=>dist(0,i)>dist(0,i-2)+.15*palm && dist(i,i-3)>.5*palm)
 if(dist(4,8)<.32*palm && extended.slice(1).filter(Boolean).length>=2)return 'ok'
 const count=extended.filter(Boolean).length
 return count>=3?'open':count===0?'fist':'wait'
}
const assetBase=import.meta.env?.BASE_URL??'/'
const cacheName='noel-hand-assets-v1'
const warming=new Map()
let warmed=false,gestureRequested=false
const assetCache=()=>globalThis.caches?.open(cacheName).catch(()=>null)
async function compressedBytes(url){
 const cache=await assetCache()
 const stored=await cache?.match(url)
 if(stored){
  try{return await stored.arrayBuffer()}
  catch{await cache.delete(url)}
 }
 const response=await fetch(url)
 if(!response.ok)throw new Error('asset download failed: '+response.status)
 const bytes=await response.arrayBuffer()
 if(cache)await cache.put(url,new Response(bytes,{headers:{'Content-Type':'application/gzip'}})).catch(()=>{})
 return bytes
}
export function warmGestures(){
 if(warmed||gestureRequested||!globalThis.DecompressionStream||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType??''))return
 warmed=true
 const run=()=>{
  if(gestureRequested)return
  for(const url of [assetBase+'wasm/vision_wasm_internal.wasm.gz',assetBase+'hand.task.gz']){
   const task=compressedBytes(url).catch(()=>{}).finally(()=>warming.delete(url))
   warming.set(url,task)
  }
 }
 const schedule=()=>globalThis.requestIdleCallback?requestIdleCallback(run,{timeout:2000}):setTimeout(run,800)
 if(document.readyState==='complete')schedule()
 else window.addEventListener('load',schedule,{once:true})
}
export function tracker(video,status,gesture,notice){
 let active=false,model,modelPromise,stream,lastTime,token=0
 const base=assetBase
 const readCompressed=async path=>{
  if(!globalThis.DecompressionStream)throw new Error('gzip unsupported')
  const url=path+'.gz'
  await warming.get(url)
  const bytes=new Uint8Array(await compressedBytes(url))
  if(bytes[0]!==0x1f||bytes[1]!==0x8b)return bytes
  return new Uint8Array(await new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 }
 const loadModel=()=>{
  if(model)return Promise.resolve(model)
  gestureRequested=true
  if(!modelPromise)modelPromise=(async()=>{
   const {HandLandmarker,FilesetResolver}=await import('@mediapipe/tasks-vision')
   const wasm=await FilesetResolver.forVisionTasks(base+'wasm')
   const settings={runningMode:'VIDEO',numHands:1,minTrackingConfidence:.5,minHandDetectionConfidence:.55}
   let compressedStage='download'
   try{
    const [binary,modelBytes]=await Promise.all([
     readCompressed(wasm.wasmBinaryPath),readCompressed(base+'hand.task')])
    compressedStage='initialize'
    const wasmUrl=URL.createObjectURL(new Blob([binary],{type:'application/wasm'}))
    try{
     model=await HandLandmarker.createFromOptions({...wasm,wasmBinaryPath:wasmUrl},{
      ...settings,baseOptions:{modelAssetBuffer:modelBytes,delegate:'CPU'}})
    }finally{URL.revokeObjectURL(wasmUrl)}
   }catch(error){
    console.warn('Compressed hand model unavailable at '+compressedStage+'; trying original files',error)
    model=await HandLandmarker.createFromOptions(wasm,{
     ...settings,baseOptions:{modelAssetPath:base+'hand.task',delegate:'CPU'}})
   }
   return model
  })().catch(error=>{modelPromise=null;throw error})
  return modelPromise
 }
 const stop=()=>{
 active=false;token++;stream?.getTracks().forEach(t=>t.stop())
 video.srcObject=null;video.parentNode.hidden=true;document.body.classList.remove('loading-gesture');status(false)
 }
 return async function toggle(){
 if(active)return stop()
 if(!navigator.mediaDevices?.getUserMedia)return notice('请通过 HTTPS 或 localhost 开启摄像头')
 active=true;status(true);const id=++token
 document.body.classList.add('loading-gesture')
 const ready=loadModel().then(value=>({value}),error=>({error}))
 const label=video.nextElementSibling
 video.parentNode.hidden=false;label.textContent='正在打开摄像头…'
 let phase='camera'
 try{
 const incoming=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false})
 if(id!==token)return incoming.getTracks().forEach(t=>t.stop())
 stream=incoming;video.srcObject=stream;label.textContent='摄像头已开启 · 加载手势识别…'
 stream.getVideoTracks()[0].onended=()=>{if(id===token)stop()}
 video.play().catch(()=>{})
 const timeout=setTimeout(()=>{
 if(token===id&&video.readyState<2){stop();notice('未收到画面，请检查摄像头后重试')}
 },12000)
 phase='model'
 const result=await ready
 if(result.error)throw result.error
 if(id!==token)return
 if(video.readyState<2)await new Promise(resolve=>{
  const done=()=>{video.removeEventListener('loadeddata',done);resolve()}
  video.addEventListener('loadeddata',done,{once:true})
  if(video.readyState>=2)done()
  else setTimeout(done,12000)
 })
 if(id!==token)return
 document.body.classList.remove('loading-gesture')
 let prior='',stable='',count=0,at=0,absent=0,guideStep=0,palmOrigin=null
 const prompts=['第 1 步 · 请握拳','第 2 步 · 张开手掌','第 3 步 · 移动手掌','第 4 步 · 比出 OK','手势指引完成']
 const nextStep=()=>{guideStep++;palmOrigin=null;label.textContent=prompts[guideStep]}
 label.textContent=prompts[0]
 const detect=()=>{
 if(id!==token)return
 try{
 const now=performance.now()
 if(video.readyState<2&&now-at>15000&&at!==0){stop();notice('摄像头画面中断');return}
 if(video.readyState>=2&&now-at>48&&lastTime!==video.currentTime){
 if(!at)clearTimeout(timeout)
 lastTime=video.currentTime;at=now
 const hands=model.detectForVideo(video,now).landmarks
 const p=hands[0]
 let pose=p?classify(p,video.videoWidth/video.videoHeight):'wait'
 if(pose!==prior){prior=pose;count=0}
 count++
 if(pose==='wait'){
 if(++absent>7){stable='';palmOrigin=null}
 }else{
 absent=0
 if(count>=3){
 if(guideStep===0&&pose==='fist')nextStep()
 else if(guideStep===1&&pose==='open')nextStep()
 else if(guideStep===2){
 if(pose==='open'){
 if(!palmOrigin)palmOrigin={x:p[9].x,y:p[9].y}
 else if(Math.hypot(p[9].x-palmOrigin.x,p[9].y-palmOrigin.y)>.12)nextStep()
 }else palmOrigin=null
 }else if(guideStep===3&&pose==='ok')nextStep()
 if(stable!==pose||pose==='open')gesture(pose,p[9])
 stable=pose
 }
 }
 }
 requestAnimationFrame(detect)
 }catch(e){console.error(e);stop();notice('识别暂停，请重新开启手势')}
 }
 detect()
 }catch(e){if(id!==token)return
 console.warn(e);stop();notice(e.name==='NotAllowedError'?'未获摄像头权限，可点击树身体验':e.name==='NotFoundError'?'未找到摄像头，可点击树身体验':e.name==='NotReadableError'?'摄像头正被其他应用占用':phase==='model'?'手势模型加载失败，请检查网络后重试':'摄像头启动失败，请重试')}
 }
}
