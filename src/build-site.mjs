import fs from 'node:fs/promises';
const health=JSON.parse(await fs.readFile('config/health-services.json','utf8')).map(({id,name,group,note})=>({id,name,group,note}));
const functional=JSON.parse(await fs.readFile('config/functional-services.json','utf8'));
if(!/^[\w.-]+\/[\w.-]+$/.test(process.env.REPO||''))throw Error('Invalid REPO');
await fs.writeFile('docs/site-config.js',`window.FMD_CONFIG=${JSON.stringify({repo:process.env.REPO,branch:process.env.BRANCH||'main',health,functional})};\n`);
