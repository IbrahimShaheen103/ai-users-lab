import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
export function save(dir,s) {
  for (const k of 'run objective integration task owner state branch worktree revision completed remaining next event'.split(' '))
    assert(typeof s[k]==='string' && s[k].trim(),k)
  for (const k of ['dependencies','diff','evidence','blockers','pending','approvals','corrections']) assert(Array.isArray(s[k]),k)
  const limit=s.extension?.limit??2
  assert(Number.isInteger(limit) && limit>=2 && (limit===2 || s.extension.approval))
  const left=limit-s.corrections.length
  assert(left>=0)
  mkdirSync(dir,{recursive:true})
  const id=Date.now()+'-'+randomUUID()
  const file=join(dir,id+'.json')
  writeFileSync(file+'.tmp',JSON.stringify({...s,id,left},null,2),{flag:'wx',mode:0o600})
  renameSync(file+'.tmp',file)
  return file
}
export function decide(s,live) {
  if(live.running!==false) return 'wait'
  if(live.head!==s.revision || live.inspected!==true || live.dependenciesReady!==true ||
     live.authorized!==true || s.pending.length || s.blockers.length ||
     ['authentication','conflict'].includes(s.failure)) return 'blocked'
  const limit=s.extension?.limit??2
  if(!Number.isInteger(limit) || limit<2 || (s.extension &&
    (!s.extension.approval || live.extensionApproval!==s.extension.approval))) return 'blocked'
  if(s.state==='completed' && live.verified===true && !live.partial) return 'skip'
  if(s.state==='completed' || s.state==='verifying') return 'reconcile'
  if(s.corrections.length>=limit) return 'blocked'
  if(live.partial) return 'reconcile'
  if(s.failure==='network') return s.networkRetries===0 && live.delayElapsed ? 'retry-network':'blocked'
  if(s.state==='failed' || s.failure==='verification' || s.corrections.length>0)
    return live.hypothesis ? 'correct' : 'blocked'
  return 'ready'
}
