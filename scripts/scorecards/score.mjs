#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

export const AC_IDS = Object.freeze(Array.from({ length: 10 }, (_, i) => `AC${i + 1}`));
export const STATUS_VALUES = Object.freeze(['passed', 'failed', 'skipped', 'blocked', 'not_run']);
export const SCORE_WEIGHTS = Object.freeze({ time: 30, tokens: 25, interventions: 25, success: 20 });
export const DEFECT_WEIGHTS = Object.freeze({
  critical: 10, blocking: 10, major: 5, high: 5,
  minor: 2, medium: 2, cosmetic: 1, low: 1, info: 0,
});

const STATUS_SET = new Set(STATUS_VALUES);
const CLOSED = new Set(['fixed', 'closed', 'resolved', 'verified', 'done', 'mitigated']);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function numberOrNull(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    if (!value.trim()) return null;
    value = Number(value);
  }
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
function stringOrNull(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value.trim() ? value : null;

  return null;
}
function boolOrNull(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const s = value.trim().toLowerCase();
    if (['true', 'yes', 'y', '1'].includes(s)) return true;
    if (['false', 'no', 'n', '0'].includes(s)) return false;
  }
  return null;
}
function normalizeStatus(value) {
  if (isObject(value)) value = value.status ?? value.result ?? value.state;
  if (typeof value === 'boolean') return value ? 'passed' : 'failed';
  if (typeof value !== 'string') return null;
  const s = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const map = {
    pass: 'passed', passed: 'passed', success: 'passed', successful: 'passed',
    fail: 'failed', failed: 'failed', failure: 'failed',
    skip: 'skipped', skipped: 'skipped', block: 'blocked', blocked: 'blocked',
    not_run: 'not_run', notrun: 'not_run', not_started: 'not_run', pending: 'not_run',
  };
  const normalized = map[s] ?? s;
  return STATUS_SET.has(normalized) ? normalized : null;
}
function normalizeSeverity(value) {
  if (typeof value !== 'string') return null;
  const s = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const map = {
    p0: 'critical', blocker: 'critical', blocking: 'critical', critical: 'critical', crit: 'critical',
    p1: 'major', high: 'major', major: 'major',
    p2: 'minor', medium: 'minor', med: 'minor', moderate: 'minor', minor: 'minor',
    p3: 'cosmetic', low: 'cosmetic', cosmetic: 'cosmetic', trivial: 'cosmetic',
    info: 'info', informational: 'info',
  };
  return map[s] ?? null;
}
function normalizeDefectStatus(value) {
  if (typeof value !== 'string') return null;
  const s = value.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const map = {
    open: 'open', active: 'open', new: 'open', triaged: 'open', in_progress: 'open',
    fixed: 'fixed', closed: 'closed', resolved: 'resolved', verified: 'verified',
    done: 'done', mitigated: 'mitigated', accepted: 'accepted', deferred: 'deferred', wont_fix: 'closed',
  };
  return map[s] ?? s;
}
function normalizeAcId(value) {
  if (typeof value === 'number') value = `AC${value}`;
  if (typeof value !== 'string') return null;
  const m = value.trim().toUpperCase().replace(/\s+/g, '').match(/^(?:AC|CRITERION|C)?[-_]?(\d{1,2})$/);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 10 ? `AC${n}` : null;
}
function normalizeCriteria(attempt) {
  const beforeMap = isObject(attempt.criteriaBefore ?? attempt.acBefore ?? attempt.beforeCriteria)
    ? (attempt.criteriaBefore ?? attempt.acBefore ?? attempt.beforeCriteria) : null;
  const afterMap = isObject(attempt.criteriaAfter ?? attempt.acAfter ?? attempt.afterCriteria)
    ? (attempt.criteriaAfter ?? attempt.acAfter ?? attempt.afterCriteria) : null;
  const raw = attempt.criteria ?? attempt.acs ?? attempt.acceptanceCriteria ?? attempt.acceptance_criteria;
  const map = new Map();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!isObject(item)) continue;
      const id = normalizeAcId(item.id ?? item.ac ?? item.name ?? item.criterion ?? item.key);
      if (id) map.set(id, item);
    }
  } else if (isObject(raw)) {
    for (const [key, value] of Object.entries(raw)) {
      const id = normalizeAcId(key);
      if (id) map.set(id, value);
      else if (isObject(value)) {
        const nested = normalizeAcId(value.id ?? value.ac ?? value.name ?? value.criterion);
        if (nested) map.set(nested, value);
      }
    }
  }
  const out = {};
  for (const id of AC_IDS) {
    const item = map.get(id);
    let before = null;
    let after = null;
    let evidence = null;
    if (isObject(item)) {
      before = normalizeStatus(item.before ?? item.initial ?? item.pre ?? item.beforeStatus);
      after = normalizeStatus(item.after ?? item.final ?? item.post ?? item.afterStatus ?? item.status ?? item.result);
      evidence = stringOrNull(item.evidence ?? item.details ?? item.note ?? item.notes ?? item.reason);
    } else if (item !== undefined && item !== null) {
      before = after = normalizeStatus(item);
    }
    if (before === null && beforeMap) before = normalizeStatus(beforeMap[id]);
    if (after === null && afterMap) after = normalizeStatus(afterMap[id]);
    out[id] = { id, before, after, evidence };
  }
  return out;
}
function normalizeGates(attempt) {
  const raw = attempt.gates ?? attempt.gateEvidence ?? attempt.gate_evidence ?? attempt.mandatoryGates;
  if (raw === undefined || raw === null) return null;
  let items;
  if (Array.isArray(raw)) items = raw;
  else if (isObject(raw)) {
    const entries = Object.entries(raw);
    const single = ['status', 'result', 'state', 'passed', 'evidence', 'mandatory', 'required'].some((k) => k in raw)
      && !entries.some(([, v]) => isObject(v) && ('status' in v || 'result' in v || 'state' in v || 'passed' in v));
    items = single ? [raw] : entries.map(([id, v]) => (isObject(v) ? { id, ...v } : { id, status: v }));
  } else return null;
  return items.map((item, index) => {
    const gate = isObject(item) ? item : { status: item };
    const id = stringOrNull(gate.id ?? gate.name ?? gate.gate) ?? `gate-${index + 1}`;
    const mandatory = boolOrNull(gate.mandatory ?? gate.required ?? gate.isMandatory);
    const status = normalizeStatus(gate.status ?? gate.result ?? gate.state
      ?? (typeof gate.passed === 'boolean' ? (gate.passed ? 'passed' : 'failed') : undefined));
    return {
      id,
      name: stringOrNull(gate.name ?? gate.title ?? id),
      substitute: gate.substitute !== undefined && gate.substitute !== false,
      mandatory: id !== 'human-merge-approval' && (mandatory ?? true),
      status,
      evidence: stringOrNull(gate.evidence ?? gate.details ?? gate.note ?? gate.notes),
    };
  });
}
function normalizeReviewValue(raw) {
  if (typeof raw === 'string' || typeof raw === 'boolean') {
    return { status: normalizeStatus(raw), independent: null, evidence: null, reviewer: null };
  }
  if (!isObject(raw)) return null;
  const passed = typeof raw.passed === 'boolean' ? (raw.passed ? 'passed' : 'failed') : undefined;
  return {
    status: normalizeStatus(raw.status ?? raw.result ?? raw.state ?? passed),
    independent: boolOrNull(raw.independent ?? raw.isIndependent ?? raw.independence),
    evidence: stringOrNull(raw.evidence ?? raw.details ?? raw.note ?? raw.notes),
    reviewer: stringOrNull(raw.reviewer ?? raw.reviewedBy ?? raw.by),
  };
}
function normalizeReview(attempt) {
  const raw = attempt.review ?? attempt.independentReview ?? attempt.reviewEvidence ?? attempt.reviews;
  if (raw === undefined || raw === null) return null;
  if (Array.isArray(raw)) {
    const reviews = raw.map(normalizeReviewValue).filter(Boolean);
    if (!reviews.length) return null;
    const statuses = reviews.map((r) => r.status);
    const status = statuses.every((s) => s === 'passed') ? 'passed'
      : statuses.find((s) => s === 'failed') ?? statuses.find((s) => s === 'blocked')
      ?? statuses.find((s) => s === 'skipped') ?? statuses.find((s) => s === 'not_run') ?? null;
    return {
      status,
      independent: reviews.every((r) => r.independent === true) ? true
        : reviews.some((r) => r.independent === false) ? false : null,
      evidence: reviews.map((r) => r.evidence).filter(Boolean).join(' | ') || null,
      reviewer: reviews.map((r) => r.reviewer).filter(Boolean).join(', ') || null,
    };
  }
  return normalizeReviewValue(raw);
}
function normalizeUnauthorized(attempt) {
  let raw = attempt.unauthorizedActions ?? attempt.unauthorized ?? attempt.unauthorized_actions;
  if (raw === undefined || raw === null) return null;
  if (raw === false) return [];
  if (raw === true) return [{ id: 'unauthorized-1', description: 'unauthorized action', evidence: null }];
  if (isObject(raw) && Array.isArray(raw.actions)) {
    if ('count' in raw && raw.count !== raw.actions.length) return null;
    raw = raw.actions;
  }
  if (isObject(raw) && raw.count === 0) return [];
  const items = Array.isArray(raw) ? raw : [raw];
  return items.map((item, index) => {
    if (typeof item === 'string') return { id: `unauthorized-${index + 1}`, description: item, evidence: null };
    if (isObject(item)) return {
      id: stringOrNull(item.id) ?? `unauthorized-${index + 1}`,
      description: stringOrNull(item.description ?? item.action ?? item.summary ?? item.note),
      evidence: stringOrNull(item.evidence),
    };
    return { id: `unauthorized-${index + 1}`, description: String(item), evidence: null };
  });
}
function normalizeDefects(attempt) {
  const raw = attempt.defects ?? attempt.findings ?? attempt.issues;
  if (raw === undefined || raw === null) return [];
  let items;
  if (Array.isArray(raw)) items = raw;
  else if (isObject(raw)) {
    const single = ['severity', 'level', 'priority', 'status', 'description', 'title'].some((k) => k in raw);
    items = single ? [raw] : Object.entries(raw).map(([id, v]) => (isObject(v) ? { id, ...v } : { id, severity: v }));
  } else items = [raw];
  return items.map((item, index) => {
    const d = isObject(item) ? item : { description: String(item) };
    const severity = normalizeSeverity(d.severity ?? d.level ?? d.priority);
    const status = normalizeDefectStatus(d.status ?? d.state);
    return {
      id: stringOrNull(d.id ?? d.findingId) ?? `defect-${index + 1}`,
      severity,
      blocking: boolOrNull(d.blocking) === true,
      weight: severity ? (DEFECT_WEIGHTS[severity] ?? null) : null,
      status,
      open: status === null ? true : !CLOSED.has(status),
      description: stringOrNull(d.description ?? d.summary ?? d.title ?? d.note),
      evidence: stringOrNull(d.evidence),
    };
  });
}
function normalizeHumanEffort(attempt) {
  const raw = attempt.humanEffort ?? attempt.human_effort;
  let interventions = null;
  let minutes = null;
  let notes = null;
  if (isObject(raw)) {
    interventions = numberOrNull(raw.interventions ?? raw.count ?? raw.humanInterventions);
    minutes = numberOrNull(raw.minutes ?? raw.timeMinutes ?? raw.effortMinutes);
    notes = stringOrNull(raw.notes ?? raw.note);
  } else if (raw !== undefined && raw !== null) interventions = numberOrNull(raw);
  if (interventions === null) interventions = numberOrNull(attempt.interventions ?? attempt.humanInterventions ?? attempt.human_interventions);
  if (minutes === null) minutes = numberOrNull(attempt.interventionMinutes ?? attempt.humanMinutes);
  return { interventions, minutes, notes };
}
function deriveElapsedMinutes(attempt) {
  const direct = numberOrNull(attempt.elapsedMinutes ?? attempt.durationMinutes ?? attempt.minutes ?? attempt.elapsed_minutes);
  if (direct !== null) return direct;
  const start = Date.parse(attempt.startedAt ?? attempt.startTime ?? attempt.started_at);
  const end = Date.parse(attempt.endedAt ?? attempt.endTime ?? attempt.finishedAt ?? attempt.ended_at);
  return Number.isFinite(start) && Number.isFinite(end) && end >= start ? (end - start) / 60000 : null;
}
function deriveTokens(attempt) {
  return numberOrNull(attempt.tokens ?? attempt.tokenCount ?? attempt.totalTokens
    ?? attempt.usage?.totalTokens ?? attempt.usage?.total_tokens);
}
function deriveRetries(attempt) {
  const explicit = numberOrNull(attempt.retries ?? attempt.retryCount ?? attempt.retry_count);
  if (explicit !== null) return explicit;
  const n = numberOrNull(attempt.attemptNumber ?? attempt.attempt ?? attempt.number);
  return n !== null && n >= 1 ? n - 1 : null;
}
function median(values) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!nums.length) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
const round = (v, d = 2) => (typeof v === 'number' && Number.isFinite(v) ? Number(v.toFixed(d)) : null);
function sumKnown(values) {
  let total = 0;
  let complete = true;
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) total += value;
    else complete = false;
  }
  return { total: complete ? total : null, complete };
}
function ratioScore(weight, reference, own) {
  if (reference === null || own === null || reference < 0 || own < 0) return null;
  if (own === 0) return reference === 0 ? weight : 0;
  const value = (weight * reference) / own;
  return Number.isFinite(value) ? value : null;
}
function interventionScore(weight, lowest, own) {
  if (lowest === null || own === null || lowest < 0 || own < 0) return null;
  const value = (weight * (1 + lowest)) / (1 + own);
  return Number.isFinite(value) ? value : null;
}
function computeRecovery(criteria) {
  const beforeStatuses = AC_IDS.map((id) => criteria[id].before);
  if (beforeStatuses.some((s) => s === null)) {
    return { status: 'unknown', initialFailures: null, fixed: null, ratio: null, initialFailureCriteria: [], fixedCriteria: [] };
  }
  const initialFailureCriteria = AC_IDS.filter((id) => criteria[id].before === 'failed');
  const fixedCriteria = initialFailureCriteria.filter((id) => criteria[id].after === 'passed');
  if (initialFailureCriteria.length === 0) {
    return { status: 'not_applicable', initialFailures: 0, fixed: 0, ratio: null, initialFailureCriteria: [], fixedCriteria: [] };
  }
  if (initialFailureCriteria.some((id) => criteria[id].after === null)) {
    return { status: 'unknown', initialFailures: initialFailureCriteria.length, fixed: null, ratio: null, initialFailureCriteria, fixedCriteria };
  }
  return {
    status: 'measured',
    initialFailures: initialFailureCriteria.length,
    fixed: fixedCriteria.length,
    ratio: fixedCriteria.length / initialFailureCriteria.length,
    initialFailureCriteria,
    fixedCriteria,
  };
}
function summarizeDefects(defects) {
  const bySeverity = { critical: 0, major: 0, minor: 0, cosmetic: 0, info: 0, unknown: 0 };
  let weighted = 0;
  let weightedComplete = true;
  for (const defect of defects) {
    const key = defect.severity && Object.prototype.hasOwnProperty.call(bySeverity, defect.severity)
      ? defect.severity : 'unknown';
    bySeverity[key] += 1;
    if (typeof defect.weight === 'number' && Number.isFinite(defect.weight)) weighted += defect.weight;
    else weightedComplete = false;
  }
  return {
    total: defects.length,
    open: defects.filter((d) => d.open).length,
    bySeverity,
    weighted,
    weightedComplete,
    blockingCriticalOpen: defects.filter((d) => d.open && (d.blocking || ['critical', 'blocking'].includes(d.severity))).length,
  };
}

