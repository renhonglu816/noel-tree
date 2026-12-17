import {mascot} from './ornaments.js'
import {book,books} from './books.js'
const {PI,sin,cos}=Math, tau=PI*2
export function smooth(t){
 const x=Math.max(0,Math.min(1,t))
 return x*x*(3-2*x)
}

// Inharmonic partials of a soft struck bell, with no external audio requests.
let audio
export function chime(note=196){
 if(!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume().catch(()=>{})
 const t=audio.currentTime
 for(const [ratio,volume,decay] of [[1,.085,4.8],[2.01,.044,4],[2.74,.021,2.8],[4.13,.012,1.4],[5.4,.007,.9]]){
 const o=audio.createOscillator(),amp=audio.createGain()
 o.frequency.value=ratio*note
 amp.gain.setValueAtTime(0,t)
 amp.gain.linearRampToValueAtTime(volume,t+.035)
 amp.gain.exponentialRampToValueAtTime(.0001,t+decay)
 o.connect(amp).connect(audio.destination);o.start(t);o.stop(t+decay)
 }
}

function oval(g,x,y,rx,ry,color,angle=0){
 g.beginPath();g.ellipse(x,y,rx,ry,angle,0,tau);g.fillStyle=color;g.fill()
}
function gold(g,w){
 const paint=g.createLinearGradient(-w,0,w,0)
 for(const [k,c] of [[0,'#964309'],[.14,'#f4a124'],[.44,'#fff3a4'],[.7,'#ffbd31'],[1,'#8e3903']])paint.addColorStop(k,c)
 return paint
}
function arm(g,i,t,reach,point){
 const inner=i>=14,j=inner?i-14:i
 const side=j<(inner?5:7)?-1:1
 const angle=side*((inner?.61:.34)+j%(inner?5:7)*(inner?.36:.305))+.03*sin(i+t)
 // The forearm foreshortens while the palm comes toward the camera.
 const len=(inner?284:408)*reach-68*point+7*sin(t*1.8+i)
 const elbow=inner?-.11:.11
 g.save();g.translate(0,24);g.rotate(angle)
 g.lineCap='round'
 g.strokeStyle='#702900';g.lineWidth=38
 g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(len*elbow,-len*.55,0,-len);g.stroke()
 g.lineWidth=34;g.strokeStyle=gold(g,24);g.stroke()
 g.translate(0,-len)
 g.fillStyle='#8d3006';g.fillRect(-20,9,40,14)
 g.fillStyle='#ffe899';g.fillRect(-20,11,40,3);g.fillRect(-20,18,40,2)
 const k=.85+point*.87
 g.scale(k,k)
 const skin=gold(g,22)
 oval(g,0,0,22,23,skin)
 for(let f=0;f<4;f++){
 const x=(f-1.5)*10
 oval(g,x,-18,6,10,skin)
 }
 oval(g,-18,-5,8,15,skin,-.6)
 if(point<1){
 g.save();g.globalAlpha*=1-point
 g.rotate(-angle+.12*sin(t+i))
 g.scale(.72,.72);book(g,i%books.length,t+i);g.restore()
 }
 if(point>0){
 g.save();g.globalAlpha*=point
 g.rotate(-angle)
 oval(g,0,-8,13,14,'#a2590e')
 oval(g,0,-10,12,13,skin)
 oval(g,-3,-14,5,4,'#fff1ac');g.restore()
 }
 g.restore()
}
function lotus(g,t){
 for(let i=0;i<11;i++){
 const a=(i-5)*.245
 g.save();g.translate(sin(a)*189,220+cos(a)*45);g.rotate(a*1.45)
 g.scale(.93,1.17);book(g,2,t+i*.45);g.restore()
 }
 for(let i=-6;i<=6;i++){
 const a=i*.21
 g.save();g.translate(213*sin(a),245+59*cos(a));g.rotate(a)
 g.beginPath();g.moveTo(0,-61);g.bezierCurveTo(57,-12,39,25,0,40)
 g.bezierCurveTo(-39,25,-57,-12,0,-61)
 g.fillStyle=gold(g,35);g.fill();g.strokeStyle='#ffed97';g.lineWidth=2;g.stroke()
 g.restore()
 }
}
const formulas=['∫ f(x) dx','E = mc²','∑ xᵢ','lim x → ∞','sin²x + cos²x','Δ = b² − 4ac','A⁻¹','P(A|B)']
export function deity(g,t,img,nod){
 const open=smooth((t-5.45)/1.45)
 if(!open)return
 g.save();g.globalAlpha=open
 g.textAlign='center';g.font='italic 25px Georgia'
 for(let i=0;i<16;i++){
 const u=(i*.618+t*.048)%1
 g.fillStyle='rgba(255,216,115,'+(.72*sin(u*PI))+')'
 g.fillText(formulas[i%8],(i%2?1:-1)*(325+78*sin(i+t*.35)),490-u*960)
 }
 g.translate(0,8*sin(t*1.8))
 const point=smooth((t-7.8)/.55)*(1-smooth((t-9.7)/.8))
 for(let i=0;i<24;i++)arm(g,i,t,open,point)
 lotus(g,t)
 g.translate(0,29)
 g.scale(.38+.62*open,.38+.62*open)
 g.save();g.translate(0,93*nod);g.scale(1,1-.4*nod)
 mascot(g,img,3,532)
 g.restore()
 g.shadowBlur=12;g.shadowColor='#ffb015'
 for(let i=0;i<3;i++){
 const y=-243-i*30+6*sin(t*2+i)
 const r=109-i*20
 g.beginPath();g.ellipse(0,y,r,16,sin(t+i)*.065,0,tau)
 g.lineWidth=4;g.strokeStyle='#fff4ae';g.stroke()
 oval(g,r*cos(t*2+i),y+16*sin(t*2+i),6,6,'#fffde0')
 }
 g.restore()
}

// Golden dust expands, slows, then spirals back toward the central figure.
export function burst(g,t){
 if(t<4.75||t>7.2)return
 const u=smooth((t-4.75)/.86),back=smooth((t-5.6)/1.6)
 g.save();g.globalCompositeOperation='lighter'
 const energy=sin(PI*smooth((t-4.75)/1.2))
 const light=g.createRadialGradient(0,0,0,0,0,480)
 light.addColorStop(0,'#fff6c7');light.addColorStop(1,'#ff910000')
 g.globalAlpha=energy;g.fillStyle=light;g.fillRect(-480,-480,960,960)
 g.globalAlpha=(1-back)*smooth(u*6)
 for(let k=0;k<3;k++){
 g.fillStyle=['#ffd45c','#fff8bd','#ff960d'][k]
 for(let i=k;i<12000;i+=3){
 const a=i*2.39996+back*4+i%7*.05*u
 const r=482*u*Math.sqrt(i/12000)*(1-back*.92)
 const size=1+(i%17===0?4:i%3)
 g.fillRect(r*cos(a),r*sin(a),size,size)
 }
 }
 g.restore()
}
