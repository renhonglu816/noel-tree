import './gift.css'
const dollURL=import.meta.env.BASE_URL+'doll.webp'
const $=s=>document.querySelector(s)
const doll=$('#doll'),model=$('#doll>img'),actions=$('#actions'),panel=$('#surprise')
const preview=$('#preview'),slider=$('#faceScale'),file=$('#faceFile')
model.src=dollURL
const sparks=document.createElement('canvas')
sparks.id='sparks'
doll.after(sparks)
const light=sparks.getContext('2d')
function shimmer(w,h,height,alpha){
 sparks.style.opacity=alpha
 if(!alpha||document.body.classList.contains('praying'))return
 const dpr=Math.min(2,devicePixelRatio)
 if(sparks.width!==Math.round(w*dpr)||sparks.height!==Math.round(h*dpr)){
 sparks.width=Math.round(w*dpr);sparks.height=Math.round(h*dpr)
 }
 light.setTransform(dpr,0,0,dpr,0,0)
 light.clearRect(0,0,w,h)
 const t=performance.now()/1000
 for(let i=0;i<110;i++){
 const u=(i*.618+t*.072)%1,a=i*2.4+t*.64
 const z=Math.sin(a),x=Math.cos(a)*(.28+.125*u)
 if(z<0&&Math.abs(x)<.29)continue
 const px=w*.5+x*height,py=h*.5+(.43-u*.85+z*.042)*height
 if(u>.58&&Math.abs(x)<.18)continue
 light.globalAlpha=Math.sin(Math.PI*u)*(.55+.35*Math.sin(i+3*t))
 light.fillStyle='#fff1b3';light.shadowColor='#ff9500';light.shadowBlur=7
 light.beginPath();light.arc(px,py,i%8===0?2.1:1,0,Math.PI*2);light.fill()
 }
}
let draft,drag
function layout(){
 if(!draft)return
 const {img}=draft
 const ratio=img.naturalWidth/img.naturalHeight*336/268
 const w=Math.max(1,ratio)*slider.value,h=Math.max(1,1/ratio)*slider.value
 const bound=(x,d)=>Math.min((d-1)/2,Math.max((1-d)/2,x))
 draft.x=bound(draft.x,w);draft.y=bound(draft.y,h)
 img.style.cssText='width:'+100*w+'%;height:'+100*h+'%;left:'+100*(.5+draft.x-w/2)+'%;top:'+100*(.5+draft.y-h/2)+'%'
}
preview.onpointerdown=e=>{
 if(!draft)return
 preview.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,dx:draft.x,dy:draft.y}
}
preview.onpointermove=e=>{
 if(!drag)return
 draft.x=drag.dx+(e.clientX-drag.x)/preview.clientWidth
 draft.y=drag.dy+(e.clientY-drag.y)/preview.clientHeight
 layout()
}
preview.onlostpointercapture=()=>drag=null
slider.oninput=layout
$('#choose').onclick=()=>file.click()
file.onchange=async()=>{
 const f=file.files[0];if(!f)return
 file.value=''
 const img=new Image();img.src=URL.createObjectURL(f)
 try{await img.decode()}catch{URL.revokeObjectURL(img.src);$('#faceHint').textContent='无法读取，请选择其他照片';return}
 if(draft&&draft.img.src!==$('#doll .portrait img')?.src)URL.revokeObjectURL(draft.img.src)
 draft={img,x:0,y:0};slider.value=1;layout()
 preview.replaceChildren(img)
 $('#faceHint').textContent='拖动照片对齐脸部，滑动调整大小'
}
export const hasFaceDraft=()=>!!draft
export function commitFace(){
 if(!draft)return false
 const old=$('#doll .portrait img')
 if(old&&old.src!==draft.img.src)URL.revokeObjectURL(old.src)
 $('#doll .portrait').replaceChildren(draft.img.cloneNode())
 return true
}
export function gift(scene,reset,notice){
 // Sample the illuminated part of the portrait for the particle landing positions.
 let pixels
 const ready=model.decode().then(()=>{
 const c=document.createElement('canvas');c.width=128;c.height=192
 const g=c.getContext('2d');g.drawImage(model,0,0,128,192)
 pixels=g.getImageData(0,0,128,192).data
 }).catch(()=>{})
 let time=0,direction=0,rewarding=false
 const reward=$('#reward')
 $('#study').onclick=()=>{
 rewarding=true;reward.hidden=false;reward.inert=true
 document.body.classList.add('rewarding')
 $('#again').click()
 }
 $('#backToDoll').onclick=()=>{
 reward.classList.remove('ready');reward.inert=true;direction=1
 }
 $('#gifts').onclick=async()=>{
 if(scene.busy)return
 scene.busy=true
 await ready
 if(!pixels){scene.busy=false;notice('礼物图片未加载，请刷新重试');return}
 reset()
 document.body.classList.add('revealing')
 panel.hidden=false;direction=1
 }
 $('#again').onclick=()=>{
 actions.classList.remove('ready');actions.inert=true;direction=-1
 }
 const smooth=(a,b)=>{const f=Math.max(0,Math.min(1,(time-a)/(b-a)));return f*f*(3-2*f)}
 const fx={spin:0,shape:0,fade:0}
 scene.gift=(dt,w,h,cx,cy,scale)=>{
 if(!scene.busy)return null
 time=Math.min(5.66,Math.max(0,time+dt*direction*(direction<0?2.5:1)))
 const alpha=smooth(2.85,3.96)
 const title=smooth(3.97,4.65)
 const height=Math.min(h*.72,w*1.49)
 fx.spin=Math.min(time,3.6)**3*.99
 fx.shape=smooth(2.22,3.47);fx.fade=smooth(3.05,3.97)
 fx.width=height/scale/1.5;fx.height=height/scale;fx.offset=(cy-h/2)/scale
 fx.pixels=pixels
 fx.photoVisibility=rewarding?0:1-smooth(0,.72)
 fx.reward=rewarding?1-smooth(.05,2.04):0
 if(rewarding){
 reward.style.opacity=1-smooth(.2,1.6)
 if(time===0){
 direction=0;reward.inert=false;reward.classList.add('ready')
 }else if(direction>0&&time>=2.1){
 rewarding=false;reward.hidden=true;document.body.classList.remove('rewarding')
 }
 }
 $('#gifts').style.opacity=1-smooth(.16,1.35)
 doll.style.opacity=alpha
 shimmer(w,h,height,alpha)
 if(direction){
 const caption=$('#caption')
 caption.style.opacity=title
 caption.style.transform='translateY('+((1-title)*14)+'px)'
 actions.style.opacity=smooth(4.65,5.12)
 Array.from($('#choices').children).forEach((button,i)=>{
 const p=smooth(4.65+i*.17,5.25+i*.17)
 button.style.opacity=p;button.style.translate='0 '+((1-p)*16)+'px'
 })
 }
 if(time===5.66&&direction){actions.classList.add('ready');actions.inert=false;direction=0}
 if(time===0&&direction<0){
 direction=0;scene.busy=false;panel.hidden=true
 document.body.classList.remove('revealing')
 }
 return fx
 }
}
