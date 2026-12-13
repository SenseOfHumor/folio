export type ConversionProgress = {
  completed: number;
  total: number;
  filename: string;
  phase: 'converting' | 'merging';
};
export type StreamEvent =
  | ({type:'progress'} & ConversionProgress)
  | {type:'result'; name:string; pages:number; size:number; mime?:string}
  | {type:'error'; error:string};

// Progress is newline-delimited JSON. A result line is followed by raw output bytes.
// Keeping the output binary avoids the memory and size overhead of base64 encoding.
export async function readConversionStream(response:Response,onProgress:(event:ConversionProgress)=>void) {
  if(!response.body) throw new Error('The conversion connection was interrupted. Please try again.');
  const reader=response.body.getReader();
  const decoder=new TextDecoder();
  let pending=new Uint8Array(0);
  let result:Extract<StreamEvent,{type:'result'}>|null=null;
  const chunks:Uint8Array<ArrayBuffer>[]=[];
  let received=0;
  try {
    while(true) {
      const {value,done}=await reader.read();
      if(done)break;
      if(result){chunks.push(new Uint8Array(value));received+=value.length;continue;}
      const joined=new Uint8Array(pending.length+value.length);
      joined.set(pending);joined.set(value,pending.length);pending=joined;
      let newline=pending.indexOf(10);
      while(newline!==-1&&!result) {
        const event=JSON.parse(decoder.decode(pending.slice(0,newline))) as StreamEvent;
        pending=pending.slice(newline+1);
        if(event.type==='error') throw new Error(event.error);
        if(event.type==='progress')onProgress(event);
        if(event.type==='result') {
          result=event;
          if(pending.length){chunks.push(pending);received+=pending.length;pending=new Uint8Array(0);}
        }
        newline=pending.indexOf(10);
      }
    }
    if(!result||received!==result.size)throw new Error('The download was interrupted. Please try again.');
    return {blob:new Blob(chunks,{type:result.mime||'application/pdf'}),name:result.name,pages:result.pages};
  } finally { await reader.cancel().catch(()=>{});reader.releaseLock(); }
}