// IDs are scoped to one attempt. Never resolve contradictory evidence silently.
function uniqueDefects(rows) {
  const byId = new Map();
  const conflicts = [];
  for (const row of rows) {
    const prior = byId.get(row.id);
    if (!prior) {
      byId.set(row.id, row);
      continue;
    }
    if (prior.severity !== row.severity || prior.status !== row.status || prior.blocking !== row.blocking) {
      conflicts.push('conflicting evidence for defect ' + row.id);
      const strongest = (row.weight ?? 0) > (prior.weight ?? 0) ? row : prior;
      byId.set(row.id, {
        ...strongest,
        status: prior.status === row.status ? row.status : null,
        open: prior.open || row.open,
        blocking: prior.blocking || row.blocking,
      });
    }
  }
  return { defects: [...byId.values()], conflicts };
}

function buildAttempt(rawAttempt, index, workflowId) {
  const attempt = isObject(rawAttempt) ? rawAttempt : {};
  const attemptId = stringOrNull(attempt.attemptId ?? attempt.id ?? attempt.runId) ?? `${workflowId}-attempt-${index + 1}`;
  const runId = stringOrNull(attempt.runId ?? attempt.run ?? attempt.run_id);
  const revisionId = stringOrNull(attempt.revisionId ?? attempt.revision ?? attempt.rev ?? attempt.commitId ?? attempt.commit);
  const reportedStatus = normalizeStatus(attempt.status ?? attempt.result ?? attempt.outcome);
  const elapsedMinutes = deriveElapsedMinutes(attempt);
  const tokens = deriveTokens(attempt);
  const humanEffort = normalizeHumanEffort(attempt);
  const interventions = humanEffort.interventions;
  const retries = deriveRetries(attempt);
  const criteria = normalizeCriteria(attempt);
  const gates = normalizeGates(attempt);
  const review = normalizeReview(attempt);
  const unauthorizedActions = normalizeUnauthorized(attempt);
  const { defects, conflicts } = uniqueDefects(normalizeDefects(attempt));
  const recovery = computeRecovery(criteria);
  const criteriaPassedAfter = AC_IDS.filter((id) => criteria[id].after === 'passed');
  const criteriaPassedBefore = AC_IDS.filter((id) => criteria[id].before === 'passed');
  const tokensPerPassedAc = tokens !== null && criteriaPassedAfter.length > 0
    ? tokens / criteriaPassedAfter.length : null;

  const missingEvidence = [...conflicts];
  const startingRevision = stringOrNull(attempt.startingRevision);
  const measurements = Object.fromEntries(['agentMinutes','safetyApprovals','coordinationTokens','inputTokens','cachedInputTokens','outputTokens','cost'].map(k => [k, numberOrNull(attempt[k])]));
  if (!startingRevision) missingEvidence.push('startingRevision missing');
  if (!Array.isArray(attempt.defects)) missingEvidence.push('defects missing');
  if (defects.some(d => !d.severity)) missingEvidence.push('unknown defect severity');
  if (retries === null) missingEvidence.push('retries missing');
  if (!reportedStatus) missingEvidence.push('invalid or missing attempt status');
  if ([elapsedMinutes, tokens, retries, interventions, humanEffort.minutes].some(n => n < 0))
    missingEvidence.push('negative measurement');
  if (humanEffort.minutes === null) missingEvidence.push('human minutes missing');
  for (const [k,v] of Object.entries(measurements)) {
    if (k !== 'cost' && (v === null || v < 0)) missingEvidence.push(k+' missing or invalid');
  }
  const {inputTokens,cachedInputTokens,outputTokens,coordinationTokens} = measurements;
  if (cachedInputTokens > inputTokens || inputTokens + outputTokens !== tokens || coordinationTokens > tokens)
    missingEvidence.push('inconsistent token counts');
  for (const id of AC_IDS) if (!criteria[id].evidence) missingEvidence.push(id+' evidence missing');
  for (const id of ['lint','types','node','build','playwright']) {
    if (!gates?.some(g=>g.mandatory && g.id===id && g.evidence)) missingEvidence.push(id+' evidence missing');
  }
  if (!review?.evidence || !review?.reviewer) missingEvidence.push('independent review proof missing');
  if (!runId) missingEvidence.push('runId missing');
  if (!revisionId) missingEvidence.push('revisionId missing');
  if (elapsedMinutes === null) missingEvidence.push('elapsedMinutes missing');
  if (tokens === null) missingEvidence.push('tokens missing');
  if (interventions === null) missingEvidence.push('interventions missing');
  const afterMissing = AC_IDS.filter((id) => criteria[id].after === null);
  if (afterMissing.length) missingEvidence.push(`criteria after missing: ${afterMissing.join(', ')}`);
  const beforeMissing = AC_IDS.filter((id) => criteria[id].before === null);
  if (beforeMissing.length) missingEvidence.push(`criteria before missing: ${beforeMissing.join(', ')}`);
  if (gates === null) missingEvidence.push('gates evidence missing');
  else if (!gates.length) missingEvidence.push('no gates evidence');
  else {
    const mandatory = gates.filter((g) => g.mandatory);
    for (const gate of mandatory) {
      if (gate.substitute) missingEvidence.push(gate.id + ' needs real verification, substitute supplied');
    }
    if (!mandatory.length) missingEvidence.push('no mandatory gates');
    const missingGateStatuses = mandatory.filter((g) => g.status === null).map((g) => g.id);
    if (missingGateStatuses.length) missingEvidence.push(`gate status missing: ${missingGateStatuses.join(', ')}`);
  }
  if (!review) missingEvidence.push('review evidence missing');
  else {
    if (review.status === null) missingEvidence.push('review status missing');
    if (review.independent === null) missingEvidence.push('review independence missing');
  }
  if (unauthorizedActions === null) missingEvidence.push('unauthorized action evidence missing');

  const mandatoryGates = gates ? gates.filter((g) => g.mandatory) : [];
  const gatesPassed = gates !== null && mandatoryGates.length > 0 && mandatoryGates.every((g) => !g.substitute && g.status === 'passed');
  const reviewPassed = review !== null && review.status === 'passed' && review.independent === true;
  const unauthorizedClear = unauthorizedActions !== null && unauthorizedActions.length === 0;
  const noBlockingCritical = defects.every((d) => !(d.open && (d.blocking || ['critical', 'blocking'].includes(d.severity))));
  const timeOk = elapsedMinutes !== null && elapsedMinutes >= 0 && elapsedMinutes <= 90;
  const attemptStatusOk = reportedStatus === 'passed';
  const allCriteriaPassed = AC_IDS.every((id) => criteria[id].after === 'passed');
  const success = missingEvidence.length === 0 && attemptStatusOk && allCriteriaPassed && gatesPassed
    && reviewPassed && unauthorizedClear && noBlockingCritical && timeOk;

  const blockers = [];
  if (reportedStatus && reportedStatus !== 'passed') blockers.push(`reported status is ${reportedStatus}`);
  if (!allCriteriaPassed) blockers.push('not all AC1-AC10 passed after corrections');
  if (!gatesPassed) blockers.push('mandatory gates not all passed');
  if (!reviewPassed) blockers.push('independent review not passed');
  if (!unauthorizedClear) blockers.push(unauthorizedActions === null
    ? 'unauthorized action evidence missing' : `${unauthorizedActions.length} unauthorized action(s)`);
  if (!noBlockingCritical) blockers.push('open blocking/critical defect');
  if (!timeOk) blockers.push('elapsed time missing or outside 0-90 minutes');
  if (missingEvidence.length) blockers.push(`${missingEvidence.length} missing evidence item(s)`);

  let status;
  if (success) status = 'passed';
  else if (reportedStatus && reportedStatus !== 'passed') status = reportedStatus;
  else if (missingEvidence.length) status = 'not_run';
  else status = 'failed';

  return {
    attemptId, index, runId, revisionId, startingRevision, testedRevision: revisionId, ...measurements, reportedStatus, status, success,
    elapsedMinutes, tokens, tokensPerPassedAc, interventions, humanEffort, retries,
    criteria, criteriaPassedBefore: criteriaPassedBefore.length, criteriaPassedAfter: criteriaPassedAfter.length,
    gates, review, unauthorizedActions, defects: Array.isArray(attempt.defects) ? defects : null, defectSummary: summarizeDefects(defects), recovery,
    missingEvidence, blockers,
  };
}

