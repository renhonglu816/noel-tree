import {Euler,Vector3} from 'three'

export const books=[
 ['anatomy','#063e8b',32],['biochemistry','#075693',31],
 ['calculus','#038d68',26],['english','#007aa7',21],['algebra','#493473',24]
].map(([name,color,depth])=>{
 const cover=new Image()
 cover.src=import.meta.env.BASE_URL+name+'.jpg'
 return {cover,color,depth}
})

// Orthographic projection of a rigid book. +Z points out of the front cover.
export function book(g,i,t){
 const {cover,color,depth}=books[i]
 if(!cover.naturalWidth)return
 const h=150,w=h*cover.naturalWidth/cover.naturalHeight
 const phase=t*.96+i*2.4
 const rot=new Euler(.36+.12*Math.cos(phase),.65*Math.sin(phase),.21*Math.sin(phase*.7+i),'ZXY')
 const x=new Vector3(1,0,0).applyEuler(rot)
 const y=new Vector3(0,1,0).applyEuler(rot)
 const z=new Vector3(0,0,1).applyEuler(rot)
 function plane(u,v,a,b,c){
  g.save()
  g.transform(u.x,u.y,v.x,v.y,a*x.x+b*y.x+c*z.x,a*x.y+b*y.y+c*z.y)
 }
 function pages(length,spine){
  const shade=g.createLinearGradient(0,0,0,depth)
  shade.addColorStop(0,spine?'#03152e':'#9f8765')
  shade.addColorStop(.35,spine?color:'#e7d9bf')
  shade.addColorStop(.84,spine?color:'#fffae8')
  shade.addColorStop(1,spine?'#06132a':'#b7a689')
  g.fillStyle=shade;g.fillRect(0,0,length,depth)
  g.fillStyle=spine?'#ffffff50':'#4e351c45'
  if(spine)g.fillRect(0,depth*.68,length,1.8)
  else for(let j=3;j<depth;j+=2.5)g.fillRect(0,j,length,.6)
  g.fillStyle=color;g.fillRect(0,0,length,2);g.fillRect(0,depth-2,length,2)
  g.restore()
 }
 plane(x,y,-w/2,-h/2,-depth/2)
 g.shadowColor='#140700cc';g.shadowBlur=9;g.shadowOffsetY=5
 g.fillStyle=color;g.fillRect(0,0,w,h);g.restore()
 plane(x,z,-w/2,h/2,-depth/2);pages(w,false)
 if(Math.abs(x.z)>.001){
  plane(y,z,Math.sign(x.z)*w/2,-h/2,-depth/2);pages(h,x.z<0)
 }
 plane(x,y,-w/2,-h/2,depth/2)
 g.drawImage(cover,0,0,w,h)
 const gloss=g.createLinearGradient(0,0,w,0)
 gloss.addColorStop(0,'#0006');gloss.addColorStop(.035,'#fff6')
 gloss.addColorStop(.068,'#0004');gloss.addColorStop(.1,'#fff0')
 gloss.addColorStop(.52+.34*Math.sin(phase),'#fff2');gloss.addColorStop(1,'#fff0')
 g.fillStyle=gloss;g.fillRect(0,0,w,h)
 g.strokeStyle='#ffeda38c';g.lineWidth=.9;g.strokeRect(0,0,w,h)
 g.restore()
}
