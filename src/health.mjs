import fs from 'node:fs/promises';
import {probe} from './probes.mjs';
import {github,syncIssues} from './github.mjs';
import {updateState} from './state.mjs';
const config=JSON.parse(await fs.readFile(new URL('../config/health-services.json',import.meta.url),'utf8'));
// Deliberate opt-in before real HTTP traffic, including first installation.
if(process.env.ENABLE_HEALTH!=='true'){console.log('Monitor desactivado; configure ENABLE_HEALTH=true');process.exit(0);}
const results=await Promise.all(config.map(s=>probe(s)));
for(const r of results)console.log(`${r.id}: ${r.status} (${r.code})`);
const api=github(process.env.GITHUB_TOKEN,process.env.GITHUB_REPOSITORY);
const errors=[];
try{await api.updateFile('data/health.json',old=>updateState(old,results));}catch(e){errors.push(e.message);}
try{await syncIssues(api,results,'health');}catch(e){errors.push(e.message);}
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
