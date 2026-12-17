const root=import.meta.env.VITE_SUPABASE_URL
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const cloud=Boolean(root&&key?.startsWith('sb_publishable_'))
async function rpc(method,args){
 const res=await fetch(root.replace(/\/$/,'')+'/rest/v1/rpc/noel_'+method,{
  method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
  body:JSON.stringify(args),signal:AbortSignal.timeout(60000),cache:'no-store'
 })
 if(!res.ok){
  const error=await res.json().catch(()=>({}))
  throw Error(error.message||'network')
 }
 return res.json()
}
export async function upload(blob){
 if(blob.size>8388608)throw Error('too_large')
 const url=await new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=reject
  reader.readAsDataURL(blob)
 })
 return rpc('create',{ciphertext:url.split(',')[1]})
}
export async function download(id){
 const encoded=await rpc('read',{gift_id:id})
 if(!encoded)throw Error('gone')
 const binary=atob(encoded)
 const bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 return bytes
}
export async function remove(item){
 if(!await rpc('delete',{gift_id:item.id,secret:item.token}))throw Error('denied')
}
