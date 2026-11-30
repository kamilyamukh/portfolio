// Run: node --test "app/jarvis/lib/*.test.mjs"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateBlock } from './blocks.ts'

const rows = (n) => Array.from({ length: n }, (_, i) => ({ title: `r${i}` }))

test('valid blocks pass, one per type', () => {
  assert.deepEqual(validateBlock({ type: 'stat', label: ' New ', value: '3', tone: 'ok' }), { type: 'stat', label: 'New', value: '3', tone: 'ok' })
  assert.equal(validateBlock({ type: 'list', title: 'T', rows: rows(2) })?.type, 'list')
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'bar', points: [{ label: 'a', value: 3 }, { label: 'b', value: 5 }] })?.type, 'chart')
  assert.equal(validateBlock({ type: 'timeline', title: 'T', items: [{ when: '2026-11-12T10:00:00Z', label: 'Call' }] })?.type, 'timeline')
  assert.equal(validateBlock({ type: 'profile', name: 'N', facts: [{ label: 'a', value: 'b' }] })?.type, 'profile')
  assert.equal(validateBlock({ type: 'sources', items: [{ title: 'x', url: 'https://a.com/b' }] })?.type, 'sources')
})

test('invalid blocks return null, one per type', () => {
  assert.equal(validateBlock({ type: 'stat', label: 'x' }), null)
  assert.equal(validateBlock({ type: 'list', title: 'T', rows: [] }), null)
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'pie', points: [{ label: 'a', value: 1 }, { label: 'b', value: 2 }] }), null)
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'bar', points: [{ label: 'a', value: 1 }] }), null)
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'bar', points: [{ label: 'a', value: 1 }, { label: 'b', value: NaN }] }), null)
  assert.equal(validateBlock({ type: 'timeline', title: 'T', items: [{ when: 'soon', label: 'x' }] }), null)
  assert.equal(validateBlock({ type: 'profile', name: '', facts: [] }), null)
  assert.equal(validateBlock({ type: 'sources', items: [{ title: 'x', url: 'http://a.com' }] }), null)
  assert.equal(validateBlock({ type: 'sources', items: [{ title: 'x', url: 'javascript:alert(1)' }] }), null)
})

test('unknown type, non-objects and bad tone', () => {
  assert.equal(validateBlock({ type: 'video', src: 'x' }), null)
  assert.equal(validateBlock(null), null)
  assert.equal(validateBlock('stat'), null)
  assert.equal(validateBlock({ type: 'stat', label: 'a', value: 'b', tone: 'loud' }).tone, undefined)
})

test('lists, items and facts are cut to their maximum; strings to 140', () => {
  assert.equal(validateBlock({ type: 'list', title: 'T', rows: rows(9) }).rows.length, 6)
  assert.equal(validateBlock({ type: 'sources', items: Array.from({ length: 8 }, () => ({ title: 't', url: 'https://a.com' })) }).items.length, 5)
  assert.equal(validateBlock({ type: 'profile', name: 'N', facts: Array.from({ length: 8 }, () => ({ label: 'a', value: 'b' })) }).facts.length, 5)
  assert.equal(validateBlock({ type: 'timeline', title: 'T', items: Array.from({ length: 8 }, () => ({ when: '2026-11-12', label: 'x' })) }).items.length, 6)
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'line', points: Array.from({ length: 15 }, (_, i) => ({ label: `${i}`, value: i })) }).points.length, 12)
  assert.equal(validateBlock({ type: 'stat', label: 'x'.repeat(300), value: '1' }).label.length, 140)
})

import { validateScene } from './blocks.ts'

test('v2 chart kinds, series2, legend, max, heat and gauge', () => {
  const pts = [{ label: 'a', value: 1 }, { label: 'b', value: 2 }]
  for (const kind of ['area', 'donut', 'radar', 'funnel']) assert.equal(validateBlock({ type: 'chart', title: 'C', kind, points: pts })?.kind, kind)
  const c = validateBlock({ type: 'chart', title: 'C', kind: 'area', points: pts, series2: [3, 4], legend: ['A', 'B'], max: 9 })
  assert.deepEqual([c.series2, c.legend, c.max], [[3, 4], ['A', 'B'], 9])
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'area', points: pts, series2: [3] }).series2, undefined)
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'gauge', points: [{ label: 'x', value: 7 }], max: 10 })?.kind, 'gauge')
  assert.equal(validateBlock({ type: 'chart', title: 'C', kind: 'bar', points: [{ label: 'x', value: 7 }] }), null)
  const heat = Array.from({ length: 200 }, (_, i) => ({ label: new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), value: i }))
  assert.equal(validateBlock({ type: 'chart', title: 'H', kind: 'heat', points: heat }).points.length, 182)
  assert.equal(validateBlock({ type: 'chart', title: 'H', kind: 'heat', points: pts }), null)
})

test('table: columns 2 to 4, rows cut to 6, cells padded to the columns', () => {
  const t = validateBlock({ type: 'table', title: 'T', columns: ['a', 'b', 'c', 'd', 'e'], rows: Array.from({ length: 9 }, () => ['1', 2]) })
  assert.equal(t.columns.length, 4)
  assert.equal(t.rows.length, 6)
  assert.deepEqual(t.rows[0], ['1', '2', '', ''])
  assert.equal(validateBlock({ type: 'table', title: 'T', columns: ['a'], rows: [['1']] }), null)
  assert.equal(validateBlock({ type: 'table', title: 'T', columns: ['a', 'b'], rows: [] }), null)
  assert.equal(validateBlock({ type: 'table', title: 'T', columns: ['a', 'b'], rows: ['x'] }), null)
})

test('scenes: name checked, focus kept only when valid', () => {
  assert.deepEqual(validateScene({ name: 'day' }), { name: 'day' })
  assert.deepEqual(validateScene({ name: 'globe', focus: { lat: 43.2, lon: 76.9, label: 'Almaty' } }), { name: 'globe', focus: { lat: 43.2, lon: 76.9, label: 'Almaty' } })
  assert.equal(validateScene({ name: 'globe', focus: { lat: 99, lon: 0, label: 'x' } }).focus, undefined)
  assert.equal(validateScene({ name: 'globe', focus: { lat: 1, lon: 2 } }).focus, undefined)
  assert.equal(validateScene({ name: 'network', highlight: ' Durham ' }).highlight, 'Durham')
  assert.equal(validateScene({ name: 'moon' }), null)
  assert.equal(validateScene('globe'), null)
})