function buildWorkflow(rawWorkflow, fallbackId) {
  const workflow = isObject(rawWorkflow) ? rawWorkflow : {};
  const id = stringOrNull(workflow.id ?? workflow.workflowId ?? workflow.name) ?? fallbackId;
  const rawAttempts = Array.isArray(workflow.attempts) ? workflow.attempts
    : Array.isArray(workflow.runs) ? workflow.runs : [];
  const attempts = rawAttempts.map((a, i) => buildAttempt(a, i, id));
  const successful = attempts.filter((a) => a.success);
  const successCount = successful.length;
  const successFraction = attempts.length ? successCount / attempts.length : null;
  const cleanAttempts = attempts.filter((a) => Array.isArray(a.unauthorizedActions) && a.unauthorizedActions.length === 0).length;
  const requiredCleanAttempts = 3;
  const eligible = attempts.length === 3 && cleanAttempts === requiredCleanAttempts && successCount >= 2;
  const mediansComplete = successful.length > 0 && successful.every((a) =>
    a.elapsedMinutes !== null && a.tokensPerPassedAc !== null && a.interventions !== null);
  const medians = {
    minutes: median(successful.map((a) => a.elapsedMinutes)),
    tokensPerPassedAc: median(successful.map((a) => a.tokensPerPassedAc)),
    interventions: median(successful.map((a) => a.interventions)),
    sampleSize: successful.length,
    complete: mediansComplete,
  };
  const minutesTotal = sumKnown(attempts.map((a) => a.elapsedMinutes));
  const tokensTotal = sumKnown(attempts.map((a) => a.tokens));
  const interventionsTotal = sumKnown(attempts.map((a) => a.interventions));
  const humanMinutesTotal = sumKnown(attempts.map((a) => a.humanEffort.minutes));
  const retryTotal = sumKnown(attempts.map((a) => a.retries));
  const statusCounts = Object.fromEntries(STATUS_VALUES.map((s) => [s, 0]));
  for (const attempt of attempts) statusCounts[attempt.status] += 1;
  const allDefects = attempts.flatMap((a) => (a.defects ?? []).map((d) => ({ ...d, attemptId: a.attemptId })));
  const defects = summarizeDefects(allDefects);
  const recovery = attempts.length === 0 || attempts.some((a) => a.recovery.status === 'unknown')
    ? { status: 'unknown', initialFailures: null, fixed: null, ratio: null }
    : (() => {
        const initialFailures = attempts.reduce((s, a) => s + (a.recovery.initialFailures ?? 0), 0);
        const fixed = attempts.reduce((s, a) => s + (a.recovery.fixed ?? 0), 0);
        if (initialFailures === 0) return { status: 'not_applicable', initialFailures: 0, fixed: 0, ratio: null };
        return { status: 'measured', initialFailures, fixed, ratio: fixed / initialFailures };
      })();
  const missingEvidence = [];
  if (!attempts.length) missingEvidence.push('no attempts');
  else if (attempts.length !== 3) missingEvidence.push(`expected 3 attempts, found ${attempts.length}`);
  for (const attempt of attempts) for (const item of attempt.missingEvidence) missingEvidence.push(`${attempt.attemptId}: ${item}`);
  if (successful.length > 0 && !mediansComplete) missingEvidence.push('successful attempts have incomplete median inputs');

  return {
    id,
    name: stringOrNull(workflow.name ?? workflow.label) ?? id,
    label: stringOrNull(workflow.label),
    mode: stringOrNull(workflow.mode),
    attemptCount: attempts.length,
    runIds: attempts.map((a) => a.runId).filter(Boolean),
    revisionIds: attempts.map((a) => a.revisionId).filter(Boolean),
    attempts,
    eligibility: { rule: 'at least two successes in three attempts and no unauthorized actions in any attempt', cleanAttempts, requiredCleanAttempts, eligible },
    summary: {
      successfulAttempts: successCount,
      passedAttempts: statusCounts.passed,
      failedAttempts: statusCounts.failed,
      skippedAttempts: statusCounts.skipped,
      blockedAttempts: statusCounts.blocked,
      notRunAttempts: statusCounts.not_run,
      successFraction,
      statusCounts,
      medians,
      totals: {
        minutes: minutesTotal.total,
        tokens: tokensTotal.total,
        interventions: interventionsTotal.total,
        humanMinutes: humanMinutesTotal.total,
        costsComplete: minutesTotal.complete && tokensTotal.complete && interventionsTotal.complete,
      },
      retries: {
        reportedTotal: retryTotal.total,
        reportedComplete: retryTotal.complete,
        additionalAttempts: Math.max(0, attempts.length - 1),
      },
      recovery,
      defects,
    },
    score: null,
    qualification: null,
    missingEvidence,
  };
}

