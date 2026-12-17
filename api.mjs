import {DatabaseSync} from 'node:sqlite'
import {randomBytes,createHash} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'

const lifetime=30*86400000
const max=16*1024*1024
const hash=s=>createHash('sha256').update(s).digest('hex')
export function gifts(dir=process.env.GIFT_DIR||'.gifts',now=Date.now){
 mkdirSync(dir,{recursive:true})
 const db=new DatabaseSync(resolve(dir,'gifts.sqlite'))
 db.exec(`PRAGMA busy_timeout=5000;
 PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS gifts(id TEXT PRIMARY KEY, owner TEXT, expires INTEGER, data BLOB);
 CREATE INDEX IF NOT EXISTS expiry ON gifts(expires);`)
 const clean=()=>db.prepare('DELETE FROM gifts WHERE expires<=?').run(now())
 clean()
 const timer=setInterval(clean,600000)
 timer.unref()
 const limits=new Map()
 let pending=0
 async function api(req,res,next){
  const path=req.url.split('?')[0]
  if(!path.startsWith('/api/'))return next()
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  function end(code,data){res.statusCode=code;res.end(data)}
  try{
   const match=/^\/api\/gifts\/([a-f0-9]{32})$/.exec(path)
   if(match&&req.method==='GET'){
    const row=db.prepare('SELECT data FROM gifts WHERE id=? AND expires>?').get(match[1],now())
    if(!row)return end(404)
    res.setHeader('Content-Type','application/octet-stream')
    return end(200,row.data)
   }
   if(match&&req.method==='DELETE'){
    const owner=hash(req.headers.authorization||'')
    return end(db.prepare('DELETE FROM gifts WHERE id=? AND owner=?').run(match[1],owner).changes?204:404)
   }
   if(path!=='/api/gifts'||req.method!=='POST')return end(404)
   if(req.headers['content-type']!=='application/octet-stream'||req.headers['sec-fetch-site']==='cross-site')return end(403)
   if(Number(req.headers['content-length'])>max)return end(413)
   const ip=req.socket.remoteAddress
   for(const [key,v] of limits)if(v.until<=now())limits.delete(key)
   const rate=limits.get(ip)||{count:0,until:now()+60000}
   limits.set(ip,rate)
   if(++rate.count>20||pending>=5)return end(429)
   pending++
   try{
    let size=0
    const chunks=[]
    for await(const chunk of req){
     size+=chunk.length
     if(size>max)return end(413)
     chunks.push(chunk)
    }
    if(size<29)return end(400)
    if(db.prepare('SELECT coalesce(sum(length(data)),0) AS bytes FROM gifts').get().bytes+size>Number(process.env.GIFT_QUOTA||2**30))return end(507)
    const id=randomBytes(16).toString('hex'),token=randomBytes(32).toString('hex'),expires=now()+lifetime
    db.prepare('INSERT INTO gifts VALUES(?,?,?,?)').run(id,hash('Bearer '+token),expires,Buffer.concat(chunks))
    res.setHeader('Content-Type','application/json')
    end(201,JSON.stringify({id,token,expires}))
   }finally{pending--}
  }catch(err){console.error(err.code);end(500)}
 }
 api.close=()=>{clearInterval(timer);db.close()}
 return api
}
