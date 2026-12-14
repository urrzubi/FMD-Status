import test from 'node:test';import assert from 'node:assert/strict';import {updateState} from '../src/state.mjs';import {syncIssues,github} from '../src/github.mjs';
const at=i=>`2026-12-14T10:${String(i).padStart(2,'0')}:00.000Z`;
const o=(status,i,extra={})=>({id:'demo',status,at:at(i),ms:15,code:status==='down'?'HTTP_503':'OK',...extra});
test('one outage, unknown does not close, recovery, new outage, sample counts',()=>{
 let s=null;for(const x of [o('up',0),o('down',5),o('down',10),o('unknown',15),o('up',20),o('degraded',25)])s=updateState(s,[x],x.at);
 const a=s.services.demo;assert.equal(a.incidents.length,2);assert.equal(a.incidents[0].startedAt,at(5));assert.equal(a.incidents[0].recoveredAt,at(20));assert.equal(a.incidents[1].recoveredAt,null);assert.deepEqual(a.days['2026-12-14'],{up:2,down:2,degraded:1,unknown:1,latencyTotal:90,latencyCount:6});
 s=updateState(s,[o('up',20)],at(30));assert.equal(s.services.demo.latest.status,'degraded');
});
test('unknown-only is not an incident; no arbitrary public content',()=>{
 const s=updateState(null,[o('unknown',0,{code:'token=private',secret:'should not persist'})],at(0));assert.equal(s.services.demo.latest.code,null);assert.equal(s.services.demo.incidents.length,0);assert.ok(!JSON.stringify(s).includes('private'));assert.ok(!JSON.stringify(s).includes('should not persist'));
});
test('daily history capped at 365 days; incidents retained',()=>{
 const first={...o('down',0),at:'2024-01-01T00:00:00Z'};let s=updateState(null,[first],first.at);s=updateState(s,[o('up',0)],at(0));assert.equal(s.services.demo.days['2024-01-01'],undefined);assert.equal(s.services.demo.incidents[0].startedAt,first.at);
});
test('issue opens once, changes error, ignores unknown and closes on recovery',async()=>{
 const issues=[];const calls=[];const api={request:async(path,method='GET',body)=>{calls.push({path,method,body});if(method==='GET')return issues.filter(i=>i.state==='open');if(path==='/issues'&&method==='POST'){issues.push({...body,number:1,state:'open'});return issues[0];}if(method==='PATCH')Object.assign(issues[0],body);return{};}};
 await syncIssues(api,[o('down',5)],'health');await syncIssues(api,[o('down',10)],'health');await syncIssues(api,[o('unknown',15)],'health');await syncIssues(api,[o('down',20,{code:'TIMEOUT'})],'health');await syncIssues(api,[o('up',25)],'health');assert.equal(issues.length,1);assert.equal(issues[0].state,'closed');assert.equal(calls.filter(c=>c.path.endsWith('/comments')).length,2);assert.match(calls.filter(c=>c.path.endsWith('/comments')).at(-1).body.body,/20 min/);
});
test('contents API retries optimistic write conflicts and uses newest sha',async()=>{
 const original=globalThis.fetch;let gets=0,puts=0;try{globalThis.fetch=async(url,opt)=>{if(opt.method==='GET'){gets++;return new Response(JSON.stringify({sha:`sha${gets}`,encoding:'base64',content:Buffer.from(JSON.stringify({n:gets})).toString('base64')}),{status:200});}puts++;const b=JSON.parse(opt.body);assert.equal(b.sha,`sha${gets}`);if(puts===1)return new Response('{}',{status:409});assert.equal(JSON.parse(Buffer.from(b.content,'base64')).n,3);return new Response('{}',{status:200});};await github('test-token','owner/repo').updateFile('data/demo.json',s=>({n:s.n+1}));assert.equal(puts,2);}finally{globalThis.fetch=original;}
});
