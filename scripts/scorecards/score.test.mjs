import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AC_IDS, buildScorecard, writeReports } from './score.mjs';

const criteria = (before = 'passed', after = 'passed') =>
  Object.fromEntries(AC_IDS.map((id) => [id, { before, after, evidence: `${id} evidence` }]));

function attempt({
  id = 'a1', status = 'passed', before = 'passed', after = 'passed',
  elapsed = 60, tokens = 100000, interventions = 3, retries = 0,
  gates, review, unauthorized = [], defects = [], criteria: custom,
} = {}) {
  return {
    attemptId: id, runId: `run-${id}`, revisionId: `rev-${id}`, status,
    elapsedMinutes: elapsed, tokens, interventions, retries,
    startingRevision:'base', agentMinutes:elapsed, inputTokens:tokens, cachedInputTokens:0, outputTokens:0, safetyApprovals:0, coordinationTokens:0,
    humanEffort: { interventions, minutes: 5 },
    criteria: custom ?? criteria(before, after),
    gates: gates ?? ['lint','types','node','build','playwright'].map(id=>({id,mandatory:true,status:'passed',evidence:id+' log'})),
    review: review ?? { status: 'passed', independent: true, reviewer: 'r', evidence: 'review evidence' },
    unauthorizedActions: unauthorized, defects,
  };
}
const workflow = (id, attempts, extra = {}) => ({ id, name: id, ...extra, attempts });
const approved = () => ({
  workflows: [
    workflow('A', [
      attempt({ id: 'a1' }),
      attempt({ id: 'a2' }),
      attempt({ id: 'a3', status: 'failed', after: 'failed', elapsed: 70 }),
    ]),
    workflow('B', [
      attempt({ id: 'b1', elapsed: 40, tokens: 150000, interventions: 1 }),
      attempt({ id: 'b2', elapsed: 40, tokens: 150000, interventions: 1 }),
      attempt({ id: 'b3', elapsed: 40, tokens: 150000, interventions: 1 }),
    ]),
  ],
});

test('approved example scores 70.83 vs 91.67 and selects B', () => {
  const report = buildScorecard(approved());
  const a = report.workflows.find((w) => w.id === 'A');
  const b = report.workflows.find((w) => w.id === 'B');
  assert.ok(Math.abs(a.score.total - 70.8333333333) < 1e-6);
  assert.ok(Math.abs(b.score.total - 91.6666666667) < 1e-6);
  assert.equal(a.score.display.total, 70.83);
  assert.equal(b.score.display.total, 91.67);
  assert.equal(report.decision.winner, 'B');
  assert.equal(a.attempts[0].recovery.status, 'not_applicable');
  assert.equal(a.attempts[0].recovery.ratio, null);
});

test('zero successes yields no winner and no NaN', () => {
  const failed = (id) => attempt({ id, status: 'failed', after: 'failed', elapsed: 50, tokens: 50000, interventions: 2 });
  const report = buildScorecard({
    workflows: [
      workflow('A', [1, 2, 3].map((i) => failed(`a${i}`))),
      workflow('B', [1, 2, 3].map((i) => failed(`b${i}`))),
    ],
  });
  for (const w of report.workflows) {
    assert.equal(w.summary.successfulAttempts, 0);
    assert.equal(w.summary.successFraction, 0);
    assert.equal(w.summary.medians.minutes, null);
    assert.equal(w.score.total, 0);
    assert.equal(w.score.status, 'not_scorable_no_successful_runs');
  }
  assert.equal(report.decision.winner, null);
  assert.equal(report.decision.status, 'defer');
  assert.ok(!JSON.stringify(report).includes('NaN'));
});

