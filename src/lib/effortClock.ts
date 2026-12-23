export type EffortState={elapsedMs:number;startedAt:number|null;stopped:boolean}
export const emptyEffort=():EffortState=>({elapsedMs:0,startedAt:null,stopped:false})
export const elapsedEffort=(s:EffortState,now:number)=>s.elapsedMs+(s.startedAt==null?0:Math.max(0,now-s.startedAt))
export const resumeEffort=(s:EffortState,now:number):EffortState=>s.stopped?s:{...s,startedAt:s.startedAt??now}
export const pauseEffort=(s:EffortState,now:number):EffortState=>({...s,elapsedMs:elapsedEffort(s,now),startedAt:null})
export const stopEffort=(s:EffortState,now:number):EffortState=>({...pauseEffort(s,now),stopped:true})
export const effortSeconds=(s:EffortState,now:number)=>Math.floor(elapsedEffort(s,now)/1000)
export const bilateralSeconds=(first:number|null,second:number)=>first!=null && first>0 ? Math.min(first,second) : second
const clocks=new Map<string,EffortState>()
const firstSides=new Map<string,number>()
export const effortState=(key:string)=>clocks.get(key)??emptyEffort()
export const saveEffortState=(key:string,state:EffortState)=>clocks.set(key,state)
export const clearEffortState=(key:string)=>clocks.delete(key)
export const effortKey=(session:string,exercise:string,row:string,side:'single'|'first'|'second')=>`${session}:${exercise}:${row}:${side}`
export const effortInProgress=(s:EffortState)=>!s.stopped && (s.startedAt!=null || s.elapsedMs>0)
export const rememberEffortFirst=(key:string,seconds:number)=>firstSides.set(key,seconds)
export const firstEffortSeconds=(key:string)=>firstSides.get(key)??null
export const forgetEffortFirst=(key:string)=>firstSides.delete(key)