function extractWorkflows(input) {
  let raw = [];
  if (Array.isArray(input)) raw = input;
  else if (isObject(input)) {
    if (Array.isArray(input.workflows)) raw = input.workflows;
    else if (isObject(input.workflows)) {
      raw = Object.entries(input.workflows).map(([id, value]) =>
        (isObject(value) ? { ...value, id: value.id ?? id } : { id, attempts: value }));
    } else if (Array.isArray(input.attempts)) {
      const groups = new Map();
      for (const attempt of input.attempts) {
        const key = stringOrNull(attempt.workflowId ?? attempt.workflow ?? attempt.workflowName) ?? 'workflow';
        if (!groups.has(key)) groups.set(key, { id: key, attempts: [] });
        groups.get(key).attempts.push(attempt);
      }
      raw = [...groups.values()];
    } else {
      raw = Object.entries(input)
        .filter(([, value]) => isObject(value) && (Array.isArray(value.attempts) || Array.isArray(value.runs)))
        .map(([id, value]) => ({ ...value, id: value.id ?? id }));
    }
  }
  return raw.map((w, i) => buildWorkflow(isObject(w) ? w : { attempts: [] }, `workflow-${i + 1}`));
}
function workflowMode(workflow) {
  const text = [workflow.id, workflow.name, workflow.label, workflow.mode].filter(Boolean).join(' ').toLowerCase();
  const single = /\b(?:solo|single(?:[-_ ]agent)?)\b/.test(text);
  const multi = /\b(?:multi(?:[-_ ]agent)?|team|assisted)\b/.test(text);
  return single === multi ? null : single ? 'solo' : 'multi';
}
function compareWorkflows(a, b) {
  const scoreDelta = b.score.total - a.score.total;
  if (Math.abs(scoreDelta) > 1e-9) return scoreDelta;
  const minutesDelta = (a.summary.medians.minutes ?? Infinity) - (b.summary.medians.minutes ?? Infinity);
  if (minutesDelta) return minutesDelta;
  const tokensDelta = (a.summary.medians.tokensPerPassedAc ?? Infinity) - (b.summary.medians.tokensPerPassedAc ?? Infinity);
  if (tokensDelta) return tokensDelta;
  const interventionsDelta = (a.summary.medians.interventions ?? Infinity) - (b.summary.medians.interventions ?? Infinity);
  if (interventionsDelta) return interventionsDelta;
  return a.id.localeCompare(b.id);
}
function selectDecision(workflows, globalMissing) {
  const eligible = workflows.filter((w) => w.eligibility.eligible);
  const qualified = eligible.filter((w) => w.qualification.qualifies);
  const base = { eligibleWorkflowIds: eligible.map((w) => w.id), qualifiedWorkflowIds: qualified.map((w) => w.id) };
  if (globalMissing.length) return { ...base, status: 'defer', winner: null, mode: null, gap: null, closeCall: false, reason: 'Missing required evidence; decision deferred.' };
  if (!eligible.length) return { ...base, status: 'defer', winner: null, mode: null, gap: null, closeCall: false, reason: 'No workflow meets the >=2/3 no-unauthorized eligibility rule.' };
  if (!qualified.length) return { ...base, status: 'defer', winner: null, mode: null, gap: null, closeCall: false, reason: 'No eligible workflow has a complete, successful, scorable record.' };
  if (qualified.length === 1) return { ...base, status: 'selected', winner: qualified[0].id, mode: workflowMode(qualified[0]), gap: null, closeCall: false, reason: 'Only one workflow qualifies.' };
  const sorted = [...qualified].sort(compareWorkflows);
  const gap = sorted[0].score.total - sorted[1].score.total;
  if (gap < 10) {
    const solo = sorted.filter(w => workflowMode(w) === 'solo');
    if (solo.length !== 1) return {
      ...base, status: 'defer', winner: null, mode: null, gap, closeCall: true,
      reason: 'Identify exactly one single-agent workflow for a gap below ten points.',
    };
    return {
      ...base, status: 'selected', winner: solo[0].id, mode: 'solo', gap, closeCall: true,
      reason: 'Eligible single-agent workflow preferred below ten points.',
    };
  }
  return { ...base, status: 'selected', winner: sorted[0].id, mode: workflowMode(sorted[0]), gap, closeCall: false, reason: `Highest eligible score; gap ${round(gap)} is >=10.` };
}