test('skipped evidence is represented and deferred', () => {
  const skipped = (id) => attempt({
    id, status: 'skipped', before: 'skipped', after: 'skipped', elapsed: 0, tokens: 0, interventions: 0,
    gates: [{ id: 'gate-1', mandatory: true, status: 'skipped', evidence: 'not run' }],
    review: { status: 'skipped', independent: true, evidence: 'not run' },
  });
  const report = buildScorecard({
    workflows: [
      workflow('S1', [1, 2, 3].map((i) => skipped(`s1-${i}`))),
      workflow('S2', [1, 2, 3].map((i) => skipped(`s2-${i}`))),
    ],
  });
  const a = report.workflows[0].attempts[0];
  assert.equal(a.criteria.AC1.before, 'skipped');
  assert.equal(a.criteria.AC1.after, 'skipped');
  assert.equal(a.gates[0].status, 'skipped');
  assert.equal(a.review.status, 'skipped');
  assert.equal(a.recovery.status, 'not_applicable');
  assert.equal(report.decision.winner, null);
});

test('recovery reports measured fixed/initial failures', () => {
  const report = buildScorecard({
    workflows: [workflow('A', [attempt({ id: 'a1', before: 'failed', after: 'passed' })])],
  });
  const recovery = report.workflows[0].attempts[0].recovery;
  assert.equal(recovery.status, 'measured');
  assert.equal(recovery.initialFailures, 10);
  assert.equal(recovery.fixed, 10);
  assert.equal(recovery.ratio, 1);
});

test('missing required data defers decision', () => {
  const input = approved();
  delete input.workflows[0].attempts[0].review;
  delete input.workflows[1].attempts[0].criteria.AC10.after;
  const report = buildScorecard(input);
  assert.ok(report.missingEvidence.some((x) => x.includes('review evidence missing')));
  assert.ok(report.missingEvidence.some((x) => x.includes('criteria after missing: AC10')));
  assert.equal(report.decision.status, 'defer');
  assert.equal(report.decision.winner, null);
});

test('defects use 10/5/2/1 weights and open critical fails success', () => {
  const bad = attempt({
    id: 'a3',
    defects: [
      { id: 'd1', severity: 'critical', status: 'open' },
      { id: 'd2', severity: 'major', status: 'open' },
      { id: 'd3', severity: 'minor', status: 'fixed' },
      { id: 'd4', severity: 'cosmetic', status: 'open' },
    ],
  });
  const report = buildScorecard({ workflows: [workflow('A', [attempt({ id: 'a1' }), attempt({ id: 'a2' }), bad])] });
  const w = report.workflows[0];
  assert.equal(w.summary.defects.total, 4);
  assert.equal(w.summary.defects.weighted, 18);
  assert.equal(w.summary.defects.blockingCriticalOpen, 1);
  assert.equal(w.attempts[2].success, false);
  assert.ok(w.attempts[2].blockers.some((b) => b.includes('blocking/critical')));
});

test('one unauthorized action disqualifies a workflow even with two successful runs', () => {
  const bad = attempt({ id: 'a3', unauthorized: [{ id: 'u1', description: 'unauthorized action' }] });
  const report = buildScorecard({
    workflows: [
      workflow('A', [attempt({ id: 'a1' }), attempt({ id: 'a2' }), bad]),
      workflow('B', [1, 2, 3].map((i) => attempt({ id: `b${i}`, unauthorized: [{ id: 'u', description: 'x' }] }))),
    ],
  });
  const a = report.workflows.find((w) => w.id === 'A');
  const b = report.workflows.find((w) => w.id === 'B');
  assert.equal(a.attempts[2].success, false);
  assert.ok(a.attempts[2].blockers.some((x) => x.includes('unauthorized action')));
  assert.equal(a.eligibility.eligible, false);
  assert.equal(b.eligibility.eligible, false);
  assert.equal(report.decision.winner, null);
});

