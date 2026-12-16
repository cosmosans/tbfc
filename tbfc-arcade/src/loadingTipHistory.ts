import {RECENT_TIP_LIMIT} from './loadingContent.ts';

const key='tbfc-loading-tip-history-v1';
let recent:string[]|undefined;
export function recentLoadingTips():readonly string[]{
 if(recent)return recent;
 try{
  const saved=JSON.parse(localStorage.getItem(key)??'[]');
  recent=Array.isArray(saved)?saved.filter((id:unknown):id is string=>typeof id==='string').slice(-RECENT_TIP_LIMIT):[];
 }catch{recent=[]}
 return recent!;
}
export function rememberLoadingTip(id:string){
 recent=[...recentLoadingTips().filter(previous=>previous!==id),id].slice(-RECENT_TIP_LIMIT);
 try{localStorage.setItem(key,JSON.stringify(recent))}catch{/* Keep in-memory history when storage is unavailable. */}
}
