import './ritual.css'
import {mascot} from './ornaments.js'
import {burst,chime,deity,smooth} from './ascension.js'

const $=s=>document.querySelector(s)
const {sin,cos,PI}=Math,tau=2*PI
function ease(x){
 x=Math.max(0,Math.min(1,x))
 return x*x*(3-2*x)
}
import {books,book} from './books.js'
export function ritual(scene){
 const panel=$('#ritual'),holder=$('#mandala'),button=$('#bow'),controls=$('#devotion')
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 const front=document.createElement('canvas'),fg=front.getContext('2d')
 const doll=$('#doll')
 const verdict=$('#verdict'),repeat=$('#repeat'),study=$('#studyNow'),punch=$('#punchline')
 const oracle=$('#oracle')
 let phase='',finish=0,freeze=0
 holder.append(canvas,front)
 let count,last,start,step,animation,img,ready=false,replay=false
 const limit=5
 function say(title,sub){
 const h=document.createElement('h2'),p=document.createElement('p')
 h.textContent=title;p.textContent=sub
 $('#oracle').replaceChildren(h,p)
 }
 function tally(){$('#count').textContent='功德  '+count+' / '+limit}
 let pausedAt
 scene.pauseRitual=()=>{
 pausedAt=performance.now()
 cancelAnimationFrame(animation)
 }
 scene.resumeRitual=()=>{
 const delay=performance.now()-pausedAt
 start+=delay;last+=delay
 if(finish)finish+=delay
 img=$('#doll .portrait img')
 if(phase==='wish'){
 showWish()
 punch.textContent=$('#letter').textContent
 }else if(step&&!phase)showPrayer()
 animation=requestAnimationFrame(render)
 }
 function showPrayer(){
 say('正在为'+$('#name span').textContent.slice(2)+'进行期末祈福','知识储备 0%　·　玄学造诣 100%')
 }
 function showWish(){
 say('逗你的，圣诞快乐。',$('#name span').textContent.slice(2)+'，书可以慢慢背，你可别真碎了。')
 }
 function begin(){
 phase='';finish=0;verdict.hidden=true;repeat.hidden=false
 study.textContent='我去复习了';oracle.classList.remove('rolling')
 holder.classList.remove('ascend');panel.classList.remove('farewell')
 doll.style.visibility='';doll.style.filter=''
 replay=scene.praying===true
 holder.insertBefore(doll,front)
 count=0;last=-5000;step=0;start=performance.now();ready=false
 panel.hidden=false;controls.style.opacity=0;controls.inert=true
 button.textContent='电子磕头，功德 +1'
 scene.praying=true;document.body.classList.add('praying')
 $('#actions').inert=true
 img=$('#doll .portrait img')
 $('#oracle').replaceChildren()
 tally();cancelAnimationFrame(animation);render(start)
 }
 $('#pray').onclick=begin
 $('#leave').onclick=()=>{
 cancelAnimationFrame(animation)
 $('#surprise').prepend(doll);doll.style.transform='';doll.style.visibility='';doll.style.filter=''
 holder.classList.remove('ascend')
 document.body.classList.remove('praying');scene.praying=false
 $('#actions').inert=false;panel.hidden=true
 }
 function bowOnce(){
 const now=performance.now()
 if(!ready||count>=limit||now-last<540)return
 count++;last=now;tally()
 if(count===limit){
 controls.inert=true;controls.style.opacity=0;freeze=(last-start)/1000
 holder.classList.add('ascend');chime()
 }
 }
 button.onclick=bowOnce
 repeat.onclick=begin
 study.onclick=()=>{
 if(finish){
 $('#leave').click();$('#again').click();return
 }
 finish=performance.now();chime(392)
 verdict.hidden=true
 }
 function finale(s,now){
 const end=finish?(now-finish)/1000:0
 const next=finish?'wish':s<.48?'':s<5.1?'rise':s<8?'divine':s<10?'roll':s<11?'score':'done'
 if(phase!==next){
 phase=next
 if(next==='rise')say('功德圆满，准许飞升。','')
 if(next==='divine'){chime(294);say('恭迎期末大慈大悲不挂科菩萨','')}
 if(next==='roll'){oracle.classList.add('rolling');say('99.00%','挂科概率')}
 if(next==='score'){say('98.99%','挂科概率 · 功德已全部消耗')}
 if(next==='done'){
 punch.textContent='你人还怪好的。\n宁愿给自己磕五个头，也不愿意翻两页书。'
 verdict.hidden=false
 }
 if(next==='wish'){
 oracle.classList.remove('rolling');panel.classList.add('farewell')
 showWish()
 }
 }
 if(next==='roll'&&s>8.5)oracle.firstChild.textContent=(Math.floor(s*19)*37.163%100).toFixed(2)+'%'
 if(next==='wish'&&end>1.2&&verdict.hidden){
 punch.textContent=$('#letter').textContent
 repeat.hidden=true;study.textContent='回到圣诞树';verdict.hidden=false
 }
 return end
 }
 function render(now){
 animation=requestAnimationFrame(render)
 const t=(now-start)/1000,elapsed=(now-last)/1000
 if(!step&&t>.48&&!$('#oracle').children.length){
 say('检测到该考生已放弃人类进化。','正在启动期末渡劫仪式…')
 }
 if(!step)$('#oracle').style.opacity=1-ease((t-2.5)/.65)
 if(t>3.22&&!step){
 $('#oracle').style.opacity=1
 step=1;ready=true;controls.inert=false;controls.style.opacity=1
 showPrayer()
 }
 const full=count===limit,s=full?elapsed:0
 const end=full?finale(s,now):0
 const bounds=holder.getBoundingClientRect(),w=bounds.width,h=bounds.height
 const d=Math.min(1800,Math.min(w,h)*Math.max(2,devicePixelRatio))
 if(canvas.width!==Math.floor(d)){
 canvas.width=canvas.height=Math.floor(d)
 canvas.style.cssText='inset:50% auto auto 50%;translate:-50% -50%;width:'+Math.min(w,h)+'px;height:'+Math.min(w,h)+'px'
 front.width=front.height=canvas.width;front.style.cssText=canvas.style.cssText
 }
 g.setTransform(canvas.width/1000,0,0,canvas.height/1000,canvas.width/2,canvas.height/2)
 g.clearRect(-500,-500,1000,1000)
 fg.setTransform(g.getTransform());fg.clearRect(-500,-500,1000,1000)
 const lift=ease(t/1.85),split=ease((t-1.75)/1.56),orbit=ease((t-1.35)/1.52)
 const bow=elapsed<.54?sin(PI*elapsed/.54)**2:0
 // Keep the live portrait and its crop in place throughout the camera pullback.
 const unit=Math.min(w,h)/1000
 const travel=replay?1:ease((t-.12)/2.05)
 const scale=1+travel*(454*unit/doll.offsetHeight-1)
 const x=travel*(bounds.left+w/2-innerWidth/2)
 const y=travel*(bounds.top+h/2-innerHeight/2+unit*(-9+12*sin(t*1.55)+155*bow))-unit*98*sin(PI*travel)
 const swell=smooth((s-2.05)/2.78)*(1-smooth((s-4.94)/.27))
 const vanish=smooth((s-4.93)/.43)
 doll.style.visibility=vanish===1?'hidden':''
 doll.style.filter=full&&s>4.65?'brightness('+(1+2*vanish)+')':''
 doll.style.transform='translate('+x+'px,'+(y-unit*67*smooth(s/1.85))+'px) scale('+scale*(1+.06*bow+.67*swell)*(1-vanish)+','+scale*(1-.65*bow+.67*swell)*(1-vanish)+')'
 if(swell>0){
 const r=94+179*swell+5*sin(s*41)*swell
 const belly=fg.createRadialGradient(-r*.3,-r*.5,5,0,0,r)
 belly.addColorStop(0,'#fffcdf');belly.addColorStop(.68,'#ffe0a4')
 belly.addColorStop(.85,'#ffbd31');belly.addColorStop(1,'#c67507')
 fg.save();fg.globalAlpha=smooth(swell*4);fg.translate(-6,12*sin(t*1.55)-24+60*swell)
 fg.fillStyle=belly;fg.beginPath();fg.ellipse(0,0,r,r*.74,0,0,tau);fg.fill()
 fg.restore()
 }
 const halo=g.createRadialGradient(0,-40,0,0,0,485)
 halo.addColorStop(0,'#fff4ba');halo.addColorStop(.27,'#ffb31bd9')
 halo.addColorStop(.62,'#fb670024');halo.addColorStop(1,'#ff880000')
 g.fillStyle=halo;g.globalAlpha=lift;g.fillRect(-500,-500,1000,1000)
 g.save();g.rotate(t*.065)
 const radiance=.35+.65*lift
 g.scale(radiance,radiance)
 for(let i=0;i<96;i++){
 g.rotate(tau/96);g.fillStyle=i%4?'#ffdc7126':'#fff4bd63'
 g.beginPath();g.moveTo(-6,70);g.lineTo(0,300+115*sin(i*7+t));g.lineTo(6,70);g.fill()
 }
 for(const r of [213,226,315,321,434,441]){
 const sweep=ease((t-.32-r*.002)/1.5)
 g.save()
 g.translate(0,(replay?0:315)*(1-sweep))
 g.scale(.55+.45*sweep,.08+.92*sweep)
 g.shadowColor='#ffaf28';g.shadowBlur=12*(1-sweep)
 g.beginPath();g.strokeStyle='#ffc64cbb';g.lineWidth=r===321?3:1.3
 g.arc(0,0,r,-PI/2,-PI/2+tau*sweep);g.stroke()
 g.restore()
 }
 g.globalAlpha=orbit
 for(let i=0;i<32;i++){
 g.rotate(tau/32);g.beginPath();g.moveTo(0,434);g.lineTo(-64,315);g.lineTo(64,315);g.closePath()
 g.strokeStyle='#ffdb6c60';g.stroke()
 }
 g.restore()
 for(let i=0;i<640;i++){
 const a=i*2.39996+t*.16,r=(i*137.8+t*24)%492
 g.globalAlpha=lift*(.55+.45*sin(t*3+i))
 g.fillStyle=i%3?'#fff4b7':'#fc9400'
 g.beginPath();g.arc(r*cos(a),r*sin(a),i%11===0?3:1.5,0,tau);g.fill()
 }
 g.globalAlpha=1
 if(full){
 const nod=sin(PI*smooth(end/1.1))
 deity(g,s,img,nod)
 burst(fg,s)
 }
 const objects=[]
 const clock=full?freeze:t
 for(let i=0;i<24&&s<5;i++){
 const outer=i<15,n=outer?15:9
 const emerge=outer?split:ease((t-1.55)/1.24)
 const absorb=smooth((s-2-2.25*Math.pow(i/23,.68))/.68)
 const spin=Math.max(0,s-1.55)
 const a=tau*i/n+clock*(outer?.25:-.34)+(outer?1:-1)*(1-emerge+1.95*spin*spin)
 const r=(outer?402:273)*(.54+.46*emerge)*(1-absorb),z=sin(a)
 const rise=54*smooth(s/1.65)*(1-absorb)-absorb*30
 objects.push({z,x:r*cos(a),y:r*z*.946-rise,size:(outer?128:107)*(1+.14*z)*emerge*(1-absorb),pose:s>.62?1:i%4})
 }
 const retain=1-smooth((s-1.55)/1.3)
 for(let i=0;i<books.length&&retain>0;i++){
 const a=i*tau/books.length+.48*clock+s*s*.54
 objects.push({x:352*cos(a)*orbit,y:226*sin(a)*orbit,z:sin(a)*1.35,book:i})
 }
 objects.sort((a,b)=>a.z-b.z)
 for(const o of objects)drawObject(o.z>0?fg:g,o)
 function drawObject(g,o){
 g.save();g.translate(o.x,o.y)
 if(o.book!==undefined){
 g.globalAlpha=orbit*retain;const k=(1+.14*o.z)*orbit*retain;g.scale(k,k);book(g,o.book,t)
 }else if(o.size){
 g.rotate(.14*sin(o.x*.01+t))
 g.translate(0,o.size*.43*bow);g.scale(1+.08*bow,1-.65*bow)
 mascot(g,img,o.pose,o.size)
 }
 g.restore()
 }
 if(elapsed<.78){
 const g=fg
 g.globalAlpha=1-ease(elapsed/.78);g.fillStyle='#fffadc';g.textAlign='center'
 g.font='bold 68px serif';g.shadowColor='#b34a00';g.shadowBlur=10
 g.fillText('功德 +1',0,-60-230*elapsed)
 g.shadowBlur=0;g.globalAlpha=1
 }
 }
}
