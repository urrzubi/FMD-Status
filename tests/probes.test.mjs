import test from 'node:test';import assert from 'node:assert/strict';import {inspectChatbase,probe} from '../src/probes.mjs';
const cfg={id:'demo',name:'Demo',url:'https://example.invalid/health',method:'GET'};
test('HTTP, INI, timeouts and missing configuration',async()=>{
 assert.equal((await probe({...cfg,url:null},()=>{throw Error('must not fetch')})).status,'unknown');assert.equal((await probe({...cfg,url:'http://example.invalid'})).status,'unknown');
 assert.equal((await probe(cfg,async()=>new Response('OK'))).status,'up');assert.equal((await probe(cfg,async()=>new Response('error',{status:503}))).code,'HTTP_503');
 assert.equal((await probe({...cfg,kind:'ini'},async()=>new Response('[VERSION]\nMED=123'))).status,'up');assert.equal((await probe({...cfg,kind:'ini'},async()=>new Response('<html>'))).code,'INVALID_INI');
 assert.equal((await probe(cfg,async()=>{throw new DOMException('timeout','TimeoutError')})).code,'TIMEOUT');
});
test('chatbase recursively checks all three components, degradation distinguished',()=>{
 const data={components:[{name:'API',status:'OPERATIONAL',children:[{name:'AI Agents',status:'DEGRADEDPERFORMANCE'},{name:'OpenAI API',status:'OPERATIONAL'}]}]};assert.deepEqual(inspectChatbase(data),['degraded','PROVIDER_DEGRADED']);data.components[0].children[0].status='MAJOROUTAGE';assert.deepEqual(inspectChatbase(data),['down','PROVIDER_FAILURE']);assert.deepEqual(inspectChatbase({components:[]}),['unknown','COMPONENT_MISSING']);
});
