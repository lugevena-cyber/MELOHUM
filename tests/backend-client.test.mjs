import {test} from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';import worker from '../worker/index.js';import {DatabaseSync} from 'node:sqlite';
test('browser adapter restores platform session and saves revisions in order',async()=>{
 const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('../drizzle/0000_meld_cloud.sql',import.meta.url),'utf8'));
 const DB={prepare(sql){let values=[];return {bind(...args){values=args;return this;},all:async()=>({results:db.prepare(sql).all(...values)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...values).changes)}}),sql};},async batch(statements){const result=[];for(const statement of statements)result.push(statement.sql.startsWith('SELECT')?await statement.all():await statement.run());return result;}};
 const context=vm.createContext({window:{MELD_BACKEND_CONFIG:{enabled:true,provider:'sites',apiBase:''}},Blob,AbortSignal,Map,JSON,fetch:async(path,options={})=>worker.fetch(new Request('https://meld.test'+path,{...options,headers:{...options.headers,'Origin':'https://meld.test','oai-authenticated-user-id':'alice','oai-authenticated-user-email':'alice@test.local'}}),{DB})});
 vm.runInContext(readFileSync(new URL('../public/local-backend.js',import.meta.url),'utf8'),context);
 const cloud=context.window.MeldLocalCloud;assert.equal((await cloud.restoreSession()).user.id,'alice');assert.equal(cloud.provider,'sites');
 await cloud.fetchDocuments('projects');
 await Promise.all([cloud.upsertProjects([{id:'one',title:'first'}]),cloud.upsertProjects([{id:'one',title:'second'}])]);
 assert.equal((await cloud.fetchProjects())[0].title,'second');
 await cloud.deleteProject('one');assert.equal((await cloud.fetchProjects()).length,0);
});

test('a 409 blocks queued retries and deletes even after a read updates revisions',async()=>{
 const calls=[];
 const context=vm.createContext({
  window:{MELD_BACKEND_CONFIG:{enabled:true}},Blob,AbortSignal,
  fetch:async(path,options={})=>{
   calls.push([path,options.method]);
   if(path==='/api/auth/session')return Response.json({session:{user:{id:'alice'}}});
   if(!options.method)return Response.json({items:[{id:'one',revision:2,payload:{id:'one',title:'other device'}}]});
   assert.equal(options.method,'PUT');
   assert.equal(JSON.parse(options.body).items[0].expectedRevision,null);
   return Response.json({items:[{id:'one',revision:2}]},{status:409});
  }
 });
 vm.runInContext(readFileSync(new URL('../public/local-backend.js',import.meta.url),'utf8'),context);
 const cloud=context.window.MeldLocalCloud;
 await cloud.restoreSession();
 const old=[{id:'one',title:'local draft'}];
 const writes=await Promise.allSettled([cloud.upsertProjects(old),cloud.upsertProjects(old)]);
 assert.ok(writes.every(result=>result.status==='rejected'&&result.reason.status===409));
 assert.match(writes[0].reason.message,/备份当前编辑数据/);
 assert.equal((await cloud.fetchProjects())[0].title,'other device');
 await assert.rejects(cloud.upsertProjects(old),{status:409});
 await assert.rejects(cloud.deleteProject('one'),{status:409});
 assert.equal(calls.filter(([,method])=>method==='PUT').length,1);
 assert.equal(calls.filter(([,method])=>method==='DELETE').length,0);
});

test('Supabase project writes use the read version and keep a stale edit from overwriting cloud data',()=>{
 const stamp='2026-11-29T12:00:00.000Z';
 const cloudContext=vm.createContext({
  window:{MELD_CLOUD_CONFIG:{supabaseUrl:'https://example.test',supabaseAnonKey:'test-placeholder-key-for-adapter'}},
  sessionStorage:{getItem:()=>JSON.stringify({access_token:'test-token',user:{id:'owner'}})},
  fetch:async(url,options)=>{
   const request=new URL(url);
   if(!options.method)return Response.json([{id:'one',updated_at:stamp,payload:{id:'one',title:'old'}}]);
   assert.equal(request.searchParams.get('id'),'eq.one');
   assert.equal(request.searchParams.get('updated_at'),'eq.'+stamp);
   assert.ok(['PATCH','DELETE'].includes(options.method));
   return Response.json([]);
  }
 });
 vm.runInContext(readFileSync(new URL('../public/cloud.js',import.meta.url),'utf8'),cloudContext);
 const cloud=cloudContext.window.MeldCloud;
 return (async()=>{
  await cloud.fetchProjects();
  await assert.rejects(cloud.upsertProjects([{id:'one',title:'stale'}]),/其他设备修改/);
  await assert.rejects(cloud.deleteProject('one'),/被修改或移除/);
 })();
});
