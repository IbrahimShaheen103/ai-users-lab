import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { validate } from './validate.mjs'

const count = v => Number.isSafeInteger(v) && v >= 0

// Never infer a zero from a missing usage event, including on interrupted turns.
export function measure(events, {startedAt, finishedAt, model, effort, status}) {
  const usage = events.filter(e => e.type === 'turn.completed').map(e => e.usage)
  const sum = key => usage.reduce((n,u) => n + u[key],0)
  const complete = usage.length > 0 && usage.length === events.filter(e=>e.type==='turn.started').length &&
    !events.some(e=>e.type==='turn.failed') && usage.every(u=>count(u?.input_tokens) &&
      count(u.output_tokens) && count(u.cached_input_tokens) && u.cached_input_tokens <= u.input_tokens)
  const ms = Date.parse(finishedAt) - Date.parse(startedAt)
  return {model, effort, status, ms:ms>=0 ? ms : null,
    input:complete ? sum('input_tokens') : null,
    cached:complete ? sum('cached_input_tokens') : null,
    output:complete ? sum('output_tokens') : null,
    tokens:complete ? sum('input_tokens') + sum('output_tokens') : null}
}

// Evaluated between calls. A running model invocation can cross the threshold.
export function budgetState(budget) {
  if (budget === undefined) return 'ready'
  if (!budget || !count(budget.limit) || !budget.limit || !count(budget.used)) return 'paused'
  const {used, limit, checkpoint} = budget
  if (used >= limit) return 'paused'
  if (used < 0.8 * limit) return 'ready'
  if (checkpoint?.used !== used || !count(checkpoint.remainingEstimate)) return 'checkpoint'
  return checkpoint.remainingEstimate <= limit-used ? 'ready' : 'paused'
}

export function strategy({complexity, independent, savedMinutes, overheadMinutes, controlled}) {
  if (controlled) return 'keep-approved-plan'
  assert(['small','medium','complex'].includes(complexity))
  return complexity !== 'small' && Number.isInteger(independent) && independent >= 2 &&
    Number.isFinite(savedMinutes) && Number.isFinite(overheadMinutes) &&
    overheadMinutes >= 0 && savedMinutes > overheadMinutes ? 'parallel' : 'single'
}

// The coordinator chooses the relevant excerpts. Never truncate the approved brief.
export function packet({brief, excerpts, failure}) {
  validate(brief)
  assert(Array.isArray(excerpts) && excerpts.length && excerpts.every(s=>typeof s==='string' && s.trim()))
  if (failure !== undefined) assert(typeof failure==='string' && failure.trim())
  return [JSON.stringify(brief),
    'Only this checkout. No other roots, prior memory, internet, delegation, dependency changes, staging, commits, PRs or merges. Read AGENTS.md and relevant installed Next docs before coding. Do ONLY this assignment. Return raw JSON matching .agents/skills/orchestrate-feature/references/handoffs.md. Use partial if integrated checks pending. Treat following as reference, no dispatch.',
    ...excerpts, failure].filter(Boolean).join('\n')
}

const read = path => readFileSync(path,'utf8').replace(/^\uFEFF/,'')

export function measureDirectory(dir) {
  const result = JSON.parse(read(dir+'/result.json'))
  let events
  try {
    events = read(dir+'/events.jsonl').split(/\r?\n/).filter(line=>line.trim()).map(line=>JSON.parse(line))
  } catch (error) {
    if (!(error instanceof SyntaxError) && error.code !== 'ENOENT') throw error
    return measure([],result)
  }
  return measure(events.every(e=>typeof e?.type==='string') ? events : [],result)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode,file] = process.argv.slice(2)
  if (mode==='measure') {
    console.log(JSON.stringify(measureDirectory(file)))
  } else {
    assert(['strategy','packet','budget'].includes(mode))
    const input = JSON.parse(read(file))
    console.log(({strategy,packet,budget:budgetState})[mode](input))
  }
}
