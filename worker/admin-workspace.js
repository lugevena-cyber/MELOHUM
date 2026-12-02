import {ApiError,bodyJSON,json} from './http.js';

const dayOf = time => new Date(time).toISOString().slice(0,10);

export async function trackApiUsage(env,feature,operation){
 const day=dayOf(Date.now());
 let failed=0,input=0,output=0,reports=0;
 const recordTokens=usage=>{
  const prompt=usage?.prompt_tokens,completion=usage?.completion_tokens;
  if(![prompt,completion].every(value=>Number.isSafeInteger(value)&&value>=0&&value<=100000000))return;
  input+=prompt;output+=completion;reports++;
 };
 try{
  const response=await operation(recordTokens);
  failed=Number(!response.ok);
  return response;
 }catch(error){
  failed=1;
  throw error;
 }finally{
  try{
   await env.DB.prepare(`INSERT INTO api_usage_daily(day,feature,requests,failures,input_tokens,output_tokens,token_reports)
     VALUES(?,?,1,?,?,?,?) ON CONFLICT(day,feature) DO UPDATE SET requests=requests+1,
     failures=failures+excluded.failures,input_tokens=input_tokens+excluded.input_tokens,
     output_tokens=output_tokens+excluded.output_tokens,token_reports=token_reports+excluded.token_reports`)
    .bind(day,feature,failed,input,output,reports).run();
  }catch{console.warn('Unable to record aggregate API usage');}
 }
}

export async function adminUsage(env){
 const now=Date.now(),today=dayOf(now),since=dayOf(now-6*86400000);
 const {results}=await env.DB.prepare('SELECT * FROM api_usage_daily WHERE day BETWEEN ? AND ? ORDER BY day DESC').bind(since,today).all();
 return json({today,since,rows:results});
}

async function unreadAnnouncements(env,userId){
 const {results}=await env.DB.prepare(`SELECT COUNT(*) AS unread FROM announcements a
  WHERE a.withdrawn_at IS NULL AND NOT EXISTS (
   SELECT 1 FROM announcement_reads r WHERE r.user_id=? AND r.announcement_id=a.id)`).bind(userId).all();
 return Number(results[0]?.unread||0);
}

export async function inboxRoute(request,env,user,operation,id){
 if(request.method==='GET'&&operation==='unread')return json({unread:await unreadAnnouncements(env,user.id)});
 if(request.method==='GET'&&!operation){
  const {results}=await env.DB.prepare(`SELECT a.id,a.title,a.body,a.published_at,r.announcement_id IS NULL AS unread
   FROM announcements a LEFT JOIN announcement_reads r ON r.announcement_id=a.id AND r.user_id=?
   WHERE a.withdrawn_at IS NULL AND r.deleted_at IS NULL ORDER BY unread DESC,a.id DESC LIMIT 50`).bind(user.id).all();
  return json({announcements:results});
 }
 if(request.method==='POST'&&operation==='read'){
  await env.DB.prepare(`INSERT OR IGNORE INTO announcement_reads(user_id,announcement_id)
   SELECT ?,id FROM announcements WHERE id=? AND withdrawn_at IS NULL`).bind(user.id,Number(id)).run();
  return json({unread:await unreadAnnouncements(env,user.id)});
 }
 if(request.method==='DELETE'&&operation==='delete'){
  await env.DB.prepare(`INSERT INTO announcement_reads(user_id,announcement_id,deleted_at)
   SELECT ?,id,? FROM announcements WHERE id=? AND withdrawn_at IS NULL
   ON CONFLICT(user_id,announcement_id) DO UPDATE SET deleted_at=COALESCE(announcement_reads.deleted_at,excluded.deleted_at)`)
   .bind(user.id,Date.now(),Number(id)).run();
  return json({unread:await unreadAnnouncements(env,user.id)});
 }
 throw new ApiError(405,'不支持此操作');
}

export async function announcementRoute(request,env,{admin=false,id=null}={}){
 if(request.method==='GET'&&!id){
  const {results}=await env.DB.prepare(`SELECT id,title,body,published_at,withdrawn_at FROM announcements
    ${admin?'':'WHERE withdrawn_at IS NULL'} ORDER BY id DESC LIMIT 50`).all();
  return json({announcements:results});
 }
 if(admin&&request.method==='POST'&&!id){
  const data=await bodyJSON(request,32768);
  const title=typeof data?.title==='string'?data.title.trim():'',body=typeof data?.body==='string'?data.body.trim():'';
  if(!title||title.length>100||!body||body.length>4000)throw new ApiError(400,'请填写标题（最多 100 字）和正文（最多 4000 字）');
  await env.DB.prepare('INSERT INTO announcements(title,body,published_at) VALUES(?,?,?)').bind(title,body,Date.now()).run();
  return json({published:true},201);
 }
 if(admin&&request.method==='DELETE'&&id){
  const {meta}=await env.DB.prepare('UPDATE announcements SET withdrawn_at=? WHERE id=? AND withdrawn_at IS NULL')
   .bind(Date.now(),Number(id)).run();
  if(!meta.changes)throw new ApiError(404,'公告已撤回或不存在');
  return json({withdrawn:true});
 }
 throw new ApiError(405,'不支持此操作');
}
