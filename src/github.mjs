export function github(token, repo) {
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo || '')) throw Error('GitHub token or repository not configured');
  const base=`https://api.github.com/repos/${repo}`;
  async function request(path, method='GET', body, accept='application/vnd.github+json') {
    const r=await fetch(base+path,{method,headers:{Authorization:`Bearer ${token}`,Accept:accept,'X-GitHub-Api-Version':'2022-11-28','User-Agent':'fmd-service-monitor','Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});
    if (!r.ok) {const e=Error(`GitHub API ${method}: HTTP ${r.status}`);e.status=r.status;throw e;}
    return r.status===204?null:accept.includes('raw')?r.text():r.json();
  }
  async function updateFile(path, transform) {
    for (let i=0;i<5;i++) {
      let file; try {file=await request(`/contents/${path}`,'GET',undefined,'application/vnd.github.object+json');} catch(e){if(e.status!==404)throw e;}
      const old=file?JSON.parse(file.encoding==='base64'?Buffer.from(file.content,'base64').toString('utf8'):await request(`/contents/${path}`,'GET',undefined,'application/vnd.github.raw+json')):null;
      const next=transform(old); const content=Buffer.from(JSON.stringify(next)).toString('base64');
      try {return await request(`/contents/${path}`,'PUT',{message:`monitor: update ${path}`,content,...(file?{sha:file.sha}:{})});}
      catch(e){if(![409,422].includes(e.status)||i===4)throw e; await new Promise(r=>setTimeout(r,500*(i+1)));}
    }
  }
  return {request,updateFile};
}
export async function syncIssues(api, observations, kind, details={}) {
  let all=[];
  for(let page=1;;page++){
    const batch=await api.request(`/issues?state=open&per_page=100&page=${page}`);all.push(...batch);if(batch.length<100)break;
  }
  for(const o of observations){
    const marker=`<!-- fmd-monitor:${kind}:${o.id} -->`;
    const signature=`<!-- fmd-code:${o.code} -->`;
    const issue=all.find(i=>!i.pull_request && i.body?.includes(marker));
    const info=details[o.id] || `Resultado: ${o.code || o.status}`;
    if(['down','degraded'].includes(o.status) && !issue){
      await api.request('/issues','POST',{title:`[${kind}] ${o.name || o.id}: ${o.status === 'down'?'Error':'Degradado'}`,body:`${marker}\n${signature}\nDetectado: ${o.at}\n\n${info}`});
    } else if(['down','degraded'].includes(o.status) && issue && !issue.body?.includes(signature)){
      await api.request(`/issues/${issue.number}/comments`,'POST',{body:`Cambio de error: ${o.at}\n\n${info}`});
      const body=issue.body.replace(/<!-- fmd-code:[A-Z0-9_]+ -->/,signature);
      await api.request(`/issues/${issue.number}`,'PATCH',{body:body.includes(signature)?body:body+'\n'+signature});
    } else if(o.status==='up' && issue){
      const match=issue.body?.match(/Detectado: ([^\n]+)/);const start=Date.parse(match?.[1]||issue.created_at);
      const mins=Math.max(0,Math.round((Date.parse(o.at)-start)/60000));
      await api.request(`/issues/${issue.number}/comments`,'POST',{body:`Recuperado: ${o.at}\nDuración observada: ${mins} min. No equivale al tiempo exacto de caída.`});
      await api.request(`/issues/${issue.number}`,'PATCH',{state:'closed',state_reason:'completed'});
    }
  }
}
