import { save,decide } from './recovery.mjs'
import { mkdtempSync,readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
const s={run:'exercise',objective:'test',integration:'codex/int',task:'T',owner:'test',state:'recovering',
  branch:'codex/demo',worktree:'demo',revision:'base',completed:'first edit',remaining:'check',next:'inspect',event:'interruption',
  dependencies:[],diff:['pending'],evidence:[],blockers:[],pending:[],approvals:['check'],corrections:[]}
const live={running:false,head:'base',inspected:true,dependenciesReady:true,authorized:true}
test('restart preserves partial work, decisions and completed tasks',()=>{
  const file=save(mkdtempSync(join(tmpdir(),'checkpoint-')),{...s,pending:['dependency']})
  const checkpoint=JSON.parse(readFileSync(file))
  assert.equal(decide(checkpoint,live),'blocked')
  assert.equal(decide(s,{...live,partial:true}),'reconcile')
  assert.equal(decide({...s,state:'completed'},{...live,verified:true}),'skip')
  assert.equal(decide(s,{...live,running:true}),'wait')
})
test('worker correction and exhaustion survive reassignment',()=>{
  const f={...s,state:'failed'}
  const ready={...live,hypothesis:'bad path'}
  assert.equal(decide(f,ready),'correct')
  assert.equal(decide({...f,owner:'new',corrections:['a','b']},ready),'blocked')
})
test('dependency permission, authentication and transient failures',()=>{
  assert.equal(decide({...s,pending:['new package']},live),'blocked')
  assert.equal(decide({...s,failure:'authentication'},live),'blocked')
  for(const n of [0,1]) assert.equal(decide({...s,failure:'network',networkRetries:n},{...live,delayElapsed:true}),n?'blocked':'retry-network')
})

test('pending approvals take priority over a matching completion',()=>{
  assert.equal(decide({...s,state:'completed',pending:['approval']},{...live,verified:true}),'blocked')
})
test('interruption cannot reset a correction limit',()=>{
  const record={...s,corrections:['a','b']}
  assert.equal(decide(record,{...live,hypothesis:'retry'}),'blocked')
  const extended={...record,extension:{limit:3,approval:'decision-1'}}
  assert.equal(decide(extended,live),'blocked')
  assert.equal(decide(extended,{...live,hypothesis:'retry',extensionApproval:'decision-1'}),'correct')
})
