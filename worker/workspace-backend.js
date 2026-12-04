import {ApiError,limitedBody} from './http.js';

export function workspaceBackendEnabled(env) {
 return Boolean(env.MELOHUM_WORKSPACE_URL || env.MELOHUM_WORKSPACE_TOKEN);
}

export async function forwardWorkspace(request, env, owner, path) {
 let target;
 const token = env.MELOHUM_WORKSPACE_TOKEN;
 try {
  target = new URL(env.MELOHUM_WORKSPACE_URL);
  if (target.protocol !== 'https:' || target.username || target.password || target.search || target.hash ||
      !/^[a-f0-9]{64}$/.test(token ?? '')) throw new Error('configuration');
  target.pathname = target.pathname.replace(/\/$/, '') + path;
 } catch {
  throw new ApiError(503, '作品存储服务配置不完整');
 }
 const headers = {Authorization: 'Bearer '+token, 'X-Melohum-Owner': owner};
 const contentType = request.headers.get('Content-Type');
 if (contentType) headers['Content-Type'] = contentType;
 let result;
 const body = request.body ? await limitedBody(request,8*1024*1024) : undefined;
 try {
  result = await fetch(target.href, {
   method: request.method,
   headers,
   body,
   redirect: 'error',
   signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
  });
 } catch {
  throw new ApiError(503, '作品存储服务暂时无法连接');
 }
 if (result.status >= 500 || result.status === 401 || result.status === 403) {
  throw new ApiError(503, '作品存储服务暂时无法使用');
 }
 return new Response(result.body, {status:result.status,headers:{
  'Content-Type':'application/json; charset=utf-8',
  'Cache-Control':'private, no-store',
  'X-Content-Type-Options':'nosniff',
  Vary:'Cookie',
 }});
}
