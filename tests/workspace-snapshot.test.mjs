import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {workspaceSnapshot} from '../worker/workspace-snapshot.js';

const token = 'a'.repeat(64);
const authorization = () => ({MELOHUM_MIGRATION_ENABLED:'true',MELOHUM_MIGRATION_TOKEN:token,MELOHUM_MIGRATION_UNTIL:String(Date.now()+60000)});
const request = (key=token) => new Request('https://example.test/api/internal/migration-snapshot',{
 method:'POST',headers:{Authorization:'Bearer '+key},
});

test('workspace snapshot is disabled until configured and requires the migration token',async()=>{
 await assert.rejects(workspaceSnapshot(request(),{}),{status:404});
 await assert.rejects(workspaceSnapshot(request(),{...authorization(),MELOHUM_MIGRATION_UNTIL:'1'}),{status:404});
 await assert.rejects(workspaceSnapshot(request('b'.repeat(64)),authorization()),{status:401});
});

test('snapshot reads all tables in one batch and preserves workspace payload and tombstones',async t=>{
 const db = new DatabaseSync(':memory:');
 t.after(()=>db.close());
 const directory = new URL('../drizzle/',import.meta.url);
 for(const file of readdirSync(directory).filter(name=>name.endsWith('.sql')).sort()){
  db.exec(readFileSync(new URL(file,directory),'utf8'));
 }
 db.prepare('INSERT INTO documents VALUES (?,?,?,?,?,?,?)').run('owner','projects','first','{"name":"旋律"}',7,0,1796214000123);
 db.prepare('INSERT INTO documents VALUES (?,?,?,?,?,?,?)').run('owner','projects','removed',null,9,1,1796214000124);
 let batches = 0;
 const env = {...authorization(),DB:{
  prepare:statement=>db.prepare(statement),
  batch(statements){
   batches++;
   return statements.map(statement=>({results:statement.all()}));
  },
 }};
 const response = await workspaceSnapshot(request(),env);
 assert.equal(response.headers.get('Cache-Control'),'private, no-store');
 const result = await response.json();
 assert.equal(batches,1);
 assert.equal(Object.keys(result.tables).length,10);
 assert.deepEqual(result.tables.documents.rows,[
  ['owner','projects','first','{"name":"旋律"}',7,0,1796214000123],
  ['owner','projects','removed',null,9,1,1796214000124],
 ]);
});
