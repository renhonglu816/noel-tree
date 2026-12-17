import * as T from 'three/webgpu'
import {texture,uniform} from 'three/tsl'
export async function build(camera,batches,stamps,canvas){
 const adapter=await navigator.gpu.requestAdapter()
 if(!adapter||adapter.info?.isFallbackAdapter)throw Error('Using CPU projection')
 const renderer=new T.WebGPURenderer({alpha:true,antialias:false})
 await renderer.init()
 const scene=new T.Scene(),matrix=new T.Matrix4()
 const meshes=batches.map((batch,i)=>{
 const tex=new T.CanvasTexture(stamps[i]);tex.colorSpace=T.SRGBColorSpace
 const light=i>=3
 const material=new T.MeshBasicNodeMaterial({transparent:light,alphaTest:light?0:.45,depthWrite:!light,blending:light?T.AdditiveBlending:T.NormalBlending})
 const sample=texture(tex)
 material.colorNode=sample.rgb.mul(uniform(light?.64:1))
 material.opacityNode=sample.a
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,Math.max(1,batch.length))
 mesh.frustumCulled=false;mesh.count=batch.length;scene.add(mesh)
 return mesh
 })
 function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight,false)
 }
 function render(){
 meshes.forEach((mesh,i)=>{
 batches[i].forEach(({current,width},j)=>mesh.setMatrixAt(j,matrix.makeScale(width,width,1).setPosition(current)))
 mesh.instanceMatrix.needsUpdate=true
 })
 renderer.render(scene,camera)
 }
 resize();render();canvas.after(renderer.domElement)
 return {render,resize}
}
