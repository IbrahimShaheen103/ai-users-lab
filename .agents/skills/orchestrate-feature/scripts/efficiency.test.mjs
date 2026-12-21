import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {measure,measureDirectory,packet,strategy,budgetState} from './efficiency.mjs'
import {schedule} from './schedule.mjs'

const brief=JSON.parse(readFileSync(new URL('../references/handoffs.md',import.meta.url),'utf8').split('```json')[1].split('```')[0])
test('targeted recovery preserves contract, scope, permission and retry fields',()=>{
  const text=packet({brief,excerpts:['AC7'],failure:'500 after reload',logs:'unrelated'})
  assert.deepEqual(JSON.parse(text.split('\n')[0]),brief)
  assert.match(text,/AC7\n500 after reload/)
  assert.doesNotMatch(text,/unrelated/)
  assert.throws(()=>packet({brief,excerpts:[]}))
  assert.throws(()=>packet({brief:{...brief,owned:[]},excerpts:['AC7']}))
})
test('small, uncertain or expensive splits stay single and controlled assignments stay pinned',()=>{
  const plan={complexity:'complex',independent:3,savedMinutes:6,overheadMinutes:2}
  assert.equal(strategy(plan),'parallel')
  assert.equal(strategy({...plan,controlled:true}),'keep-approved-plan')
  for(const edit of [{independent:1},{complexity:'small'},{overheadMinutes:6},{savedMinutes:null}])
    assert.equal(strategy({...plan,...edit}),'single')
})
test('scheduler requires an up-to-date budget checkpoint and still checks authority',()=>{
  const candidate={brief,head:brief.revision,approved:'p',observed:'p',trusted:true,authenticated:true,available:true,bounded:true,clean:true,authorized:true}
  const state=(budget,authorized=true)=>schedule({role:'orchestrator',done:[],active:[],candidates:[{...candidate,budget,authorized}]})[0].state
  const budget={limit:100,used:80,checkpoint:{used:80,remainingEstimate:20}}
  assert.equal(state({...budget,used:79}),'dispatch')
  assert.equal(state({limit:100,used:80}),'checkpoint')
  assert.equal(state(budget),'dispatch')
  assert.equal(state(budget,false),'paused')
  assert.equal(state({...budget,used:81}),'checkpoint')
  assert.equal(state({...budget,checkpoint:{used:80,remainingEstimate:21}}),'paused')
  for(const used of [null,-1,100,101]) assert.equal(budgetState({limit:100,used}),'paused')
})
test('measure elapsed time and cached tokens once, preserve unknowns',()=>{
  const start={type:'turn.started'},end={type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:90,output_tokens:8}}
  const result={startedAt:'2026-01-01T00:00:00Z',finishedAt:'2026-01-01T00:00:02Z',model:'p',effort:'medium',status:'completed'}
  const m=measure([start,end,start,end],result)
  assert.equal(m.tokens,216)
  assert.equal(m.cached,180)
  assert.equal(m.ms,2000)
  for(const events of [[],[start],[start,end,start,{type:'turn.failed'}],[start,{...end,usage:{}}]])
    assert.equal(measure(events,result).tokens,null)
})
test('CLI measurement treats malformed relay events as unknown usage',()=>{
  const dir=mkdtempSync(join(tmpdir(),'efficiency-'))
  const script=fileURLToPath(new URL('./efficiency.mjs',import.meta.url))
  const result={startedAt:'2026-01-01T00:00:00Z',finishedAt:'2026-01-01T00:00:02Z',model:'p',effort:'medium',status:'completed'}
  const run=()=>JSON.parse(execFileSync(process.execPath,[script,'measure',dir],{encoding:'utf8'}))
  try {
    writeFileSync(join(dir,'result.json'),JSON.stringify(result))
    writeFileSync(join(dir,'events.jsonl'),JSON.stringify({type:'progress'})+'\n{"type":"turn.completed"')
    assert.equal(run().tokens,null)
    writeFileSync(join(dir,'events.jsonl'),JSON.stringify({type:'turn.started'})+'\n'+JSON.stringify({type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:90,output_tokens:8}}))
    assert.equal(measureDirectory(dir).tokens,108)
    rmSync(join(dir,'events.jsonl'))
    assert.equal(run().tokens,null)
  } finally {
    rmSync(dir,{recursive:true,force:true})
  }
})
