import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validate } from './validate.mjs'
const source = readFileSync(new URL('../references/handoffs.md',import.meta.url),'utf8')
const [b,h] = [...source.matchAll(/```json\s+([\s\S]*?)```/g)].map(m=>JSON.parse(m[1]))
test('honest partial handoff',()=>validate(b,h))
test('reject a full pass based on a stand-in',()=>{
  assert.throws(()=>validate(b,{...h,status:'completed',results:{R1:{...h.results.R1,status:'passed'}}}),/substitute/)
})
test('accept complete evidence and reject changed scope',()=>{
  const done={...h,status:'completed',gaps:[],results:{R1:{...h.results.R1,status:'passed',substitute:false,evidence:['actual report rejected, exit 0']}}}
  validate(b,done)
  assert.throws(()=>validate(b,{...done,changes:['secret']}))
})
