import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {gifts} from './api.mjs'

const root=resolve('dist')
const mime={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.woff':'font/woff','.svg':'image/svg+xml'}
const api=gifts()
const server=createServer((req,res)=>{
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
 api(req,res,async()=>{
  try{
   const path=decodeURIComponent(req.url.split('?')[0])
   const file=resolve(root,'.'+(path==='/'?'/index.html':path))
   if(!file.startsWith(root+sep)||!['GET','HEAD'].includes(req.method))throw Error()
   const info=await stat(file)
   if(!info.isFile())throw Error()
   res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':info.size})
   createReadStream(file).on('error',()=>res.destroy()).pipe(res)
  }catch{res.writeHead(404);res.end()}
 })
})
server.requestTimeout=60000
server.listen(Number(process.env.PORT||4181),process.env.HOST||'127.0.0.1',()=>console.log('Listening',server.address()))
