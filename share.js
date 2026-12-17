import QRCode from 'qrcode'
import {cloud,upload,download,remove} from './cloud.js'
import './share.css'
const $=s=>document.querySelector(s)
const modal=$('#share'),feedback=$('#feedback'),publish=$('#publish')
const api='/api/gifts',store='noel.gifts.v1'
let current,busy=false
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
export const staticSite=import.meta.env.MODE==='pages'&&!cloud
const link=item=>location.origin+import.meta.env.BASE_URL+(item.wish?'#wish='+item.wish:'#gift='+item.id+'.'+item.key)
if(staticSite){
 $('#mine').hidden=true
 $('#removeGift').hidden=true
 $('#prepare label').hidden=true
 $('#prepare p').textContent='链接和海报仅包含姓名、祝福与整蛊文字，使用默认图片。文字可从链接读取，发送后无法撤回，请勿填写隐私信息。'
 publish.textContent='生成文字礼物链接'
 $('[data-step="1"] p').textContent='可选照片，仅在本机预览。朋友打开链接时会看到示例照片。'
 $('[data-step="2"] p').textContent='可选人脸照片，仅在本机预览。也可以直接下一步。'
}
const date=item=>new Date(item.expires).toLocaleDateString('zh-CN')
const local=['127.0.0.1','localhost','[::1]'].includes(location.hostname)
function list(){
 try{return JSON.parse(localStorage.getItem(store)||'[]').filter(i=>i.expires>Date.now())}catch{return []}
}
function save(items){localStorage.setItem(store,JSON.stringify(items))}
function screen(id,title){
 for(const s of ['prepare','sent','collection'])$('#'+s).hidden=s!==id
 $('#shareTitle').textContent=title
 feedback.textContent=''
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function library(){
 screen('collection','我制作的礼物')
 const wrap=$('#collection')
 wrap.replaceChildren()
 const items=list()
 wrap.append(items.length?'仅显示此浏览器制作的有效礼物。清除浏览器数据后将失去管理权限。':'这个浏览器还没有有效的礼物。')
 for(const item of items){
  const btn=document.createElement('button')
  btn.textContent='致 '+item.name+'　·　'+date(item)+' 到期  ›'
  btn.onclick=()=>sent(item)
  wrap.append(btn)
 }
}
$('#mine').onclick=library
$('#localPreview').onclick=()=>modal.close()
$('#native').hidden=!navigator.share||local
$('#native').onclick=async()=>{
 try{await navigator.share({title:document.title,text:'戴上耳机，拆开你的圣诞礼物。',url:link(current)})}
 catch(e){if(e.name!=='AbortError')feedback.textContent='请复制链接后发给朋友。'}
}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(link(current));feedback.textContent=local?'已复制本机测试链接，外部设备无法打开。':'链接已复制，去微信粘贴给朋友吧。'}
 catch{$('#url').select();feedback.textContent='请长按上方链接复制。'}
}
$('#removeGift').onclick=async()=>{
 if(!confirm('删除后，链接和二维码将立即失效。已保存的副本无法撤回。确定删除？'))return
 const item=current
 try{
  if(cloud)await remove(item)
  else{
   const response=await fetch(api+'/'+item.id,{method:'DELETE',headers:{Authorization:'Bearer '+item.token}})
   if(![204,404].includes(response.status))throw Error()
  }
  save(list().filter(i=>i.id!==item.id))
  library();feedback.textContent='礼物已移除'
 }catch{feedback.textContent='删除未确认，请检查网络后重试。'}
}
async function poster(url){
 const c=document.createElement('canvas'),g=c.getContext('2d')
 c.width=720;c.height=1000
 const bg=g.createRadialGradient(360,340,0,360,350,550)
 bg.addColorStop(0,'#4b2912');bg.addColorStop(1,'#090504')
 g.fillStyle=bg;g.fillRect(0,0,720,1000)
 g.strokeStyle='#b88748';g.strokeRect(22,22,676,956)
 g.textAlign='center';g.fillStyle='#ffe6af'
 g.font='italic 44px Georgia';g.fillText('Merry Christmas',360,102)
 g.font='34px serif';g.fillText('有人为你点亮了一棵圣诞树',360,164)
 for(let i=0;i<1300;i++){
  const y=Math.sqrt(Math.random()),x=(Math.random()-.5)*y
  g.fillStyle=['#d6ac58','#ffeab2','#116445','#d43322','#ffae31'][i%5]
  g.shadowBlur=i%3?4:14;g.shadowColor='#ffad41'
  g.beginPath();g.arc(360+x*350,248+y*303,1+Math.random()*5,0,7);g.fill()
 }
 g.font='62px serif';g.fillStyle='#ffe6af';g.fillText('★',360,263)
 g.shadowBlur=0
 const qr=await QRCode.toCanvas(url,{width:300,margin:4,errorCorrectionLevel:'M'})
 g.drawImage(qr,210,592)
 g.font='26px sans-serif';g.fillText(local?'本机测试 · 未公开发布':'长按识别二维码，拆开礼物',360,947)
 return c.toDataURL()
}
async function sent(item){
 current=item
 screen('sent','圣诞树已点亮')
 $('#url').value=link(item)
 $('#expiry').textContent=item.wish?'文字礼物 · 使用默认图片，长按海报可保存。':(local?'仅本机可打开，尚未部署到公网。':'微信内可长按海报保存。')+date(item)+' 到期'
 $('#poster').hidden=$('#download').hidden=true
 try{
  const src=await poster(link(item))
  if(current!==item)return
  $('#poster').src=$('#download').href=src
  $('#poster').hidden=$('#download').hidden=false
 }catch{feedback.textContent='海报生成失败，仍可复制链接。'}
}
function readPhoto(url){
 return fetch(url).then(r=>r.blob()).then(blob=>new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=reject
  reader.readAsDataURL(blob)
 }))
}
function crop(){
 const img=$('#doll .portrait img'),c=document.createElement('canvas')
 c.width=536;c.height=672
 const px=(prop,extent)=>parseFloat(img.style[prop])*extent/100
 c.getContext('2d').drawImage(img,px('left',536),px('top',672),px('width',536),px('height',672))
 return c.toDataURL('image/jpeg',.9)
}
export function prepare(data){
 if(busy)return
 screen('prepare','送给'+data.name+'的圣诞树')
 $('#permission').checked=false
 if(local)feedback.textContent='当前为本机测试，生成的链接只能在这台电脑打开。'
 publish.onclick=async()=>{
  if(staticSite){
   const {name,message,joke}=data
   return sent({wish:encode(new TextEncoder().encode(JSON.stringify({name,message,joke})))})
  }
  if(!$('#permission').checked){feedback.textContent='请先确认照片使用授权。';return}
  if(!crypto.subtle){feedback.textContent='请通过 HTTPS 或本机地址打开。';return}
  busy=true;publish.disabled=true;$('#localPreview').disabled=true
  feedback.textContent='正在加密并保存礼物…'
  try{
   save(list())
   const photos=await Promise.all(data.photos.map(readPhoto))
   const plain=new TextEncoder().encode(JSON.stringify({...data,photos,face:crop()}))
   if(plain.length+28>16*1024*1024){feedback.textContent='照片总大小超限，请减少照片后再试。';return}
   const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12))
   const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt'])
   const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,plain)
   const body=new Blob([iv,cipher],{type:'application/octet-stream'})
   let record
   if(cloud)record=await upload(body)
   else{
    const res=await fetch(api,{method:'POST',body,signal:AbortSignal.timeout(60000)})
    if(!res.ok){feedback.textContent=({429:'制作太快，请一分钟后再试。',507:'空间已满，请稍后再试。',413:'照片太大，请减少照片。'})[res.status]||'暂时无法保存，请稍后再试。';return}
    record=await res.json()
   }
   const item={...record,key:encode(raw),name:data.name}
   try{save([item,...list()])}catch{await sent(item);feedback.textContent='浏览器无法保存管理记录，请勿关闭此页面。';return}
   await sent(item)
  }catch(e){feedback.textContent=({too_large:'礼物超过 8 MB，请减少照片。',slow_down:'制作人数较多，请稍后重试。',quota_full:'空间已满，请稍后再试。'})[e.message]||'保存失败，请检查网络和浏览器存储权限后重试。'}
  finally{busy=false;publish.disabled=false;$('#localPreview').disabled=false}
 }
}
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
modal.addEventListener('click',e=>{if(busy)e.stopImmediatePropagation()},true)
export async function receive(){
 if(location.hash.startsWith('#wish=')){
  const value=location.hash.slice(6)
  if(!/^[\w-]{1,1200}$/.test(value))throw Error()
  const bytes=Uint8Array.from(atob(value.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  const {name,message,joke}=JSON.parse(new TextDecoder().decode(bytes))
  if(typeof name!=='string'||!name.trim()||name.length>10||typeof message!=='string'||message.length>80||typeof joke!=='string'||joke.length>36)throw Error()
  return {name,message,joke,photos:[]}
 }
 const m=/^#gift=([a-f0-9]{32})\.([\w-]{43})$/.exec(location.hash)
 if(!m)throw Error()
 let bytes
 if(cloud)bytes=await download(m[1])
 else{
  const res=await fetch(api+'/'+m[1],{cache:'no-store'})
  if(res.status===404)throw Error('gone')
  if(!res.ok)throw Error()
  bytes=new Uint8Array(await res.arrayBuffer())
 }
 const raw=Uint8Array.from(atob(m[2].replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
 const data=JSON.parse(new TextDecoder().decode(plain))
 for(const [k,n] of Object.entries({name:10,message:80,joke:36})){
  if(typeof data[k]!=='string'||data[k].length>n)throw Error()
 }
 if(!Array.isArray(data.photos)||data.photos.length>24)throw Error()
 for(const src of [data.face,...data.photos])if(typeof src!=='string'||!src.startsWith('data:image/jpeg;base64,'))throw Error()
 return data
}
