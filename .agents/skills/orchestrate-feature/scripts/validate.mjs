import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const text = x => typeof x === 'string' && x.trim().length > 0
const list = x => Array.isArray(x) && x.every(text)
export function validate(b, h) {
  for (const k of ['task','objective','branch','worktree','revision']) assert(text(b[k]), k)
  assert(/^[0-9a-f]{40}$/.test(b.revision))
  for (const k of ['owned','excluded','interfaces','checks','permissions']) assert(list(b[k]) && b[k].length,k)
  assert(list(b.dependencies) && Number.isInteger(b.remaining) && b.remaining >= 0 && b.remaining <= 2)
  const keys = Object.keys(b.requirements)
  assert(!Array.isArray(b.requirements) && keys.length && keys.every(k => text(k) && text(b.requirements[k])))
  if (h === undefined) return
  for (const k of ['task','branch','revision','remaining','dependencies','interfaces']) assert.deepEqual(h[k], b[k], k)
  for (const k of ['diff','behavior','next']) assert(text(h[k]), k)
  for (const k of ['changes','risks','gaps','decisions']) assert(list(h[k]), k)
  assert(h.changes.every(p => b.owned.includes(p)), 'outside assigned files')
  assert(['completed','partial','blocked'].includes(h.status))
  assert.deepEqual(Object.keys(h.results).sort(),keys.sort())
  for (const r of Object.values(h.results)) {
    assert(['passed','failed','unverified'].includes(r.status) && typeof r.substitute === 'boolean')
    assert(text(r.command) && list(r.evidence))
    if (r.substitute) assert(h.gaps.length && r.status !== 'passed', 'substitute alone cannot pass')
    if (r.status === 'passed') assert(r.evidence.length && b.checks.includes(r.command))
    if (h.status === 'completed') assert.equal(r.status,'passed')
  }
  if (h.status === 'completed') assert(!h.gaps.length && !h.decisions.length)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length,4,'expected brief and handoff')
  validate(...process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8'))))
}
