import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { mkdirSync, existsSync, writeFileSync, statSync, createReadStream } from 'node:fs';
import { dirname, resolve, extname, sep } from 'node:path';
import { lessons } from '../src/data.js';
const envFile = new URL('./.env', import.meta.url);
if (process.env.NODE_ENV !== 'production') {
  if (!existsSync(envFile)) writeFileSync(envFile, '# OpenAI-compatible provider; server only\nLLM_API_KEY=\nLLM_BASE_URL=\nLLM_MODEL=\n# AES-256-GCM key; keep a secure backup\nENCRYPTION_KEY='+randomBytes(32).toString('base64')+'\n# Relative to project root\nDATABASE_PATH=./data/growth-point.sqlite\n', {mode:0o600});
  process.loadEnvFile(envFile);
}
const key = Buffer.from(process.env.ENCRYPTION_KEY || '', 'base64');
if (key.length !== 32) throw new Error('ENCRYPTION_KEY must encode 32 bytes');
const path = resolve(process.env.DATABASE_PATH || './data/growth-point.sqlite'); mkdirSync(dirname(path), {recursive:true});
const db = new DatabaseSync(path);
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY); CREATE TABLE IF NOT EXISTS messages(session TEXT, request TEXT, role TEXT, cipher TEXT, nonce TEXT, tag TEXT, version INTEGER, created INTEGER, PRIMARY KEY(session,request,role));');
function save(s,r,role,text) { const nonce=randomBytes(12); const c=createCipheriv('aes-256-gcm',key,nonce); const cipher=Buffer.concat([c.update(text,'utf8'),c.final()]); db.prepare('INSERT OR IGNORE INTO messages VALUES(?,?,?,?,?,?,1,?)').run(s,r,role,cipher.toString('base64'),nonce.toString('base64'),c.getAuthTag().toString('base64'),Date.now()); }
function history(s) { return db.prepare('SELECT * FROM (SELECT rowid AS seq,* FROM messages WHERE session=? ORDER BY created DESC,rowid DESC LIMIT 40) ORDER BY created,seq').all(s).map(m=>{if(m.version!==1)throw Error(); const d=createDecipheriv('aes-256-gcm',key,Buffer.from(m.nonce,'base64'));d.setAuthTag(Buffer.from(m.tag,'base64'));return {role:m.role,content:Buffer.concat([d.update(Buffer.from(m.cipher,'base64')),d.final()]).toString('utf8')};}); }
const busy=new Set(), limits=new Map();
const instruction='Ты дружелюбный преподаватель Python для начинающих 14–20 лет. Помогаешь изучить переменные, ветвления и циклы в Growth Point. Отвечай по-русски, понятно и кратко. Объясняй через небольшие примеры. При работе с заданием сначала предложи подсказку и наведи ученика на решение. По прямой просьбе покажи подробный разбор. Если вопрос выходит за рамки Python и обучения, мягко верни разговор к теме. Учитывай материалы открытого урока';
const publicDir = resolve('dist');
const contentTypes = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.pdf':'application/pdf','.ico':'image/x-icon','.woff2':'font/woff2'};
function serveStatic(req,res) {
 let pathname;
 try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
 const file = resolve(publicDir, `.${pathname}`);
 if (file !== publicDir && !file.startsWith(publicDir + sep)) { res.writeHead(403).end(); return; }
 let target = file;
 try { if (!existsSync(target) || !statSync(target).isFile()) target = resolve(publicDir, 'index.html'); }
 catch { target = resolve(publicDir, 'index.html'); }
 if (!existsSync(target)) { res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'}).end('Application is building'); return; }
 res.writeHead(200, {'Content-Type':contentTypes[extname(target)] || 'application/octet-stream','Cache-Control':target.endsWith('index.html')?'no-cache':'public, max-age=31536000, immutable'});
 if(req.method==='HEAD') return res.end();
 createReadStream(target).pipe(res);
}
http.createServer(async(req,res)=>{
 const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 const pathname = new URL(req.url, 'http://localhost').pathname;
 if(pathname==='/api/health')return reply(200,{status:'ok'});
 if(pathname!=='/api/chat'){
  if(pathname.startsWith('/api/'))return reply(404,{error:'Не найдено'});
  if(req.method==='GET'||req.method==='HEAD')return serveStatic(req,res);
  return reply(405,{error:'Метод не поддерживается'});
 }
 if(req.headers.origin && !['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin))return reply(403,{error:'Недопустимый источник'});
 let s=req.headers.cookie?.match(/(?:^|; )gp_session=([a-f0-9]{64})(?:;|$)/)?.[1];
 if(!s||!db.prepare('SELECT id FROM sessions WHERE id=?').get(s)){s=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES(?)').run(s);res.setHeader('Set-Cookie',`gp_session=${s}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${process.env.NODE_ENV==='production'?'; Secure':''}`);}
 try {
 if(req.method==='GET')return reply(200,{messages:history(s)});
 if(busy.has(s))return reply(409,{error:'Дождитесь завершения текущего запроса'});
 if(req.method==='DELETE'){db.prepare('DELETE FROM messages WHERE session=?').run(s);return reply(200,{messages:[]});}
 if(req.method!=='POST')return reply(405,{error:'Метод не поддерживается'});
 const now=Date.now();const recent=(limits.get(s)||[]).filter(t=>now-t<60000);if(recent.length>=10)return reply(429,{error:'Слишком много запросов. Попробуйте через минуту.'});limits.set(s,[...recent,now]);
 let body='';for await(const chunk of req){body+=chunk;if(body.length>12000)return reply(413,{error:'Сообщение слишком длинное'});}
 let input;try{input=JSON.parse(body)}catch{return reply(400,{error:'Некорректный запрос'})}
 const {message,lessonId,requestId}=input;const lesson=lessons.find(l=>l.id===lessonId);
 if(typeof message!=='string'||!message.trim()||message.length>2000||!lesson||typeof requestId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))return reply(400,{error:'Выберите тему и введите сообщение до 2000 символов'});
 if(!process.env.LLM_API_KEY||!process.env.LLM_BASE_URL||!process.env.LLM_MODEL)return reply(503,{error:'Ответы временно недоступны: провайдер LLM ещё не настроен.'});
 busy.add(s);
 try {
 const done=db.prepare('SELECT role FROM messages WHERE session=? AND request=? AND role=\'assistant\'').get(s,requestId);if(done)return reply(200,{messages:history(s)});
 save(s,requestId,'user',message.trim());
 const context=history(s).slice(-12);
 const response=await fetch(process.env.LLM_BASE_URL.replace(/\/$/,'')+'/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${process.env.LLM_API_KEY}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(60000),body:JSON.stringify({model:process.env.LLM_MODEL,max_tokens:2048,reasoning_effort:'low',messages:[{role:'system',content:instruction+'\nМатериалы урока: '+JSON.stringify(lesson)},...context]})});
 if(!response.ok){console.error('Gemini API response status:',response.status);return reply(response.status===429?429:502,{error:response.status===401?'Провайдер отклонил ключ API. Обратитесь к администратору.':response.status===429?'Лимит провайдера исчерпан. Повторите позже.':'Провайдер временно недоступен.'});}
 const data=await response.json();const answer=data.choices?.[0]?.message?.content;if(typeof answer!=='string'||!answer.trim())throw Error();save(s,requestId,'assistant',answer.slice(0,8000));reply(200,{messages:history(s)});
 }catch(error){console.error('Gemini request failed:',error?.name||'Error',error?.cause?.code||'');return reply(502,{error:'Не удалось получить ответ. Проверьте соединение и повторите запрос.'});}finally{busy.delete(s);}
 }catch{reply(500,{error:'Не удалось прочитать историю. Проверьте ключ шифрования или очистите чат.'});}
}).listen(Number(process.env.PORT||3001),'0.0.0.0',()=>console.log(`Growth Point server listening on 0.0.0.0:${Number(process.env.PORT||3001)}`));
