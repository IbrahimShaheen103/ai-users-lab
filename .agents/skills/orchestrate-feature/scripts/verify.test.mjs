import { test } from 'node:test'
import assert from 'node:assert/strict'
import { verify } from './verify.mjs'
const revision='a'.repeat(40)
const passed = {revision,status:'passed',evidence:'exercise.log'}
const report={revision,authorized:true,blockers:[],criteria:{R:passed},
  gates:{lint:passed,types:passed,node:passed,build:passed,playwright:passed},
  review:{reviewer:'separate reviewer',independent:true,standards:passed,spec:passed}}
test('failed, missing, substituted or stale evidence prevents acceptance',()=>{
  for (const change of [{status:'failed'},{status:'skipped'},{evidence:''},{substitute:true},{revision:'old'}]){
    const gates={...report.gates,node:{...passed,...change}}
    assert.equal(verify(revision,['R'],{...report,gates}).state,'blocked')
  }
  assert.equal(verify(revision,['R','missing'],report).state,'blocked')
  assert.equal(verify(revision,['R'],{...report,review:null}).state,'blocked')
})
test('successful draft still requires explicit approval',()=>{
  assert.deepEqual(verify(revision,['R'],report),{revision,blockers:[],state:'draft-awaiting-human',merge:false})
})
