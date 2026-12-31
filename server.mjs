import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const statuses = ['Saved','Applied','Interview','Offer','Rejected'];
const text = (value, label, max, required = true) => {
  if (value == null && !required) return '';
  if (typeof value !== 'string' || (required && !value.trim()) || value.trim().length > max) throw Error(`${label} must be ${required?'1–':'0–'}${max} characters.`);
  return value.trim();
};
function validate(body) {
  if (!body || Array.isArray(body) || typeof body !== 'object') throw Error('Send an object.');
  const company = text(body.company,'Company',80), role = text(body.role,'Role',80);
  const status = body.status;
  if (!statuses.includes(status)) throw Error('Choose a valid status.');
  const date = text(body.applied_date,'Date',10,false);
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date)) throw Error('Use a valid YYYY-MM-DD date.');
  const notes = text(body.notes,'Notes',500,false);
  return { company, role, status, applied_date:date, notes };
}
function json(res,status,data) { res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data)); }
async function readJSON(req) {
  if (!req.headers['content-type']?.toLowerCase().startsWith('application/json')) throw Object.assign(Error('Use application/json.'),{status:415});
  let size=0;const chunks=[];
  for await (const chunk of req) {size+=chunk.length;if(size>16384)throw Object.assign(Error('Request body too large.'),{status:413});chunks.push(chunk);}
  try {return JSON.parse(Buffer.concat(chunks).toString('utf8'));} catch {throw Error('Invalid JSON.');}
}
export async function createApp(databasePath = join(root,'data','applications.sqlite')) {
  if (databasePath!==':memory:') await mkdir(dirname(databasePath),{recursive:true});
  const db=new DatabaseSync(databasePath);
  db.exec(`CREATE TABLE IF NOT EXISTS applications (id INTEGER PRIMARY KEY AUTOINCREMENT,company TEXT NOT NULL,role TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('Saved','Applied','Interview','Offer','Rejected')),applied_date TEXT NOT NULL DEFAULT '',notes TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
  const find=db.prepare('SELECT * FROM applications WHERE id=?');
  const list=db.prepare('SELECT * FROM applications ORDER BY id DESC');
  const insert=db.prepare('INSERT INTO applications(company,role,status,applied_date,notes) VALUES(?,?,?,?,?)');
  const update=db.prepare('UPDATE applications SET company=?,role=?,status=?,applied_date=?,notes=? WHERE id=?');
  const del=db.prepare('DELETE FROM applications WHERE id=?');
  const values = x=>[x.company,x.role,x.status,x.applied_date,x.notes];
  const staticFiles = {'/':['index.html','text/html; charset=utf-8'],'/styles.css':['styles.css','text/css; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8']};
  const server=createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    try {
      if(req.method==='GET' && staticFiles[url.pathname]) {const [file,type]=staticFiles[url.pathname];const body=await readFile(join(root,'public',file));res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'"});res.end(body);return;}
      if(url.pathname==='/api/applications') {
        if(req.method==='GET') return json(res,200,list.all());
        if(req.method==='POST'){const x=validate(await readJSON(req));const result=insert.run(...values(x));return json(res,201,find.get(result.lastInsertRowid));}
        return json(res,405,{error:'Method not allowed.'});
      }
      const match=url.pathname.match(/^\/api\/applications\/(\d+)$/);
      if(match){const id=Number(match[1]);if(!Number.isSafeInteger(id)||id<1)return json(res,400,{error:'Invalid ID.'}); if(!find.get(id))return json(res,404,{error:'Application not found.'});
        if(req.method==='GET')return json(res,200,find.get(id));
        if(req.method==='PUT'){const x=validate(await readJSON(req));update.run(...values(x),id);return json(res,200,find.get(id));}
        if(req.method==='DELETE'){del.run(id);return json(res,200,{deleted:true});}
        return json(res,405,{error:'Method not allowed.'});
      }
      return json(res,404,{error:'Not found.'});
    }catch(error){if(error.code?.startsWith('SQLITE')||error.code==='ENOENT'){console.error(error);return json(res,500,{error:'Server error.'});}return json(res,error.status||400,{error:error.message});}
  });
  server.once('close',()=>db.close());
  return server;
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const server=await createApp(process.env.DB_PATH||undefined);
  const port=Number(process.env.PORT||3000);
  server.listen(port,'127.0.0.1',()=>console.log(`Internship Tracker: http://127.0.0.1:${port}`));
}