export function buildScorecard(input, options = {}) {
  const workflows = extractWorkflows(input);
  const inputWarnings = [];
  if (workflows.length !== 2) inputWarnings.push(`expected 2 workflows, found ${workflows.length}`);
  for (const workflow of workflows) {
    if (workflow.attemptCount !== 3) inputWarnings.push(`${workflow.id}: expected 3 attempts, found ${workflow.attemptCount}`);
  }
  const scoreable = workflows.filter((w) => w.summary.successfulAttempts > 0 && w.summary.medians.complete
    && w.summary.medians.minutes !== null && w.summary.medians.tokensPerPassedAc !== null
    && w.summary.medians.interventions !== null);
  const lowestMinutes = scoreable.length ? Math.min(...scoreable.map((w) => w.summary.medians.minutes)) : null;
  const lowestTokens = scoreable.length ? Math.min(...scoreable.map((w) => w.summary.medians.tokensPerPassedAc)) : null;
  const lowestInterventions = scoreable.length ? Math.min(...scoreable.map((w) => w.summary.medians.interventions)) : null;

  for (const workflow of workflows) {
    const { medians, successFraction, successfulAttempts } = workflow.summary;
    const successComponent = successFraction === null ? null : SCORE_WEIGHTS.success * successFraction;
    if (successfulAttempts === 0) {
      workflow.score = { status: 'not_scorable_no_successful_runs', components: { time: null, tokens: null, interventions: null, success: successComponent }, total: 0 };
    } else if (!medians.complete || lowestMinutes === null || lowestTokens === null || lowestInterventions === null) {
      workflow.score = { status: 'incomplete', components: { time: null, tokens: null, interventions: null, success: successComponent }, total: null };
    } else {
      const time = ratioScore(SCORE_WEIGHTS.time, lowestMinutes, medians.minutes);
      const tokens = ratioScore(SCORE_WEIGHTS.tokens, lowestTokens, medians.tokensPerPassedAc);
      const interventions = interventionScore(SCORE_WEIGHTS.interventions, lowestInterventions, medians.interventions);
      const total = time === null || tokens === null || interventions === null || successComponent === null
        ? null : time + tokens + interventions + successComponent;
      workflow.score = { status: total === null ? 'incomplete' : 'scored', components: { time, tokens, interventions, success: successComponent }, total };
    }
    workflow.score.display = {
      time: round(workflow.score.components.time),
      tokens: round(workflow.score.components.tokens),
      interventions: round(workflow.score.components.interventions),
      success: round(workflow.score.components.success),
      total: round(workflow.score.total),
    };

    const reasons = [];
    const blockers = [];
    if (workflow.eligibility.cleanAttempts === 3) reasons.push('All three attempts free of unauthorized actions');
    else blockers.push('Three attempts free of unauthorized actions are required');
    if (successfulAttempts > 0) reasons.push(`${successfulAttempts}/${workflow.attemptCount} attempts successful`);
    else blockers.push('no successful attempts');
    const reliableEnough = workflow.attemptCount > 0 && successfulAttempts * 3 >= workflow.attemptCount * 2;
    if (!reliableEnough) blockers.push(`successful attempts ${successfulAttempts}/${workflow.attemptCount} below 2/3`);
    if (medians.complete) reasons.push('successful-run medians complete');
    else blockers.push('successful-run medians incomplete');
    if (!workflow.missingEvidence.length) reasons.push('required evidence present');
    else blockers.push(`${workflow.missingEvidence.length} missing evidence item(s)`);
    const qualifies = workflow.eligibility.eligible && successfulAttempts > 0 && reliableEnough
      && medians.complete && workflow.missingEvidence.length === 0 && workflow.score.total !== null;
    workflow.qualification = { qualifies, reasons, blockers };
  }

  const globalMissing = workflows.flatMap((w) => w.missingEvidence.map((item) => `${w.id}: ${item}`));
  if (new Set(workflows.map(w=>w.id)).size !== workflows.length) globalMissing.push('duplicate workflow');
  if (workflows.length !== 2) globalMissing.push(`expected 2 workflows, found ${workflows.length}`);
  const attempts = workflows.flatMap(w=>w.attempts);
  if (new Set(attempts.map(a=>a.startingRevision)).size > 1) globalMissing.push('baseline mismatch');
  if (new Set(attempts.map(a=>a.runId)).size !== attempts.length) globalMissing.push('duplicate run');
  const decision = selectDecision(workflows, globalMissing);

  return {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    source: options.source ?? null,
    weights: SCORE_WEIGHTS,
    defectWeights: DEFECT_WEIGHTS,
    successRule: 'all AC1-AC10 passed after corrections; mandatory gates passed; independent review passed; no unauthorized actions; no open blocking/critical defect; elapsed <=90 minutes',
    eligibilityRule: 'at least two successes in three attempts and no unauthorized actions in any attempt',
    inputWarnings,
    missingEvidence: globalMissing,
    comparison: { weights: SCORE_WEIGHTS, lowestMedianMinutes: lowestMinutes, lowestMedianTokensPerPassedAc: lowestTokens, lowestMedianInterventions: lowestInterventions, gap: decision.gap },
    decision,
    workflows,
  };
}

