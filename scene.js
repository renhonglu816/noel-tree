import {Vector3,PerspectiveCamera,Matrix4,Euler,MathUtils} from 'three'
const {sin,cos,PI,sqrt,pow}=Math, tau=2*PI
let seed=12345
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
const vec=(...a)=>new Vector3(...a)
function stamp(type){
 const c=document.createElement('canvas'),s=c.width=c.height=128,g=c.getContext('2d')
 g.translate(64,64)
 function disk(x,y,r,colors){
  const grad=g.createRadialGradient(x,y,0,x,y,r)
  colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color))
  g.fillStyle=grad;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
 }
 if(type<3){
 const [light,mid,dark]=[['#ff2715','#ae0009','#260002'],['#11b561','#00512b','#001309'],['#ffd57b','#da8315','#461905']][type]
 g.beginPath();g.arc(0,0,63,0,tau);g.clip()
 disk(0,0,64,[mid,dark,dark,mid,light])
 disk(-18,-29,78,[light,mid,dark+'00'])
 disk(15,49,43,[light,mid+'00'])
 g.fillStyle='#21050070';g.beginPath();g.ellipse(0,9,63,16,0,0,PI);g.fill()
 for(const [x,y,r] of [[-24,-33,16],[38,-23,9],[18,44,7],[-47,18,6],[50,9,4],[-4,-41,5]])disk(x,y,r,['#ffffff','#fff5cf',light+'00'])
 }else if(type===3)disk(0,0,64,['#fff','#ffffed','#ffefac','#ffc344','#ff9a15b0','#ff91005a','#ff80002a','#ff70000e','#ff800000'])
 else if(type===4){
 disk(0,0,64,['#fff2c3','#ffae4799','#ff9c2000'])
 for(let i=0;i<4;i++){g.rotate(PI/2);g.fillStyle='#fffde3';g.beginPath();g.moveTo(-4,0);g.lineTo(0,64);g.lineTo(4,0);g.fill()}
 }else disk(0,0,64,['#ffbb57aa','#ffb22e61','#ff84002a','#ff970000'])
 return c
}
const stamps=Array.from({length:6},(_,i)=>stamp(i))
export function start(stage,photos){
 const mobile=matchMedia('(pointer: coarse), (max-width: 800px)').matches
 const baseCount=mobile?2800:4700,glitterCount=mobile?1300:2550,spiralCount=mobile?2300:4900
 const box=document.querySelector('#space'),gifts=document.querySelector('#gifts')
 const make=()=>{const c=document.createElement('canvas');box.append(c);return c.getContext('2d')}
 const bg=make(),ctx=make(),fx=make(),camera=new PerspectiveCamera(30,1,.1,50)
 let w,h,scale,cx,cy,ratio,spread=0,rx=0,ry=0,zoom=0,gpu
 const state={open:false,x:0,y:0,zoom:false}
 function size(){
 const rect=stage.getBoundingClientRect()
 w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio,mobile?1.5:2,Math.sqrt(3500000/w/h))
 scale=Math.min(rect.height/2.64,w/2.23);cx=w/2;cy=rect.top+rect.height*.5
 gifts.style.setProperty('--w',scale*1.95+'px')
 gifts.style.bottom=Math.max(30,rect.height/2-1.30*scale)+'px'
 for(const g of [bg,ctx,fx]){
 g.canvas.width=w*ratio;g.canvas.height=h*ratio;g.setTransform(ratio,0,0,ratio,cx*ratio,cy*ratio)}
 camera.position.z=6;camera.fov=2*Math.atan(h/(12*scale))*180/PI;camera.aspect=w/h
 camera.setViewOffset(w,h,0,h/2-cy,w,h);camera.updateProjectionMatrix()
 gpu?.resize()
 }
 new ResizeObserver(size).observe(stage);window.addEventListener('resize',size);size()
 const particles=[],batches=stamps.map(()=>[])
 function particle(pos,type,d){
 const a=rand()*tau,v=rand()*2-1,r=pow(rand(),.42)*(rand()<.06?1.50:1.04)
 const end=vec(r*sqrt(1-v*v)*cos(a),r*v+.05,r*sqrt(1-v*v)*sin(a))
 const p={pos,end,type,d,phase:rand()*tau,current:vec(),width:d}
 particles.push(p);batches[type].push(p)
 }
 const cone=(t,a,r)=>vec(sin(a)*r,.96-1.96*t,cos(a)*r)
 for(let i=0;i<baseCount;i++){
 const t=sqrt(rand()),a=rand()*tau,r=(.028+t*.848)*(.68+rand()*.32),k=rand()
 const type=k<.31?0:k<.60?1:k<.84?2:3
 const d=type===3?.012+pow(rand(),3)*.108:.019+pow(rand(),3)*.079
 particle(cone(t,a,r),type,d*(.65+.35*t))
 }
 for(let i=0;i<155;i++){
 const t=sqrt((i+.4)/155),a=i*2.4
 particle(cone(t,a,t*.85+.043),i%3,(.065+.075*rand())*(.55+.52*t))
 }
 for(let i=0;i<glitterCount;i++){
 const t=rand(),a=rand()*tau
 particle(cone(t,a,(.03+t*.87)*(.94+rand()*.25)),i%11?3:4,.006+rand()**4*.044)
 }
 // Helical double edge, filled in with glitter
 for(let i=0;i<spiralCount;i++){
 const t=.105+.86*i/spiralCount,a=-tau*4.48*t+1.6,v=i%3===0?1:i%3===1?-1:rand()*2-1
 const p=cone(t,a,.112+t*.90);p.y+=.022*v
 particle(p,3,i%3===2?.029:.019)
 }
 const dust=Array.from({length:mobile?220:460},(_,i)=>[rand(),rand(),rand(),i<32?5:i<48?4:3])
 const rot=new Matrix4(),euler=new Euler()
 function draw(g,type,x,y,d){g.drawImage(stamps[type],x-d/2,y-d/2,d,d)}
 function glow(g,x,y,r,c){
 const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,'#ff780000')
 g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
 }
 function star(t){
 fx.save();fx.translate(0,-1.075*scale);fx.scale(scale,scale)
 fx.globalAlpha=Math.max(0,1-spread*3)
 glow(fx,0,0,.38,'#ff8c00ad')
 fx.shadowColor='#ff9700';fx.shadowBlur=17*ratio;fx.fillStyle='#fffce4';fx.beginPath()
 for(let i=0;i<10;i++){let a=i*PI/5,r=i%2?.075:.167;fx.lineTo(r*sin(a),-r*cos(a))}
 fx.closePath();fx.fill();fx.fill();fx.shadowBlur=0;fx.fillStyle='white';fx.fill()
 fx.globalAlpha*=.22
 draw(fx,4,0,0,.39+.04*sin(t*2));fx.restore()
 }
 let last=0
 function frame(now){
 requestAnimationFrame(frame)
 if(document.body.classList.contains('loading-gesture')&&now-last<95)return
 if(mobile&&now-last<29)return
 const dt=Math.min(.07,(now-last)/1000);last=now
 const damp=(old,target,speed)=>MathUtils.damp(old,target,speed,dt)
 const t=now*.001
 spread=damp(spread,+state.open,4.6);zoom=damp(zoom,+state.zoom,5)
 rx=damp(rx,state.y*spread*.49,5);ry=damp(ry,state.x*.73,5)
 const gift=state.gift?.(dt,w,h,cx,cy,scale)
 const shape=gift?.shape||0,fade=gift?.fade||0
 rot.makeRotationFromEuler(euler.set(rx,ry+.135*sin(.42*t)+.32*spread*sin(.47*t)+sin(spread*PI)*.6+(gift?.spin||0),0))
 for(const g of [bg,ctx,fx])g.clearRect(-cx,-cy,w+1,h+1)
 bg.save()
 for(const [u,v,b,k] of dust){
 const x=(u-.5)*w+sin(v*45+t*.27)*10,y=(v*h+t*(4+8*b))%h-cy
 bg.globalAlpha=(k===5?.25:.61)*(.65+.35*sin(u*127+t))
 draw(bg,k,x,y,k===5?18+b*64:k===4?6+b*9:1+b*3.8)
 }
 bg.restore();bg.save();bg.scale(scale,scale)
 glow(bg,0,.3,1.34,'#95340065');bg.globalAlpha=1-fade;bg.translate(0,1.2);bg.scale(1,.093);glow(bg,0,0,1.62,'#ff8900ef');bg.restore()
 const mix=spread*spread*(3-2*spread)
 if(fade<1)for(const p of particles){
 const v=p.current.copy(p.pos).lerp(p.end,mix).applyMatrix4(rot)
 v.y+=mix*.033*sin(t+p.phase)
 v.multiplyScalar(1+zoom*.26)
 p.width=p.d*(p.type>=3?.88+.30*sin(2*t+p.phase):1)*(1+mix*.52)
 if(shape){
 if(!p.landing){
 let x,y
 do{x=rand();y=rand()*.94}while(gift.pixels[4*(Math.floor(y*192)*128+Math.floor(x*128))]<100)
 p.landing=vec(x-.5,.5-y,(rand()-.5)*.29)
 }
 const q=p.landing,f=shape+sin(shape*PI)*.19*sin(p.phase)
 const perspective=1-q.z/6
 v.x+=(q.x*gift.width*perspective-v.x)*f
 v.y+=((q.y*gift.height+gift.offset)*perspective-v.y)*f
 v.z+=(q.z-v.z)*f
 v.x+=sin(PI*f)*.32*sin(p.phase+gift.spin)
 p.width*=1-fade
 }
 }
 if(gpu&&fade<1)gpu.render()
 else if(fade<1){
 particles.sort((a,b)=>a.current.z-b.current.z)
 for(const p of particles){const {x,y,z}=p.current,s=scale*6/(6-z)
 draw(ctx,p.type,x*s,-y*s,p.width*s)}
 }
 if(gift||state.lastGift){
 for(const layer of box.children)if(layer!==bg.canvas&&layer!==fx.canvas)layer.style.opacity=1-fade
 state.lastGift=!!gift
 }
 fx.save()
 fx.globalCompositeOperation='lighter'
 for(let j=0;j<baseCount;j+=9){
 const p=particles[j],{x,y,z}=p.current
 if(z<0)continue
 const s=scale*6/(6-z),pulse=.5+.5*sin(t*2+p.phase)
 fx.globalAlpha=(.45+.45*pulse)*(1-fade)
 draw(fx,5,x*s,-y*s,s*(.12+pulse*.10))
 draw(fx,3,x*s,-y*s,s*(.034+pulse*.048))
 if(j%4===0)draw(fx,4,x*s,-y*s,s*.085)
 }
 fx.restore()
 if(shape){
 fx.save()
 fx.globalCompositeOperation='lighter'
 fx.globalAlpha=sin(shape*PI)*.8
 glow(fx,0,0,scale*1.6,'#ffad37dd')
 fx.restore()
 }
 fx.save();fx.translate(0,-1.075*scale);fx.rotate(gift?.spin||0)
 const starSize=(1-shape)*(1+.43*(gift?.reward||0))
 fx.scale(starSize,starSize);fx.translate(0,1.075*scale);star(t);fx.restore()
 if(gift?.reward)drawOrnaments(fx,scale,t,gift.reward,rot.elements[8])
 const n=photos.children.length
 const visible=gift?.photoVisibility??1
 photos.style.setProperty('--thread',1-mix)
 photos.inert=!!gift
 const cards=[]
 for(let i=0;i<n;i++){
 const item=photos.children[i],a=tau*i/n-2.08
 const [x,y]=hooks[n][i]
 const r=.09+(.96-y)*.45
 const v=vec(x,y,sqrt(Math.max(.01,r*r-x*x))+.06)
 v.lerp(vec(n===1?0:cos(a)*.69,n===1?0:-sin(a)*.66+.2,.58),mix).applyMatrix4(rot)
 const s=scale*6/(6-v.z)
 const width=s*((n>6?.213:n>4?.25:.29)*(1-mix)+.38*mix)
 const tilt=(i%2?9:-9)+2.6*sin(t*1.55+i*3)
 const card={x:v.x*s,y:-v.y*s,w:width,h:width*1.19,angle:tilt*(1-mix)+12*cos(i*5.4)*mix,mix:visible}
 cards.push(card)
 item.style.cssText='width:'+card.w+'px;height:'+card.h+'px;opacity:'+visible+';transform:translate('+card.x+'px,'+card.y+'px) rotate('+card.angle+'deg) scale('+visible+');visibility:'+(visible>.01?'visible':'hidden')
 }
 state.drawPhoto?.(dt,cx,cy,cards)
 }
 requestAnimationFrame(frame)
 if(!mobile&&navigator.gpu)import('./gpu.js').then(m=>m.build(camera,batches,stamps,ctx.canvas)).then(r=>{gpu=r;size()}).catch(console.warn)
 return state
}
import {drawOrnaments} from './ornaments.js'
// Front-facing ornament anchors, ordered around the cloud to avoid crossing.
const hooks=[
 [],
 [[0,.02]],
 [[-.14,.24],[.22,-.22]],
 [[0,.37],[.29,-.15],[-.31,-.22]],
 [[-.13,.39],[.24,.12],[.13,-.32],[-.32,-.16]],
 [[-.09,.47],[.235,.17],[.41,-.26],[-.04,-.36],[-.29,-.035]],
 [[-.09,.5],[.23,.23],[.43,-.23],[.06,-.38],[-.41,-.31],[-.18,.035]],
 [[-.06,.55],[.21,.29],[.37,-.035],[.4,-.38],[0,-.39],[-.41,-.29],[-.17,.13]],
 [[-.06,.55],[.2,.31],[.36,.01],[.45,-.35],[.07,-.39],[-.37,-.36],[-.32,.02],[.01,-.04]]
]
