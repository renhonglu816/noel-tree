import {start} from './scene.js'
import {prepare,receive,staticSite} from './share.js'
import {gift,hasFaceDraft,commitFace} from './gift.js'
import {ritual} from './ritual.js'
import {tracker,warmGestures} from './hands.js'
import {createIcons,TreePine,Music2,CircleHelp,Maximize,Minimize,Pencil,ImagePlus,Video,VideoOff,Sparkles,Play,Pause} from 'lucide'
const $=q=>document.querySelector(q), icons={TreePine,Music2,CircleHelp,Maximize,Minimize,Pencil,ImagePlus,Video,VideoOff,Sparkles,Play,Pause}
const refresh=()=>createIcons({icons})
refresh()
const stage=$('#stage'),photos=$('#photos'),zoom=$('#zoom')
function setButton(id,icon,title,text=''){
 const btn=$(id);btn.title=title;btn.ariaLabel=title
 btn.innerHTML='<i data-lucide="'+icon+'"></i>'+text;refresh()
}
let timer
function notice(message){
 $('output').textContent=message;clearTimeout(timer);timer=setTimeout(()=>$('output').textContent='',3200)
}
const defaults=Array.from({length:5},(_,i)=>import.meta.env.BASE_URL+'naiwa-'+(i+1)+'.webp')
let images=[],index=-1
function photo(i){
 const img=new Image();img.src=images[i]??defaults[i];img.className='pic';img.alt='回忆照片 '+(i+1);img.draggable=false;return img
}
function populate(){
 photos.replaceChildren()
 const ready=[]
 for(let i=0;i<Math.min(8,images.length||defaults.length);i++){
 const btn=document.createElement('button');btn.ariaLabel='查看照片 '+(i+1)
 const img=photo(i)
 btn.dataset.index=i;btn.append(img);btn.onclick=()=>show(+btn.dataset.index);photos.append(btn)
 ready.push(img.decode().then(()=>{if(btn.isConnected)btn.dataset.ready='true'}).catch(()=>{}))
 }
 if(!images.length)Promise.all(ready).then(warmGestures)
}
populate()
const scene=start(stage,photos)
const frame=$('#zoom div')
let progress=0,slot=-1,requested=-1,revision=0
async function show(i){
 const n=images.length||defaults.length,id=++revision
 requested=(i+n)%n
 if(requested===index&&slot>=0){scene.zoom=true;return}
 if(slot>=0){scene.zoom=false;return}
 const pic=photo(requested)
 await pic.decode().catch(()=>{})
 if(id!==revision)return
 index=requested;slot=index%photos.children.length
 const source=photos.children[slot]
 if(+source.dataset.index!==index){
 source.dataset.index=index;source.replaceChildren(pic.cloneNode(true))
 source.ariaLabel='查看照片 '+(index+1)
 }
 frame.replaceChildren(pic)
 $('#prev').hidden=$('#next').hidden=n===1
 scene.zoom=true
}
function close(){revision++;requested=-1;scene.zoom=false}
// Follow the live 3D projection even while turning or gathering the cloud.
scene.drawPhoto=(dt,cx,cy,cards)=>{
 if(slot<0)return
 const card=cards[slot],pic=frame.firstChild
 progress=Math.max(0,Math.min(1,progress+dt*(scene.zoom?1/.72:-1/.62)))
 if(!progress){
 photos.children[slot].classList.remove('flying')
 slot=-1;zoom.hidden=true
 if(requested>=0)show(requested)
 return
 }
 photos.children[slot].classList.add('flying')
 zoom.hidden=false
 const t=progress**3*(10-15*progress+6*progress**2)
 const blend=(a,b)=>a+(b-a)*t
 const aspect=pic.naturalWidth/pic.naturalHeight||1
 const width=Math.min(innerWidth*.74-16,innerHeight*.72*aspect)
 const x=blend(cx+card.x,innerWidth/2),y=blend(cy+card.y,innerHeight/2)
 const k=blend(card.mix,1)
 zoom.style.setProperty('--fade',t)
 frame.style.cssText='transform:translate('+x+'px,'+y+'px) rotate('+blend(card.angle,0)+'deg) scale('+k+');opacity:'+k+';padding:'+blend(3,8)+'px;width:'+blend(card.w,width+16)+'px;height:'+blend(card.h,width/aspect+16)+'px'
}
zoom.onclick=e=>{if(e.target===zoom||e.target.closest('.close'))close()}
$('#next').onclick=()=>show(index+1);$('#prev').onclick=()=>show(index-1)
function spread(on){
 close()
 if(scene.open===on)return
 scene.open=on;scene.x=scene.y=0
 const text=on?'凝聚成树':'散开粒子'
 setButton('#toggle',on?'tree-pine':'sparkles',text,text)
}
$('#toggle').onclick=()=>spread(!scene.open)
let drag
stage.onpointerdown=e=>{
 if(e.target.closest('button'))return
 drag=[e.clientX,e.clientY,scene.x,scene.y];stage.setPointerCapture(e.pointerId)
}
const clamp=x=>Math.max(-1,Math.min(x,1))
stage.onpointermove=e=>{
 if(!drag)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 if(Math.hypot(dx,dy)>6)drag[4]=true
 if(drag[4]){scene.x=clamp(drag[2]+dx/180);scene.y=clamp(drag[3]+dy/180)}
}
stage.onpointerup=()=>{if(drag&&!drag[4])spread(!scene.open);drag=null}
stage.onpointercancel=()=>drag=null
$('#camera').onclick=tracker($('video'),on=>{
 const title=on?'关闭手势':'开启手势'
 setButton('#camera',on?'video-off':'video',title,title)
 if(on)notice('请跟随摄像小框里的手势指引')
},(pose,p)=>{
 if(scene.busy||$('dialog[open]'))return
 if(pose==='ok'){if(!scene.open)spread(true);show(index+1)}
 else if(pose==='open'){
 spread(true);scene.x=clamp((.5-p.x)*3);scene.y=clamp((p.y-.5)*3)
 }else spread(false)
},notice)
ritual(scene)
const editor=$('#editor'),steps=[...document.querySelectorAll('.custom-step')]
const who=$('#who'),message=$('#blessing'),joke=$('#joke'),caption=$('#caption')
const defaultJoke=name=>name+'期末复习完了吗，还想过圣诞。'
let savedJoke='',customStep=0,draftImages=null,customized=false,received=false
function shareCurrent(){
 prepare({name:$('#name span').textContent.slice(2),message:$('#letter').textContent,joke:savedJoke,photos:images})
}
$('#resumeShare').onclick=()=>{editor.close();shareCurrent()}
function updateCaption(name){
 if(savedJoke){caption.textContent=savedJoke;return}
 const tail=document.createElement('span')
 tail.textContent='还想过圣诞。'
 caption.replaceChildren(name+'期末复习完了吗，',tail)
}
updateCaption($('#name span').textContent.slice(2))
function showCustomStep(n){
 customStep=n
 steps.forEach((section,i)=>section.hidden=i!==n)
 $('#customProgress').textContent='第 '+(n+1)+' 步 / 共 4 步'
 $('#customTitle').textContent=['填写对方姓名','选择圣诞树照片','定制奶娃人脸','写下祝福语'][n]
 $('#customBack').hidden=n===0
 $('#customNext').hidden=n===3
 $('#customFinish').hidden=n!==3
}
function photoCount(){
 const count=draftImages?.length??(received?0:images.length)
 $('#photoCount').textContent=count?'已选择 '+count+' 张照片':'当前使用示例照片'
}
for(const entry of document.querySelectorAll('#customize,.custom-link'))entry.onclick=()=>{
 who.value=received?'':$('#name span').textContent.slice(2)
 $('#resumeShare').hidden=!customized
 message.value=customized?$('#letter').textContent.trim():''
 joke.value=received?'':savedJoke;joke.placeholder=defaultJoke(who.value.trim())
 photoCount();showCustomStep(0);editor.showModal()
 if(scene.praying)scene.pauseRitual()
}
who.oninput=()=>joke.placeholder=defaultJoke(who.value.trim())
$('#customBack').onclick=()=>showCustomStep(customStep-1)
$('#customNext').onclick=()=>{
 if(customStep===0&&!who.value.trim()){who.reportValidity();return}
 if(customStep===2&&!staticSite&&!hasFaceDraft()){$('#faceHint').textContent='请先选择一张人脸照片';return}
 showCustomStep(customStep+1)
}
$('#customForm').onkeydown=e=>{
 if(e.key==='Enter'&&customStep<3&&e.target.tagName==='INPUT'){
 e.preventDefault();$('#customNext').click()
 }
}
$('#pickPhotos').onclick=()=>$('#files').click()
$('#files').onchange=async e=>{
 const files=[...e.target.files];e.target.value=''
 if(!files.length)return
 const loaded=[]
 for(const file of files.slice(0,24)){
 const url=URL.createObjectURL(file),img=new Image()
 try{
 img.src=url;await img.decode()
 const c=document.createElement('canvas'),s=Math.min(1,1600/Math.max(img.width,img.height))
 c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 loaded.push(URL.createObjectURL(await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.9))))
 }catch{}finally{URL.revokeObjectURL(url)}
 }
 if(!loaded.length)return notice('图片无法读取，请换一张照片')
 draftImages?.forEach(url=>URL.revokeObjectURL(url));draftImages=loaded
 photoCount();notice('已选择 '+loaded.length+' 张圣诞树照片')
}
document.querySelectorAll('dialog').forEach(d=>{d.querySelector('button').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}})
editor.addEventListener('close',()=>{
 if(scene.praying)scene.resumeRitual()
 draftImages?.forEach(url=>URL.revokeObjectURL(url));draftImages=null
})
$('#customForm').onsubmit=e=>{
 e.preventDefault();if(customStep!==3||!who.value.trim()||!message.value.trim())return
 if(!staticSite&&!hasFaceDraft()){showCustomStep(2);$('#faceHint').textContent='请先选择一张人脸照片';return}
 commitFace()
 if(received){history.replaceState(null,'',location.pathname);received=false;draftImages??=[]}
 if(draftImages){images.forEach(url=>URL.revokeObjectURL(url));images=draftImages;draftImages=null;index=-1;slot=-1;progress=0;zoom.hidden=true;populate();spread(false)}
 savedJoke=joke.value.trim()
 updateCaption(who.value.trim())
 $('#name span').textContent='致 '+who.value.trim();$('#gifts b').textContent=who.value.trim()+'亲启'
 $('#letter').textContent=message.value.trim();customized=true;editor.close();shareCurrent()
}
window.addEventListener('hashchange',()=>location.reload())
if(/^#(gift|wish)=/.test(location.hash)){
 const loading=document.createElement('dialog')
 loading.textContent='正在点亮你的圣诞树…'
 loading.oncancel=e=>e.preventDefault()
 document.body.append(loading);loading.showModal()
 receive().then(async data=>{
  if(data.face){
  const face=new Image()
  face.src=data.face
  await face.decode()
  face.style.cssText='left:0%;top:0%;width:100%;height:100%'
  $('#doll .portrait').replaceChildren(face)
  }
  received=true;images=data.photos;populate()
  savedJoke=data.joke;updateCaption(data.name)
  $('#name span').textContent='致 '+data.name
  $('#gifts b').textContent=data.name+'亲启'
  $('#letter').textContent=data.message
  loading.close();loading.remove()
 }).catch(err=>{
  loading.textContent=err.message==='gone'?'这份礼物已过期或被删除。':'无法打开礼物，请检查网络和链接是否完整。'
  const home=document.createElement('button')
  home.textContent='去制作自己的圣诞树 →'
  home.onclick=()=>location.replace(import.meta.env.BASE_URL)
  loading.append(home)
 })
}
$('#full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{document.body.classList.toggle('immersive');notice('此浏览器使用沉浸模式，再次点击可退出')}
}
document.onfullscreenchange=()=>setButton('#full',document.fullscreenElement?'minimize':'maximize',document.fullscreenElement?'退出全屏':'全屏')
document.onkeydown=e=>{
 if($('dialog[open]'))return
 if(e.key==='Escape')close()
 if(!zoom.hidden&&e.key.startsWith('Arrow'))show(index+(e.key==='ArrowLeft'?-1:1))
}
let audio,playing=false
gift(scene,()=>{
 drag=null;spread(false);scene.x=scene.y=0
 if(playing)$('#sound').click()
 if($('#camera').title==='关闭手势')$('#camera').click()
},notice)
$('#sound').onclick=async()=>{
 if(!audio){
 audio=new AudioContext()
 let beat=0,time=audio.currentTime
 const melody=[4,4,4,null,4,4,4,null,4,7,0,2,4,null,null,null,5,5,5,5,5,4,4,4,4,2,2,4,2,null,7,null,4,4,4,null,4,4,4,null,4,7,0,2,4,null,null,null,5,5,5,5,5,4,4,4,7,7,5,2,0,null,null,null]
 function bell(note,t,vol){
 const o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=523.25*2**(note/12);o.connect(g).connect(audio.destination)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+1.65)
 o.start(t);o.stop(t+1.7)
 }
 setInterval(()=>{
 if(!playing)return
 time=Math.max(time,audio.currentTime)
 while(time<audio.currentTime+.24){
 const n=melody[beat]
 if(n!==null){bell(n,time,.065);bell(n+12,time,.012)}
 if(beat%2===0)bell([0,0,5,7,0,0,5,0][beat>>3]-24+(beat%4?7:0),time,.045)
 beat=(beat+1)%64;time+=.335
 }
 },80)
 }
 playing=!playing
 if(playing)await audio.resume();else await audio.suspend()
 $('#sound').classList.toggle('on',playing)
 setButton('#sound',playing?'pause':'music-2',playing?'暂停音乐':'播放音乐')
}
