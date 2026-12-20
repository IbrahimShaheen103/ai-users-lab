import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const proof = s => typeof s === 'string' && s.trim().length > 0
const gates = ['lint','types','node','build','playwright']
export function verify(sha, ids, report) {
  const blockers = []
  if (!/^[a-f0-9]{40}$/.test(sha) || report.revision !== sha) blockers.push('revision')
  if (!ids.length || !ids.every(proof)) blockers.push('requirements')
  for (const [group,names] of [['gates',gates],['criteria',ids],['review',['standards','spec']]]) {
    for (const key of names) {
      const r=report[group]?.[key]
      if (r?.revision!==sha || r?.status!=='passed' || !proof(r?.evidence) || r?.substitute)
        blockers.push(group+'.'+key)
    }
  }
  if (report.review?.independent!==true || !proof(report.review?.reviewer)) blockers.push('fresh review')
  if (report.authorized!==true || !Array.isArray(report.blockers) || report.blockers.length) blockers.push('unresolved')
  return {revision:sha,blockers,state:blockers.length?'blocked':'draft-awaiting-human',merge:false}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [, ,sha,ids,file]=process.argv
  const result=verify(sha,ids.split(','),JSON.parse(readFileSync(file,'utf8')))
  console.log(JSON.stringify(result))
  if(result.blockers.length) process.exitCode=1
}
