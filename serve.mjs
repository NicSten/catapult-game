import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
createServer((req,res)=>{
 if(req.url!=='/'){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'})
 res.end(readFileSync('Rival-Keeps.html'))
}).listen(3000,'0.0.0.0')
