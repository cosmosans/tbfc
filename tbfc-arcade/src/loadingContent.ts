export type LoadingImage = {id:string;name:string;file:string;enabled:boolean};
export type LoadingTip = {id:string;text:string;enabled:boolean};
export type LoadingContent = {version:1;images:LoadingImage[];tips:LoadingTip[]};
export const loadingImageUrl=(file:string)=>`${import.meta.env.BASE_URL}arcade-loading/${encodeURIComponent(file)}`;
export const RECENT_TIP_LIMIT=10;
export function chooseLoadingContent(content:LoadingContent, random= Math.random,recentTips:readonly string[]=[]){
 const pick=<T extends {enabled:boolean}>(items:T[])=>{const active=items.filter(item=>item.enabled);return active[Math.min(active.length-1,Math.floor(random()*active.length))]};
 const active=content.tips.filter(tip=>tip.enabled);
 const activeIds=new Set(active.map(tip=>tip.id));
 const count=Math.min(RECENT_TIP_LIMIT,Math.max(0,active.length-1));
 const recent=recentTips.filter(id=>activeIds.has(id));
 const excluded=new Set(count?recent.slice(-count):[]);
 return {image:pick(content.images),tip:pick(active.filter(tip=>!excluded.has(tip.id)))};
}
