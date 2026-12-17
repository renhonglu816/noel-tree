const sheet=new Image()
sheet.src=import.meta.env.BASE_URL+'dolls.webp'
const heads=[[315,112,62,78],[303,118,67,85],[317,129,66,86],[308,181,74,92]]
// Project the ornaments onto successive rings of the cone, back to front.
const layout=[
 [-.155,-.75,.24,0,.38],[.17,-.68,.26,2,-.36],
 [-.02,-.55,.315,0,.04],[-.29,-.37,.32,0,3.13],[.31,-.38,.33,1,.74],
 [.036,-.232,.38,0,-1.25],[-.46,-.07,.35,3,.38],[.49,-.015,.35,0,-.45],
 [-.248,.135,.395,1,-.14],[.018,.163,.37,0,.06],[.303,.165,.36,2,.35],
 [-.625,.358,.38,0,.49],[.614,.395,.38,0,3.18],
 [-.435,.626,.55,2,.18],[.005,.588,.594,0,.02],[.437,.628,.54,1,-.21]
].map(([x,y,d,pose,a],i)=>{
 const radius=.135+.45*(y+.96)
 return {x,y,d,pose,a,i,z:Math.sqrt(Math.max(.005,radius*radius-x*x))}
}).sort((a,b)=>a.z-b.z)

function face(g,img,x,y,w,h){
 g.save()
 g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.clip()
 if(img?.naturalWidth){
 const {left,top,width,height}=img.style
 g.drawImage(img,x-w+parseFloat(left)*w/50,y-h+parseFloat(top)*h/50,parseFloat(width)*w/50,parseFloat(height)*h/50)
 }else g.drawImage(sheet,253,34,124,156,x-w,y-h,2*w,2*h)
 g.restore()
}
export function mascot(g,img,pose,size){
 if(!sheet.naturalWidth)return
 g.save();g.scale(size/627,size/627)
 g.drawImage(sheet,pose%2*627,Math.floor(pose/2)*627,627,627,-313,-313,627,627)
 const [hx,hy,rx,ry]=heads[pose]
 face(g,img,hx-313,hy-313,rx,ry)
 g.restore()
}
export function drawOrnaments(g,s,t,progress,yaw){
 if(!sheet.naturalWidth)return
 const img=document.querySelector('#doll .portrait img')
 g.save();g.scale(s,s)
 for(const {x,y,d,pose,a,i,z} of layout){
 const u=Math.max(0,Math.min(1,(progress-.22*(y+.9))/.6))
 if(!u)continue
 const k=u*u*(3-2*u)
 const depth=z-x*yaw
 const size=d*(1+.17*depth)*k
 const px=(x+z*yaw*.72)*k,py=y*k+.012*Math.sin(i+t*1.6)
 g.save();g.globalAlpha=k
 g.translate(px,py)
 g.strokeStyle='#ffdc80';g.lineWidth=.003
 g.beginPath();g.moveTo(0,-size*.32);g.lineTo(0,-size*.6);g.stroke()
 g.rotate(a+.07*Math.sin(t*1.9+i*2)+1.8*(1-k))
 mascot(g,img,pose,size)
 g.restore()
 }
 g.globalAlpha=progress
 g.fillStyle='#ffa819'
 g.beginPath();g.ellipse(0,-1.075,.089,.105,0,0,Math.PI*2);g.fill()
 face(g,img,0,-1.075,.081,.098)
 g.restore()
}
