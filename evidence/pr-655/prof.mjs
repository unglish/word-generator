import fs from 'fs';
const dir = process.argv[2];
const f = fs.readdirSync(dir).filter(x => x.endsWith('.cpuprofile'))[0];
const p = JSON.parse(fs.readFileSync(dir + '/' + f));
const byId = new Map(p.nodes.map(n => [n.id, n]));
const dt = p.timeDeltas;
const counts = new Map();
p.samples.forEach((s, i) => counts.set(s, (counts.get(s) || 0) + (dt[i] || 0)));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
const total = [...counts.values()].reduce((a, b) => a + b, 0);
const selfBy = new Map(), totBy = new Map();
const key = n => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').slice(-2).join('/')}:${n.callFrame.lineNumber + 1}`;
for (const [id, t] of counts) {
  const n = byId.get(id);
  selfBy.set(key(n), (selfBy.get(key(n)) || 0) + t);
  const seen = new Set();
  let c = id;
  while (c !== undefined) {
    const k = key(byId.get(c));
    if (!seen.has(k)) { seen.add(k); totBy.set(k, (totBy.get(k) || 0) + t); }
    c = parent.get(c);
  }
}
const lim = Number(process.argv[3] ?? 60);
const show = (m, l) => [...m].sort((a, b) => b[1] - a[1]).slice(0, l).forEach(([k, t]) => console.log((100 * t / total).toFixed(1).padStart(5) + '% ' + k));
console.log('--- self'); show(selfBy, 35);
console.log('--- total'); show(totBy, lim);