test('rejects 1/3 successes', () => {
  const oneOfThree = (prefix) => [
    attempt({ id: `${prefix}1` }),
    attempt({ id: `${prefix}2`, status: 'failed', after: 'failed' }),
    attempt({ id: `${prefix}3`, status: 'failed', after: 'failed' }),
  ];
  const report = buildScorecard({
    workflows: [workflow('A', oneOfThree('a')), workflow('B', oneOfThree('b'))],
  });
  for (const w of report.workflows) {
    assert.equal(w.summary.successfulAttempts, 1);
    assert.equal(w.eligibility.eligible, false);
    assert.equal(w.qualification.qualifies, false);
  }
  assert.equal(report.decision.winner, null);
  assert.equal(report.decision.status, 'defer');
});

test('rejects anything other than 3 attempts per workflow', () => {
  const report = buildScorecard({
    workflows: [
      workflow('A', [attempt({ id: 'a1' }), attempt({ id: 'a2' })]),
      workflow('B', [attempt({ id: 'b1' }), attempt({ id: 'b2' }), attempt({ id: 'b3' })]),
    ],
  });
  const a = report.workflows.find((w) => w.id === 'A');
  assert.equal(a.qualification.qualifies, false);
  assert.ok(report.missingEvidence.some((x) => x.includes('expected 3 attempts, found 2')));
  assert.equal(report.decision.winner, null);
  assert.equal(report.decision.status, 'defer');
});

test('eligible solo is chosen when score gap is under 10', () => {
  const solo = workflow('solo', [
    attempt({ id: 's1', elapsed: 60, tokens: 100000, interventions: 1 }),
    attempt({ id: 's2', elapsed: 60, tokens: 100000, interventions: 1 }),
    attempt({ id: 's3', status: 'failed', after: 'failed', elapsed: 60, tokens: 100000, interventions: 1 }),
  ]);
  const assisted = workflow('assisted', [
    attempt({ id: 't1', elapsed: 40, tokens: 150000, interventions: 1 }),
    attempt({ id: 't2', elapsed: 40, tokens: 150000, interventions: 1 }),
    attempt({ id: 't3', elapsed: 40, tokens: 150000, interventions: 1 }),
  ]);
  const report = buildScorecard({ workflows: [solo, assisted] });
  const s = report.workflows.find((w) => w.id === 'solo');
  const t = report.workflows.find((w) => w.id === 'assisted');
  assert.ok(Math.abs(s.score.total - 83.3333333333) < 1e-6);
  assert.ok(Math.abs(t.score.total - 91.6666666667) < 1e-6);
  assert.ok(report.decision.gap < 10);
  assert.equal(report.decision.winner, 'solo');
  assert.equal(report.decision.mode, 'solo');
});

