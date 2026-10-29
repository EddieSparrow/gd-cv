import { calculateComparison, type Inputs } from './comparison';
self.onmessage=(event:MessageEvent<{job:number;input:Inputs}>)=>{
 const {job,input}=event.data;
 try { self.postMessage({job,result:calculateComparison(input)}); }
 catch { self.postMessage({job,error:true}); }
};
