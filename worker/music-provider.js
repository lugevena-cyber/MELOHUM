import {ApiError} from './http.js';

export function requestMusicProvider(env, endpoint, options) {
 if (!env.MELOHUM_AI_GATEWAY_URL && !env.MELOHUM_AI_GATEWAY_TOKEN) {
  return fetch(endpoint,options);
 }
 let gateway;
 const token=env.MELOHUM_AI_GATEWAY_TOKEN;
 try {
  gateway=new URL(env.MELOHUM_AI_GATEWAY_URL);
  if(gateway.protocol!=='https:' || gateway.username || gateway.password || gateway.search || gateway.hash ||
     !/^[a-f0-9]{64}$/.test(token ?? '')) throw new Error('configuration');
 } catch {
  throw new ApiError(503,'AI 网关配置不完整');
 }
 return fetch(gateway.href,{
  ...options,redirect:'error',
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
 });
}
