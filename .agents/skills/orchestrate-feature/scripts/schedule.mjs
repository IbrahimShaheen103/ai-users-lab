import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { validate } from './validate.mjs'
import { budgetState } from './efficiency.mjs'
import assert from 'node:assert/strict'
import path from 'node:path'
const canonical = x=>path.resolve(x.replaceAll('\\','/')).toLowerCase()
const overlap = (a,b)=>a.task===b.task || a.branch.toLowerCase()===b.branch.toLowerCase() ||
  canonical(a.worktree)===canonical(b.worktree) || a.owned.some(x=>b.owned.some(y=>canonical(x)===canonical(y)))
export function schedule({role,active,candidates,done}) {
  assert(role==='orchestrator' && active.length<=3 && Array.isArray(done))
  const busy=[...active]
  return candidates.map(c=>{
    const b=c.brief
    validate(b)
    const task=b.task
    if(done.includes(task)) return {task,state:'completed'}
    if(b.dependencies.some(d=>!done.includes(d))) return {task,state:'blocked'}
    if(busy.some(w=>overlap(w,b))) return {task,state:'reserved'}
    if(b.remaining===0 || !c.approved || c.observed!==c.approved || c.head!==b.revision ||
       !['trusted','authenticated','available','bounded','clean','authorized'].every(k=>c[k]===true))
      return {task,state:'paused'}
    const budget = budgetState(c.budget)
    if(budget !== 'ready') return {task,state:budget}
    if(busy.length>=3) return {task,state:'queued'}
    busy.push(b)
    return {task,state:'dispatch'}
  })
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(schedule(JSON.parse(readFileSync(process.argv[2],'utf8')))))
