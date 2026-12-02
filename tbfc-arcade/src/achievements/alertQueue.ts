/** Shared animation timing: entrance, four-second readable hold, then exit. */
export const alertTiming = {enter:900, hold:4000, exit:300} as const;
export function createAlertQueue<T>(view:{show:(item:T)=>void; leave:()=>void; remove:()=>void},
  clock:{set:(fn:()=>void,ms:number)=>unknown; clear:(id:unknown)=>void}={
    set:(fn,ms)=>setTimeout(fn,ms), clear:id=>clearTimeout(id as ReturnType<typeof setTimeout>),
  }) {
  const waiting:T[]=[];
  let active=false, timer:unknown;
  function next() {
    if(active || !waiting.length)return;
    active=true;view.show(waiting.shift()!);
    timer=clock.set(()=>{
      view.leave();
      timer=clock.set(()=>{view.remove();active=false;next();},alertTiming.exit);
    },alertTiming.enter + alertTiming.hold);
  }
  return {
    push(items:T[]){waiting.push(...items);next();},
    clear(){clock.clear(timer);waiting.length=0;active=false;view.remove();},
  };
}