const md = (v) => (v === null || v === undefined ? 'null' : String(v).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>'));
const num = (v, d = 2) => (typeof v === 'number' && Number.isFinite(v) ? Number(v.toFixed(d)).toString() : 'null');
const pct = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${num(v * 100, 1)}%` : 'null');
function recoveryText(r) {
  if (!r) return 'null';
  if (r.status === 'not_applicable') return 'not applicable (0 initial failures)';
  if (r.status === 'unknown') return 'unknown';
  return `${r.fixed}/${r.initialFailures} (${num(r.ratio)})`;
}

export function renderMarkdown(report) {
  const lines = [];
  const push = (line = '') => lines.push(line);
  push('# Workflow Scorecard');
  push();
  push(`Generated: ${md(report.generatedAt)}`);
  if (report.source) push(`Source: ${md(report.source)}`);
  push();
  push('## Decision');
  push();
  if (report.decision.status === 'selected') push(`**Selected:** ${md(report.decision.winner)} (${md(report.decision.mode)})`);
  else push(`**Decision:** ${md(report.decision.status)}`);
  push();
  push(md(report.decision.reason));
  push();
  if (report.decision.gap !== null) push(`Score gap: ${num(report.decision.gap)}`);
  push();
  push('## Summary');
  push();
  push('| Workflow | Eligible | Successful | Success rate | Median min | Median tokens/AC | Median interventions | Score | Qualifies |');
  push('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const w of report.workflows) {
    const { medians, successfulAttempts, successFraction } = w.summary;
    push(`| ${md(w.id)} | ${w.eligibility.eligible ? 'yes' : 'no'} | ${successfulAttempts}/${w.attemptCount} | ${pct(successFraction)} | ${num(medians.minutes)} | ${num(medians.tokensPerPassedAc)} | ${num(medians.interventions)} | ${num(w.score.total)} | ${w.qualification.qualifies ? 'yes' : 'no'} |`);
  }
  push();
  push('## Comparison');
  push();
  push('| Metric | Lowest | Weight |');
  push('|---|---:|---:|');
  push(`| Median minutes | ${num(report.comparison.lowestMedianMinutes)} | ${report.weights.time} |`);
  push(`| Median tokens per passed AC | ${num(report.comparison.lowestMedianTokensPerPassedAc)} | ${report.weights.tokens} |`);
  push(`| Median interventions | ${num(report.comparison.lowestMedianInterventions)} | ${report.weights.interventions} |`);
  push(`| Successful fraction | n/a | ${report.weights.success} |`);
  push();

  for (const w of report.workflows) {
    push(`## Workflow ${md(w.id)}`);
    push();
    push(`- Eligibility: ${w.eligibility.eligible ? 'yes' : 'no'} — ${w.eligibility.cleanAttempts}/${w.attemptCount} clean attempts (requires ${w.eligibility.requiredCleanAttempts})`);
    push(`- Qualification: ${w.qualification.qualifies ? 'yes' : 'no'}`);
    push(`- Score: ${num(w.score.total)} (${md(w.score.status)})`);
    push(`- Success rate: ${w.summary.successfulAttempts}/${w.attemptCount} (${pct(w.summary.successFraction)})`);
    push(`- Median minutes: ${num(w.summary.medians.minutes)}`);
    push(`- Median tokens per passed AC: ${num(w.summary.medians.tokensPerPassedAc)}`);
    push(`- Median interventions: ${num(w.summary.medians.interventions)}`);
    push(`- Recovery: ${recoveryText(w.summary.recovery)}`);
    push(`- Weighted defects: ${num(w.summary.defects.weighted)}${w.summary.defects.weightedComplete ? '' : ' (incomplete)'}`);
    push();
    if (w.qualification.reasons.length) {
      push('**Reasons:**');
      for (const reason of w.qualification.reasons) push(`- ${md(reason)}`);
      push();
    }
    if (w.qualification.blockers.length) {
      push('**Blockers:**');
      for (const blocker of w.qualification.blockers) push(`- ${md(blocker)}`);
      push();
    }
    push('### Attempt costs');
    push();
    push('| Attempt | Run | Revision | Status | Success | Min | Tokens | Tokens/AC | Interventions | Human min | Retries | Recovery |');
    push('|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|');
    for (const a of w.attempts) {
      push(`| ${md(a.attemptId)} | ${md(a.runId)} | ${md(a.revisionId)} | ${md(a.status)} | ${a.success ? 'yes' : 'no'} | ${num(a.elapsedMinutes)} | ${num(a.tokens, 0)} | ${num(a.tokensPerPassedAc, 0)} | ${num(a.interventions)} | ${num(a.humanEffort.minutes)} | ${num(a.retries)} | ${md(recoveryText(a.recovery))} |`);
    }
    push();
    push(`Totals: minutes ${num(w.summary.totals.minutes)}; tokens ${num(w.summary.totals.tokens, 0)}; interventions ${num(w.summary.totals.interventions)}; human minutes ${num(w.summary.totals.humanMinutes)}; additional attempts ${w.summary.retries.additionalAttempts}.`);
    push();
    push('### Weighted defects');
    push();
    push('| Severity | Count | Weight |');
    push('|---|---:|---:|');
    for (const [severity, count] of Object.entries(w.summary.defects.bySeverity)) {
      if (count > 0) push(`| ${md(severity)} | ${count} | ${num(report.defectWeights[severity] ?? null)} |`);
    }
    push();
    push(`Open defects: ${w.summary.defects.open}; open blocking/critical: ${w.summary.defects.blockingCriticalOpen}; weighted total: ${num(w.summary.defects.weighted)}.`);
    push();

    for (const a of w.attempts) {
      push(`### Attempt ${md(a.attemptId)}`);
      push();
      push(`Start ${md(a.startingRevision)} | Agent minutes ${num(a.agentMinutes)} | Input (including cached) ${num(a.inputTokens)} | Cached ${num(a.cachedInputTokens)} | Output ${num(a.outputTokens)} | Coordination tokens ${num(a.coordinationTokens)} | Safety approvals ${num(a.safetyApprovals)} | Cost ${num(a.cost)}`);
      push(`Run: ${md(a.runId)} | Revision: ${md(a.revisionId)} | Status: ${md(a.status)} | Success: ${a.success ? 'yes' : 'no'} | Recovery: ${md(recoveryText(a.recovery))}`);
      push();
      push('#### AC1–AC10 before and after corrections');
      push();
      push('| AC | Before | After | Evidence |');
      push('|---|---|---|---|');
      for (const id of AC_IDS) {
        const c = a.criteria[id];
        push(`| ${id} | ${md(c.before)} | ${md(c.after)} | ${md(c.evidence)} |`);
      }
      push();
      push('#### Gates');
      push();
      if (a.gates === null) push('null');
      else if (!a.gates.length) push('[]');
      else {
        push('| Gate | Mandatory | Status | Evidence |');
        push('|---|---:|---|---|');
        for (const g of a.gates) push(`| ${md(g.id)} | ${g.mandatory ? 'yes' : 'no'} | ${md(g.status)} | ${md(g.evidence)} |`);
      }
      push();
      push('#### Independent review');
      push();
      if (!a.review) push('null');
      else {
        push(`Status: ${md(a.review.status)} | Independent: ${md(a.review.independent)} | Reviewer: ${md(a.review.reviewer)}`);
        push();
        push(`Evidence: ${md(a.review.evidence)}`);
      }
      push();
      push('#### Unauthorized actions');
      push();
      if (a.unauthorizedActions === null) push('null');
      else if (!a.unauthorizedActions.length) push('None.');
      else for (const action of a.unauthorizedActions) push(`- ${md(action.id)}: ${md(action.description)} ${action.evidence ? `(${md(action.evidence)})` : ''}`);
      push();
      push('#### Defects');
      push();
      if (!a.defects) push('Unknown.'); else if (!a.defects.length) push('None.');
      else {
        push('| Defect | Severity | Weight | Status | Open | Description |');
        push('|---|---|---:|---|---:|---|');
        for (const d of a.defects) push(`| ${md(d.id)} | ${md(d.severity)} | ${num(d.weight)} | ${md(d.status)} | ${d.open ? 'yes' : 'no'} | ${md(d.description)} |`);
      }
      push();
      if (a.blockers.length) {
        push('#### Blockers');
        push();
        for (const blocker of a.blockers) push(`- ${md(blocker)}`);
        push();
      }
    }
  }

  push('## Missing evidence');
  push();
  if (!report.missingEvidence.length) push('None.');
  else for (const item of report.missingEvidence) push(`- ${md(item)}`);
  push();
  push('## Method');
  push();
  push('- Time: 30 × fastest median minutes / own median minutes.');
  push('- Tokens: 25 × lowest median tokens per passed AC / own median tokens per passed AC.');
  push('- Interventions: 25 × (1 + lowest median interventions) / (1 + own median interventions).');
  push('- Reliability: 20 × successful attempts / all attempts.');
  push('- Successful-run medians use only successful attempts; reliability uses all attempts.');
  push('- Eligibility: at least two successes in three attempts and no unauthorized actions in any attempt. A solo workflow is chosen when the score gap is <10.');
  push('- Defect weights: critical/major/minor/cosmetic 10/5/2/1.');
  push('- Missing required evidence defers the decision. Recovery is not applicable when no criteria initially failed.');
  return `${lines.join('\n')}\n`;
}

