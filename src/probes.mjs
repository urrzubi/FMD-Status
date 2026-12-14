export function inspectChatbase(data){
  const flatten=xs=>Array.isArray(xs)?xs.flatMap(x=>[x,...flatten(x.children)]):[];
  const all=flatten(data.components);
  const wanted=['API','AI Agents','OpenAI API'];
  const states=wanted.map(n=>all.find(c=>c.name?.trim()===n)?.status);
  if(states.some(s=>!s))return ['unknown','COMPONENT_MISSING'];
  if(states.some(s=>!['OPERATIONAL','DEGRADEDPERFORMANCE'].includes(s)))return ['down','PROVIDER_FAILURE'];
  return states.includes('DEGRADEDPERFORMANCE')?['degraded','PROVIDER_DEGRADED']:['up','OK'];
}
async function readSmall(response,max=262144){
  const reader=response.body.getReader();const parts=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max)throw Error('Response too large');parts.push(Buffer.from(value));}return Buffer.concat(parts).toString('utf8');}
  finally{await reader.cancel().catch(()=>{});}
}
export async function probe(s,fetcher=fetch){
  const start=Date.now();const finish=(status,code,measured=true)=>({id:s.id,name:s.name,status,code,at:new Date().toISOString(),ms:measured?Date.now()-start:null});
  if(!s.url)return finish('unknown','NOT_CONFIGURED',false);
  let url;try{url=new URL(s.url);}catch{return finish('unknown','INVALID_CONFIG',false);}
  if(url.protocol!=='https:'||url.username||url.password||!['GET','HEAD'].includes(s.method))return finish('unknown','INVALID_CONFIG',false);
  try{
    const r=await fetcher(url,{method:s.method,redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'FMD-Status-Monitor/1.0','Cache-Control':'no-cache'}});
    if(!r.ok){await r.body?.cancel();return finish('down',`HTTP_${r.status}`);}
    if(s.kind==='chatbase'){let data;try{data=JSON.parse(await readSmall(r));}catch{return finish('unknown','INVALID_PROVIDER_RESPONSE');}return finish(...inspectChatbase(data));}
    if(s.kind==='ini'){let text;try{text=await readSmall(r);}catch{return finish('down','INVALID_INI');}if(!/^\s*\[VERSION\]/im.test(text))return finish('down','INVALID_INI');}
    else await r.body?.cancel();
    return finish('up','OK');
  }catch(e){return finish('down',e.name==='TimeoutError'||e.name==='AbortError'?'TIMEOUT':'NETWORK_ERROR');}
}
