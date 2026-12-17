import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:http'
import {gifts} from './api.mjs'

test('gift access, delete authorization and 30-day expiry',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'noel-'))
 let time=Date.now()
 const api=gifts(dir,()=>time)
 const server=createServer(api)
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 t.after(()=>{server.close();api.close();rmSync(dir,{recursive:true})})
 const url='http://127.0.0.1:'+server.address().port+'/api/gifts'
 const create=()=>fetch(url,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:Buffer.alloc(48)})
 const {id,token}=await (await create()).json()
 const read=()=>fetch(url+'/'+id)
 const remove=t=>fetch(url+'/'+id,{method:'DELETE',headers:{Authorization:'Bearer '+t}})
 assert.equal((await remove('invalid')).status,404)
 assert.equal((await read()).status,200)
 assert.equal((await remove(token)).status,204)
 assert.equal((await read()).status,404)
 const next=await (await create()).json()
 time+=30*86400000
 assert.equal((await fetch(url+'/'+next.id)).status,404)
})
