import {ApiError, bodyJSON, json} from './http.js';

const tables = {
 documents: ['owner','kind','id','payload','revision','deleted','updated_at'],
 email_users: ['id','email','password_hash','created_at','password_changed_at'],
 email_sessions: ['token_hash','user_id','expires_at','created_at'],
 email_challenges: ['email','purpose','challenge_id','code_hash','expires_at','attempts','consumed','sent_at'],
 auth_rate_limits: ['key','count','expires_at'],
 ai_service_config: ['config_id','ciphertext','iv','updated_at','updated_by'],
 social_sessions: ['token_hash','user_id','provider','subject','email','expires_at'],
 announcements: ['id','title','body','published_at','withdrawn_at'],
 api_usage_daily: ['day','feature','requests','failures','input_tokens','output_tokens','token_reports'],
 announcement_reads: ['user_id','announcement_id','deleted_at'],
};
function authorizeMigration(request,env) {
 const token = env.MELOHUM_MIGRATION_TOKEN;
 const expires = Number(env.MELOHUM_MIGRATION_UNTIL);
 const remaining = expires-Date.now();
 if (env.MELOHUM_MIGRATION_ENABLED !== 'true' || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) ||
     !Number.isSafeInteger(expires) || remaining <= 0 || remaining > 30*60*1000) {
  throw new ApiError(404,'接口不存在');
 }
 const supplied = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get('Authorization') || '')?.[1];
 if (!supplied) throw new ApiError(401,'迁移授权无效');
 let difference = 0;
 for (let index = 0; index < token.length; index++) difference |= token.charCodeAt(index) ^ supplied.charCodeAt(index);
 if (difference) throw new ApiError(401,'迁移授权无效');
 if (request.method !== 'POST') throw new ApiError(405,'不支持此操作');
}

export async function workspaceSnapshot(request, env) {
 authorizeMigration(request,env);
 const entries = Object.entries(tables);
 const budget = 8 * 1024 * 1024;
 const measured = entries.map(([table, columns]) =>
  `(SELECT COALESCE(SUM(length(CAST(json_array(${columns.join(',')}) AS BLOB)) + 4),0) FROM ${table})`);
 const total = `SELECT ${measured.join(' + ')} AS snapshot_bytes`;
 // The checks and reads share a single D1 batch transaction. Large snapshots must use a native D1 export.
 const statements = [env.DB.prepare(total),...entries.map(([table, columns])=>
  env.DB.prepare(`SELECT json_array(${columns.join(',')}) AS record FROM ${table} WHERE (${total}) <= ${budget}`)
 )];
 const [size, ...results] = await env.DB.batch(statements);
 if (size.results[0].snapshot_bytes > budget) throw new ApiError(413,'快照超过迁移接口容量，需要使用 D1 原生导出');
 return json({
  format:'melohum-d1-snapshot.v1',
  tables:Object.fromEntries(entries.map(([table, columns], index)=>[table,{
   columns, rows:results[index].results.map(row=>JSON.parse(row.record)),
  }])),
 });
}

export async function workspaceAudio(request,env) {
 authorizeMigration(request,env);
 const {owner, id} = await bodyJSON(request,2048) || {};
 if (typeof owner !== 'string' || !/^[\w.:-]{1,160}$/.test(owner) ||
     typeof id !== 'string' || !/^[\w.:-]{1,160}$/.test(id)) throw new ApiError(400,'无效的音频引用');
 const object = await env.BUCKET.get(`users/${encodeURIComponent(owner)}/audio/${id}`);
 if (!object) throw new ApiError(404,'音频对象不存在');
 const headers = {
  'Content-Type':object.httpMetadata?.contentType || 'application/octet-stream',
  'Content-Length':String(object.size),
  'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff',
 };
 if (object.customMetadata?.sha256) headers['X-Melohum-SHA256'] = object.customMetadata.sha256;
 return new Response(object.body,{headers});
}
