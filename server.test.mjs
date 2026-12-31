import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './server.mjs';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

async function start(path=':memory:') {
  const server=await createApp(path);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port;
  return {request:(path='',method='GET',data)=>fetch(url+path,{method,headers:{'Content-Type':'application/json'},...(data!==undefined?{body:JSON.stringify(data)}:{})}),close:()=>new Promise(resolve=>server.close(resolve))};
}
const application={company:'Example Labs',role:'Backend Intern',status:'Applied',applied_date:'2026-12-31',notes:'Study HTTP'};
test('CRUD lifecycle and validation',async()=>{const app=await start();try{let r=await app.request('/api/applications');assert.deepEqual(await r.json(),[]);
r=await app.request('/api/applications','POST',{...application,company:'  '});assert.equal(r.status,400);
r=await app.request('/api/applications','POST',{...application,status:'Unknown'});assert.equal(r.status,400);
r=await app.request('/api/applications','POST',{...application,applied_date:'2026-02-30'});assert.equal(r.status,400);
r=await app.request('/api/applications','POST',application);assert.equal(r.status,201);const saved=await r.json();assert.equal(saved.company,application.company);
r=await app.request('/api/applications/'+saved.id);assert.equal((await r.json()).status,'Applied');
r=await app.request('/api/applications/'+saved.id,'PUT',{...application,status:'Interview'});assert.equal((await r.json()).status,'Interview');
r=await app.request('/api/applications/'+saved.id,'DELETE');assert.equal(r.status,200);
r=await app.request('/api/applications/'+saved.id);assert.equal(r.status,404);
r=await app.request('/api/applications');assert.deepEqual(await r.json(),[]);
}finally{await app.close();}});
test('persists records across server restarts',async()=>{const dir=await mkdtemp(join(tmpdir(),'launchpad-'));const path=join(dir,'data.sqlite');try{const a=await start(path);await a.request('/api/applications','POST',application);await a.close();const b=await start(path);try{const r=await b.request('/api/applications');assert.equal((await r.json()).length,1);}finally{await b.close();}}finally{await rm(dir,{recursive:true,force:true});}});
test('serves the frontend and rejects unknown routes',async()=>{const app=await start();try{const r=await app.request('/');assert.equal(r.status,200);assert.match(await r.text(),/Launchpad/);assert.equal((await app.request('/unknown')).status,404);assert.equal((await app.request('/api/applications','PATCH')).status,405);}finally{await app.close();}});
