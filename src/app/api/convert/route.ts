import { NextRequest, NextResponse } from 'next/server';
import { combineDocuments, ConversionError } from '@/lib/conversion';
import { exportDocument } from '@/lib/conversion/export';
import { isOutputFormat, OUTPUTS } from '@/lib/outputs';
import { MAX_TOTAL_SIZE, validateFiles } from '@/lib/formats';
export const runtime = 'nodejs';
export const maxDuration = 300;
let activeJobs = 0;
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && ![`http://${request.headers.get('host')}`, `https://${request.headers.get('host')}`].includes(origin)) return NextResponse.json({error:'This request is not allowed.'},{status:403});
  if (Number(request.headers.get('content-length')) > MAX_TOTAL_SIZE + 1024 * 1024) return NextResponse.json({error:'Upload exceeds 100 MB.'},{status:413});
  if (activeJobs >= 2) return NextResponse.json({error:'Folio is processing other documents. Please try again in a moment.'},{status:503});
  activeJobs++;
  let streamed=false;
  try {
    const form = await request.formData();
    const files = form.getAll('files').filter((item): item is File => item instanceof File);
    const problem = validateFiles(files);
    if (problem) return NextResponse.json({error:problem},{status:400});
    const format=form.get('format')||'pdf';
    if(!isOutputFormat(format))return NextResponse.json({error:'Choose a supported output format.'},{status:400});
    const mime=OUTPUTS[format].mime;
    const name = String(form.get('filename') || 'combined').replace(/\.(pdf|docx|txt|md|html)$/i,'').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,100) || 'combined';
    if(request.headers.get('accept') === 'application/x-folio-stream') {
      const encoder=new TextEncoder();
      const stream=new ReadableStream<Uint8Array>({
        async start(controller) {
          const send=(event:unknown)=>controller.enqueue(encoder.encode(JSON.stringify(event)+'\n'));
          try {
            const {bytes,pages}=await combineDocuments(files,progress=>{
              if(request.signal.aborted)throw new Error('Request cancelled');
              send({type:'progress',...progress});
            });
            const output=await exportDocument(bytes,format);
            send({type:'result',name:`${name}.${format}`,mime,pages,size:output.length});
            controller.enqueue(output);
            controller.close();
          } catch(err) {
            if(!request.signal.aborted){
              try {send({type:'error',error:err instanceof ConversionError?err.message:'Conversion interrupted. Please try again.'});controller.close();}catch{}
            }
          } finally {activeJobs--;}
        }
      });
      // The stream owns the concurrency slot until conversion has finished.
      streamed=true;
      return new NextResponse(stream,{headers:{'Content-Type':'application/x-folio-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no','X-Content-Type-Options':'nosniff'}});
    }
    const {bytes,pages} = await combineDocuments(files);
    const output=await exportDocument(bytes,format);
    return new NextResponse(Buffer.from(output),{headers:{'Content-Type':mime,'Content-Disposition':`attachment; filename="${name}.${format}"`,'X-PDF-Pages':String(pages),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  } catch (err) {
    return NextResponse.json({error:err instanceof ConversionError ? err.message : 'The upload could not be read. Please select your files and try again.'},{status:422});
  } finally { if(!streamed)activeJobs--; }
}
