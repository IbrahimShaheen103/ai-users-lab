import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { writeReports } from './scorecards/score.mjs'

const id = process.argv[2]
assert(['solo', 'multi'].includes(id))
const sha = execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim()
const runId = 'dry-' + id + '-' + sha.slice(0,12)
const attempt = {runId, startingRevision:sha, revisionId:sha, status:'not_run'}
const result = await writeReports({workflows:[{id,attempts:[attempt]}]}, {
  source: 'Synthetic baseline check only', outDir: 'coverage/' + runId,
})
const report = JSON.parse(await readFile(result.jsonPath,'utf8'))
const markdown = await readFile(result.markdownPath,'utf8')
assert.equal(report.decision.winner,null)
assert.equal(report.workflows[0].attempts[0].runId,runId)
assert(markdown.includes(runId) && markdown.includes(sha))
console.log(runId,sha,result.jsonPath,result.markdownPath)
