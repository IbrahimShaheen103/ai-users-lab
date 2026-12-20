import { schedule } from './schedule.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
const b=JSON.parse(readFileSync(new URL('../references/handoffs.md',import.meta.url),'utf8').split('```json')[1].split('```')[0])
const candidate=task=>({brief:{...b,task,owned:[task+'.mjs'],branch:'codex/'+task,worktree:'/tmp/'+task},head:b.revision,
  approved:'controlled',observed:'controlled',trusted:true,authenticated:true,available:true,bounded:true,clean:true,authorized:true})
const run=(candidates,role='orchestrator')=>schedule({role,active:[],candidates,done:[]}).map(x=>x.state)
test('valid plan, dependency, collision and fourth slot',()=>{
  const tasks=['a','b','c','d','e','f'].map(candidate)
  tasks[1].brief.dependencies=['missing']
  tasks[2].brief.owned=['A.mjs']
  assert.deepEqual(run(tasks),['dispatch','blocked','reserved','dispatch','dispatch','queued'])
})
test('no recursive scheduling or missing objective',()=>{
  assert.throws(()=>run([], 'worker'))
  assert.throws(()=>run([{...candidate('a'),brief:{}}]))
})
test('unavailable CLI or unauthorized switch pauses only affected work',()=>{
  assert.deepEqual(run([{...candidate('x'),available:false},{...candidate('y'),observed:'changed'},candidate('z')]),['paused','paused','dispatch'])
})

test('exhausted task cannot dispatch',()=>{
  const x=candidate('a')
  x.brief.remaining=0
  assert.deepEqual(run([x]),['paused'])
})
