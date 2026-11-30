// Run: node --test "app/jarvis/lib/*.test.mjs"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RA_READ_TOOLS, buildInput, buildInstructions, isBriefing } from './prompt.ts'

const req = {
  text: 'hi', lang: 'en', history: [{ role: 'user', text: 'a' }, { role: 'assistant', text: 'b' }],
  memory: ['Owner studies in Almaty'], tz: 'Asia/Almaty', now: '2026-11-11T09:00:00Z', lastBriefAt: '2026-11-10T08:00:00Z',
}

test('RA_READ_TOOLS holds only reading tools, exactly 18', () => {
  assert.equal(RA_READ_TOOLS.length, 18)
  assert.equal(new Set(RA_READ_TOOLS).size, 18)
  for (const t of RA_READ_TOOLS) {
    assert.ok(/^(list_|get_|kb_list$|kb_get$|kb_history$)/.test(t) || t === 'whoami' || t === 'query', t)
  }
})

test('isBriefing', () => {
  for (const t of ['че там джарвис', 'Что там, Джарвис?', "what's up, Jarvis", 'Brief me', 'briefing', 'Сводка']) assert.equal(isBriefing(t), true, t)
  for (const t of ["what's up with the Stanford reply", 'what is the weather', 'сколько писем от Стэнфорда']) assert.equal(isBriefing(t), false, t)
})

test('instructions carry the facts the model needs', () => {
  const s = buildInstructions(req, true)
  for (const part of ['sir', 'Asia/Almaty', '2026-11-11T09:00:00Z', 'Owner studies in Almaty', '<show>', '<remember>', 'English']) assert.ok(s.includes(part), part)
  assert.ok(/linked|connected/i.test(s))
  assert.ok(!s.includes('FOUR PARTS'))
})

test('Russian, not linked and briefing variants', () => {
  assert.ok(buildInstructions({ ...req, lang: 'ru' }, true).includes('Russian'))
  assert.ok(/NOT linked/.test(buildInstructions(req, false)))
  const b = buildInstructions({ ...req, text: 'brief me' }, true)
  assert.ok(b.includes('2026-11-10T08:00:00Z') && /four/i.test(b))
})

test('buildInput is history then the question', () => {
  assert.deepEqual(buildInput(req), [
    { type: 'message', role: 'user', content: 'a' },
    { type: 'message', role: 'assistant', content: 'b' },
    { type: 'message', role: 'user', content: 'hi' },
  ])
})

test('v2 prompt names every scene, chart kind and block, and carries scene data', () => {
  const s = buildInstructions(req, true, null, null, '{"scene_data":{"top_places":["Test City 3/1"]}}')
  for (const part of ['<scene>', 'globe', 'command', 'network', 'day', 'admissions', 'focus', 'area', 'donut', 'radar', 'gauge', 'funnel', 'heat', '"table"', 'series2', 'Test City 3/1']) assert.ok(s.includes(part), part)
  assert.ok(!buildInstructions(req, true).includes('SCENE DATA'))
})

test('a briefing opens the day scene itself, or leaves it to the server', () => {
  assert.ok(/day scene/.test(buildInstructions({ ...req, text: 'brief me' }, true)))
  assert.ok(/day scene is already open/.test(buildInstructions({ ...req, text: 'brief me' }, true, { data: '{}', said: 'Hi.' })))
})
