import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
process.umask(0o077)
const db=new DatabaseSync(process.env.DB_FILE||'journey.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY,rev INTEGER NOT NULL, payload TEXT NOT NULL)')
const get=db.prepare('SELECT rev,payload FROM accounts WHERE id=?')
let writes=0
setInterval(()=>writes=0,60000).unref()
const allowed=/^\/(index.html|pilot.html|summary.html|reading.html|journey.html|journey.js|journey.css|pilot-guide.txt|family-kit.zip|journey-kit.zip|pilot-kit.zip|research.zip|status.md)$/
const types={html:'text/html',css:'text/css',js:'text/javascript',zip:'application/zip'}
createServer(async(req,res)=>{
 const send=(status,v={})=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(v))}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 try{
 const path=req.url==='/'?'/index.html':req.url
 if(allowed.test(path)&&['GET','HEAD'].includes(req.method)){
  const file=await readFile('output'+path)
  res.writeHead(200,{'Content-Type':(types[path.split('.').at(-1)]||'text/plain')+'; charset=utf-8'})
  return res.end(file)
 }
 if(path!=='/api/journey'||req.method!=='POST')return send(404)
 if(req.headers['content-type']!=='application/json'||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin'))return send(403)
 const auth=req.headers['x-journey-key']
 if(!/^[0-9a-f]{64}$/.test(auth||''))return send(401)
 const id=createHash('sha256').update(auth).digest('hex')
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>850000)return send(413)}
 const {op,rev,payload}=JSON.parse(body)
 const old=get.get(id)
 if(op==='get')return old?send(200,old):send(404)
 if(op==='delete'){
  if(!old||old.rev!==rev)return send(409)
  db.prepare('DELETE FROM accounts WHERE id=?').run(id);return send(200)
 }
 if(op!=='put'||!Number.isSafeInteger(rev)||rev<0||typeof payload!=='string'||payload.length<40||!/^[-_a-zA-Z0-9]+$/.test(payload))return send(400)
 if((old?.rev??0)!==rev)return send(409)
 if(++writes>180)return send(429)
 db.prepare('INSERT INTO accounts VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET rev=excluded.rev,payload=excluded.payload').run(id,rev+1,payload)
 send(200,{rev:rev+1})
 }catch{send(400)}
}).listen(Number(process.env.PORT||3000),process.env.BIND||'127.0.0.1')