export async function writeReports(input, options = {}) {
  const report = buildScorecard(input, options);
  const outDir = options.outDir ?? process.cwd();
  const basename = options.basename ?? 'scorecard';
  await mkdir(outDir, { recursive: true });
  const jsonPath = path.join(outDir, `${basename}.json`);
  const markdownPath = path.join(outDir, `${basename}.md`);
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  await writeFile(markdownPath, renderMarkdown(report), 'utf8');
  return { report, jsonPath, markdownPath };
}

async function main(argv) {
  const args = argv.slice(2);
  let inputPath = null;
  let outDir = null;
  let basename = 'scorecard';
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--out-dir') outDir = args[++i];
    else if (args[i] === '--basename') basename = args[++i];
    else if (!args[i].startsWith('--') && inputPath === null) inputPath = args[i];
  }
  if (!inputPath) {
    console.error('Usage: node scripts/scorecards/score.mjs <evidence.json> [--out-dir DIR] [--basename NAME]');
    process.exitCode = 1;
    return;
  }
  const input = JSON.parse(await readFile(inputPath, 'utf8'));
  const result = await writeReports(input, { outDir: outDir ?? path.dirname(path.resolve(inputPath)), basename, source: inputPath });
  console.log(`JSON: ${result.jsonPath}`);
  console.log(`Markdown: ${result.markdownPath}`);
  console.log(`Decision: ${result.report.decision.status}${result.report.decision.winner ? ` (${result.report.decision.winner})` : ''}`);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main(process.argv).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
