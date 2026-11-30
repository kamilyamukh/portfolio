// Run: node --test "app/jarvis/lib/*.test.mjs"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateBlock, validateScene } from './blocks.ts'
import { createParser } from './parser.ts'

/** Feeds `text` in one piece and one character at a time; both must agree. */
function run(text) {
  const whole = []
  const p = createParser((e) => whole.push(e), validateBlock, validateScene)
  p.push(text)
  p.end()
  const chars = []
  const q = createParser((e) => chars.push(e), validateBlock, validateScene)
  for (const c of text) q.push(c)
  q.end()
  assert.deepEqual(chars, whole)
  return whole
}

test('speech, a block after it, then more speech', () => {
  const ev = run('Three replies, sir. <show>{"type":"stat","label":"New replies","value":"3"}</show>Two need you.')
  assert.deepEqual(ev, [
    { type: 'speech', id: 0, text: 'Three replies, sir.' },
    { type: 'show', after: 0, block: { type: 'stat', label: 'New replies', value: '3' } },
    { type: 'speech', id: 1, text: 'Two need you.' },
  ])
})

test('a block before any text has after -1', () => {
  const ev = run('<show>{"type":"stat","label":"A","value":"1"}</show>Done, sir.')
  assert.equal(ev[0].type, 'show')
  assert.equal(ev[0].after, -1)
  assert.equal(ev[1].id, 0)
})

test('a dot between digits does not end a sentence', () => {
  const ev = run('Version 3.5 is out. Done.')
  assert.deepEqual(ev.map((e) => e.text), ['Version 3.5 is out.', 'Done.'])
})

test('pending text is flushed when a tag opens', () => {
  const ev = run('Checking now<show>{"type":"stat","label":"A","value":"1"}</show>')
  assert.deepEqual(ev.map((e) => e.type), ['speech', 'show'])
  assert.equal(ev[1].after, 0)
})

test('broken JSON and unknown types emit nothing, speech continues', () => {
  const ev = run('One. <show>{"type":"stat",</show>Two. <show>{"type":"video"}</show>Three.')
  assert.deepEqual(ev.map((e) => e.text), ['One.', 'Two.', 'Three.'])
  assert.ok(ev.every((e) => e.type === 'speech'))
})

test('remember emits a remember event', () => {
  const ev = run('Noted, sir. <remember>Owner studies in Almaty</remember>')
  assert.deepEqual(ev[1], { type: 'remember', text: 'Owner studies in Almaty' })
})

test('markdown marks are stripped and no angle bracket is ever spoken', () => {
  const ev = run('**Bold** `code` # head. 2 < 3 and a > b. <b>x</b> ok. <show>{"type":"stat","label":"A","value":"1"} never closed')
  const speech = ev.filter((e) => e.type === 'speech')
  assert.ok(speech.length >= 3)
  for (const s of speech) assert.doesNotMatch(s.text, /[<>*#`]/)
  assert.equal(speech[0].text, 'Bold code head.')
})

test('a stray less-than at the very end is flushed as text', () => {
  assert.deepEqual(run('Odd <').map((e) => e.text), ['Odd'])
})

test('a scene after a sentence, a tag split across chunks (run feeds one character at a time)', () => {
  const ev = run('Almaty, sir. <scene>{"name":"globe","focus":{"lat":43.24,"lon":76.89,"label":"Almaty"}}</scene><show>{"type":"stat","label":"A","value":"1"}</show>Cold.')
  assert.deepEqual(ev[1], { type: 'scene', after: 0, scene: { name: 'globe', focus: { lat: 43.24, lon: 76.89, label: 'Almaty' } } })
  assert.deepEqual(ev.map((e) => e.type), ['speech', 'scene', 'show', 'speech'])
})

test('a scene before any text has after -1; invalid scenes are dropped and speech goes on', () => {
  assert.equal(run('<scene>{"name":"day"}</scene>Morning.')[0].after, -1)
  const ev = run('One. <scene>{"name":"moon"}</scene>Two. <scene>{"name":</scene>Three. <scene>{"name":"day"} never closed')
  assert.deepEqual(ev.map((e) => e.type), ['speech', 'speech', 'speech'])
})
