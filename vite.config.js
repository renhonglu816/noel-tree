import {gifts} from './api.mjs'
function setup(server){
 const api=gifts()
 server.middlewares.use(api)
 server.httpServer?.once('close',api.close)
}
export default {
 server:{fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.gifts/**','**/*.sqlite*']}},
 plugins:[{name:'gift-storage',configureServer:setup,configurePreviewServer:setup}]
}
