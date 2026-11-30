// Run: node --test "app/jarvis/lib/*.test.mjs"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { datasetsOf, datasetsSql, datasetsSummary, domainOf, shapeNetwork } from './datasets.ts'

const NOW = new Date('2026-11-11T09:00:00Z')
const coords = { 'America/New_York': [40.71, -74.01], 'Europe/London': [51.51, -0.13], 'America/Argentina/Buenos_Aires': [-34.6, -58.45] }
const result = (o) => ({ rows: Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]) })
const base = {
  totals: { sent: 100, replied: 20, bounced: 2, drafts: 3, tasks: 9, new24: 1 },
  daily: [['2026-11-10', 5, 2], ['2026-11-01', 1, 0], ['2020-01-01', 9, 9]],
  stages: [['call', 4], ['declined', 7]],
  campaigns: [['Alpha', 50, 9]],
  geo: [['America/New_York', 30, 6], ['america/new_york', 2, 1], ['Europe/London', 10, 2], ['UTC', 4, 0], ['Mars/Olympus', 1, 0], ['Europe/London', 0, 0]],
  refs: [],
  apps: [['Test College', 'a', 'RD', 'planned', '2027-01-01'], ['Other College', 'b', 'EA', 'submitted', null]],
  calls: [['Call with Ada Lovelace, Wed 10:00 (offered, not confirmed);', '2026-11-11 10:00:00.000000', 'hold', null], ['Call with Bob', '2026-11-11 12:00:00.000000', 'call', 'zoom']],
  due_tasks: [['Send the note', '2026-11-15']],
  due_apps: [['Test College', '2026-11-12']],
}

test('the SQL is one SELECT that names every piece', () => {
  const s = datasetsSql()
  assert.match(s, /^SELECT/)
  assert.equal(s.includes(';'), false)
  assert.ok(!/\b(insert|update|delete|drop|pragma|attach)\b/i.test(s))
  for (const k of ['totals', 'daily', 'stages', 'campaigns', 'geo', 'refs', 'apps', 'calls', 'due_tasks', 'due_apps']) assert.ok(s.includes(`'${k}'`), k)
})

test('datasetsOf shapes every field', () => {
  const d = datasetsOf(result(base), coords, NOW)
  assert.deepEqual(d.totals, { sent: 100, replied: 20, bounced: 2, draftsWaiting: 3, tasksOpen: 9, newReplies24h: 1 })
  assert.equal(d.activity.length, 30)
  assert.equal(d.activity.at(-1).date, '2026-11-11')
  assert.deepEqual(d.activity.find((a) => a.date === '2026-11-10'), { date: '2026-11-10', sent: 5, replied: 2 })
  assert.equal(d.heat.length, 182)
  assert.equal(d.heat.find((h) => h.date === '2026-11-10').count, 7)
  assert.equal(d.heat.some((h) => h.date === '2020-01-01'), false)
  assert.deepEqual(d.stages[0], { stage: 'call', count: 4 })
  assert.equal(d.applications[1].deadline, null)
  assert.deepEqual(d.calls.map((c) => [c.label, c.confirmed, c.platform]), [['Ada Lovelace', false, null], ['Bob', true, 'zoom']])
  assert.equal(d.calls[1].startsAtUtc, '2026-11-11T12:00:00Z')
  assert.deepEqual(d.deadlines.map((x) => x.kind), ['application', 'task'])
})

test('geo: coordinates, labels, case-insensitive merge, unknown zones skipped', () => {
  const g = datasetsOf(result(base), coords, NOW).geo
  assert.deepEqual(g.map((x) => x.tz), ['America/New_York', 'Europe/London'])
  assert.deepEqual(g[0], { tz: 'America/New_York', label: 'New York', lat: 40.71, lon: -74.01, sent: 32, replied: 7 })
  assert.equal(datasetsOf(result({ ...base, geo: [['America/Argentina/Buenos_Aires', 1, 0]] }), coords, NOW).geo[0].label, 'Buenos Aires')
})

test('network: people, places, at most max nodes, no webmail place', () => {
  assert.equal(domainOf('x@cs.rwth-aachen.de'), 'rwth-aachen.de')
  assert.equal(domainOf('x@med.cam.ac.uk'), 'cam.ac.uk')
  assert.equal(domainOf('x@gmail.com'), null)
  const refs = Array.from({ length: 40 }, (_, i) => [100 + i, `Person ${i}`, `p${i}@uni${i % 7}.edu`, 1 + i, `Root ${i}`, `r${i}@other${i % 5}.edu`])
  const n = shapeNetwork(refs, 60)
  assert.ok(n.nodes.length <= 60 && n.nodes.length > 20)
  const ids = new Set(n.nodes.map((x) => x.id))
  assert.ok(n.edges.every((e) => ids.has(e.from) && ids.has(e.to)))
  assert.ok(n.nodes.some((x) => x.kind === 'place') && n.nodes.some((x) => x.kind === 'person'))
  const w = shapeNetwork([[2, 'Ann', 'ann@gmail.com', 1, 'Bo', 'bo@mit.edu']])
  assert.deepEqual(w.nodes.map((x) => x.id).sort(), ['d:mit.edu', 'p1', 'p2'])
  assert.ok(w.edges.some((e) => e.from === 'p1' && e.to === 'p2'))
})

test('malformed results give null, missing pieces give empty lists', () => {
  assert.equal(datasetsOf(null, coords), null)
  assert.equal(datasetsOf({ rows: [['totals', '{bad']] }, coords), null)
  assert.equal(datasetsOf(result({ stages: [] }), coords), null)
  const d = datasetsOf(result({ totals: base.totals }), coords, NOW)
  assert.deepEqual([d.geo, d.campaigns, d.applications, d.calls, d.deadlines, d.network.nodes], [[], [], [], [], [], []])
})

test('the summary is small and holds the grounding facts', () => {
  const d = datasetsOf(result(base), coords, NOW)
  const s = datasetsSummary(d)
  assert.ok(s.length < 1500)
  for (const part of ['New York', 'Alpha', 'declined', 'planned', '11-10 5/2']) assert.ok(s.includes(part), part)
})
