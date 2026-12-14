// Persist only allowlisted observations. Time is UTC, availability is sample-based.
export const STATES = ['up','down','degraded','unknown'];
export function updateState(previous, observations, now = new Date().toISOString()) {
  const state = structuredClone(previous || {version:1, updatedAt:null, services:{}});
  state.updatedAt = now;
  const cutoff=new Date(Date.parse(now)-364*86400000).toISOString().slice(0,10);
  for (const o of observations) {
    if (!/^[a-z0-9-]+$/.test(o.id) || !STATES.includes(o.status)) throw Error('Invalid observation');
    const s = state.services[o.id] ||= {latest:null,days:{},incidents:[]};
    const at = o.at || now;
    if (s.latest && Date.parse(s.latest.at) >= Date.parse(at)) continue;
    const day = at.slice(0,10);
    const d = s.days[day] ||= {up:0,down:0,degraded:0,unknown:0,latencyTotal:0,latencyCount:0};
    d[o.status]++;
    const ms = Number.isFinite(o.ms) && o.ms >= 0 ? Math.round(o.ms) : null;
    if (ms !== null) {d.latencyTotal += ms; d.latencyCount++;}
    const code = typeof o.code === 'string' && /^[A-Z0-9_]{1,60}$/.test(o.code) ? o.code : null;
    const opened = s.incidents.at(-1);
    if (o.status === 'down' || o.status === 'degraded') {
      if (!opened || opened.recoveredAt) s.incidents.push({startedAt:at,lastFailureAt:at,recoveredAt:null,initialStatus:o.status,lastStatus:o.status,code});
      else {opened.lastFailureAt=at;opened.lastStatus=o.status;opened.code=code;}
    } else if (o.status === 'up' && opened && !opened.recoveredAt) opened.recoveredAt=at;
    // Unknown never creates or resolves an outage.
    s.latest={at,status:o.status,ms,code};
  }
  for(const s of Object.values(state.services)) for(const day of Object.keys(s.days)) if(day<cutoff) delete s.days[day];
  return state;
}