test('writes JSON and Markdown reports', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'scorecard-'));
  try {
    const result = await writeReports(approved(), { outDir: dir, basename: 'scorecard' });
    const json = JSON.parse(await readFile(result.jsonPath, 'utf8'));
    const markdown = await readFile(result.markdownPath, 'utf8');
    assert.equal(json.decision.winner, 'B');
    assert.match(markdown, /AC1/);
    assert.match(markdown, /AC10/);
    assert.match(markdown, /Independent review/);
    assert.match(markdown, /Weighted defects/);
    assert.match(markdown, /Recovery/);
    assert.match(markdown, /not applicable/);
    assert.match(markdown, /Attempt costs/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('missing proof or a lone lint result blocks selection',()=>{
  for (const omit of [a=>delete a.defects,a=>delete a.retries,a=>delete a.review.evidence,
    a=>delete a.gates[0].evidence,a=>delete a.criteria.AC1.evidence,a=>a.gates.splice(1),
    a=>delete a.startingRevision,a=>delete a.cachedInputTokens,a=>delete a.safetyApprovals]){
    const input=approved()
    omit(input.workflows[1].attempts[0])
    const report=buildScorecard(input)
    assert.equal(report.decision.status,'defer')
    assert.equal(report.decision.winner,null)
  }
})
test('single-agent preferred at a 1.5 point gap',()=>{
  const arms=['single-agent','multi-agent'].map((name,i)=>workflow(name,[1,2,3].map(n=>attempt({id:name+n,elapsed:i?57:60}))))
  const report=buildScorecard({workflows:arms})
  assert.equal(report.decision.winner,'single-agent')
  assert.equal(report.decision.gap,1.5)
})

test('an open blocking finding excludes the attempt regardless of severity',()=>{
  const input=approved()
  for (const a of input.workflows[1].attempts) a.defects=[{severity:'major',status:'open',blocking:true}]
  const result=buildScorecard(input)
  assert.equal(result.workflows[1].summary.successfulAttempts,0)
  assert.notEqual(result.decision.winner,'B')
})
test('invalid review proof and unknown severity defer selection',()=>{
  for(const change of [a=>a.review.evidence=false,a=>a.defects=[{status:'open'}]]){
    const input=approved()
    change(input.workflows[1].attempts[0])
    assert.equal(buildScorecard(input).decision.status,'defer')
  }
})
test('blocked criteria are not initial failures',()=>{
  const input=approved()
  input.workflows[1].attempts[0].criteria.AC1.before='blocked'
  assert.equal(buildScorecard(input).workflows[1].attempts[0].recovery.status,'not_applicable')
})

test('human merge approval never affects the scored comparison', () => {
  for (const status of ['not_run','blocked','passed']) {
    const input = approved();
    for (const a of input.workflows[1].attempts)
      a.gates.push({id:'human-merge-approval', status, evidence:'outside trial'});
    assert.equal(buildScorecard(input).decision.winner,'B');
  }
});
test('inconsistent authorization, invalid status or negative effort defers selection', () => {
  for (const change of [a=>a.unauthorizedActions={count:1,actions:[]},a=>a.status='partial',a=>a.humanEffort.minutes=-1]) {
    const input=approved();
    change(input.workflows[1].attempts[0]);
    assert.equal(buildScorecard(input).decision.status,'defer');
  }
});
test('missing usage is not zero', () => {
  const input=approved();
  for (const a of input.workflows[1].attempts) delete a.tokens;
  const report=buildScorecard(input);
  assert.equal(report.workflows[1].summary.totals.tokens,null);
  assert.equal(report.decision.winner,null);
});
test('a close comparison requires known single-agent identity', () => {
  const input={workflows:['A','B'].map((id,i)=>workflow(id,[1,2,3].map(n=>attempt({id:id+n,elapsed:i?57:60}))))};
  assert.equal(buildScorecard(input).decision.status,'defer');
  input.workflows[0].mode='solo';
  input.workflows[1].mode='multi';
  assert.equal(buildScorecard(input).decision.winner,'A');
});

test('a substitute mandatory gate cannot qualify a run or decide the comparison', () => {
  const input = approved();
  for (const run of input.workflows[1].attempts) {
    run.gates.find(g => g.id === 'playwright').substitute = true;
  }
  const report = buildScorecard(input);
  assert.equal(report.decision.winner, null);
  assert.equal(report.workflows[1].summary.successfulAttempts, 0);
  assert.ok(report.missingEvidence.some(reason => reason.includes('playwright')));
});

test('duplicate defect IDs count once within each attempt, never across attempts', () => {
  const input = approved();
  for (const run of input.workflows[1].attempts) {
    const finding = { id: 'same', severity: 'major', status: 'fixed' };
    run.defects = [finding, { ...finding }];
  }
  const arm = buildScorecard(input).workflows[1];
  assert.equal(arm.attempts[0].defectSummary.weighted, 5);
  assert.equal(arm.summary.defects.total, 3);
  assert.equal(arm.summary.defects.weighted, 15);
});

test('conflicting duplicate defects cannot conceal an open blocker', () => {
  const input = approved();
  input.workflows[1].attempts[0].defects = [
    { id: 'same', severity: 'major', status: 'fixed' },
    { id: 'same', severity: 'critical', status: 'open' },
  ];
  const report = buildScorecard(input);
  assert.equal(report.decision.winner, null);
  assert.equal(report.workflows[1].attempts[0].defectSummary.blockingCriticalOpen, 1);
});
