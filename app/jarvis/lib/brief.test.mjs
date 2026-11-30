// Run: node --test "app/jarvis/lib/*.test.mjs"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { briefOpening, briefSql, digestOf, plural, sinceUtc, toZone } from './brief.ts'

const NOW = new Date('2026-11-11T12:00:00Z')

test('since is the last briefing, a day back without one, and never more than a week back', () => {
  assert.equal(sinceUtc('2026-11-11T08:30:00.000Z', NOW), '2026-11-11 08:30:00')
  assert.equal(sinceUtc(undefined, NOW), '2026-11-10 12:00:00')
  assert.equal(sinceUtc('2026-01-01T00:00:00Z', NOW), '2026-11-04 12:00:00')
  assert.equal(sinceUtc('not a date', NOW), '2026-11-10 12:00:00')
  assert.equal(sinceUtc('2030-01-01T00:00:00Z', NOW), '2026-11-11 12:00:00')
})

test('the SQL is one read-only statement and refuses a since it did not format', () => {
  const sql = briefSql('2026-11-10 12:00:00')
  assert.match(sql, /^SELECT /)
  assert.ok(!sql.includes(';'))
  assert.ok(!/\b(insert|update|delete|drop|alter|attach|pragma)\b/i.test(sql))
  assert.throws(() => briefSql("2026-11-10' OR 1=1 --"))
})

test('the query result becomes one object, and an odd shape becomes null', () => {
  assert.deepEqual(digestOf({ columns: ['k', 'v'], rows: [['tasks', '{"open":3}'], ['calls_next_48h', '[]']] }), { tasks: { open: 3 }, calls_next_48h: [] })
  assert.equal(digestOf({ rows: [] }), null)
  assert.equal(digestOf({ rows: [['tasks', '{broken']] }), null)
  assert.equal(digestOf('nope'), null)
})

test('database time becomes wall-clock time in the owner zone', () => {
  assert.equal(toZone('2026-11-11 10:00:00.000000', 'Asia/Almaty'), '2026-11-11T15:00')
  assert.equal(toZone('2026-11-11 22:30:00', 'Asia/Almaty'), '2026-11-12T03:30')
  assert.equal(toZone('garbage', 'Asia/Almaty'), null)
  assert.equal(toZone('2026-11-11 10:00:00', 'Not/AZone'), null)
})

test('Russian plurals', () => {
  assert.deepEqual([1, 2, 5, 11, 21, 104].map((n) => plural(n, 'звонок', 'звонка', 'звонков')), ['звонок', 'звонка', 'звонков', 'звонков', 'звонок', 'звонка'])
})

test('the opening is one sentence plus a stat and a timeline built from the digest', () => {
  const digest = {
    new_replies: { count: 3, latest: [{ name: 'Joanna Wardlaw', stage: 'declined' }] },
    calls_next_48h: [
      { title: 'Call with Libkin and Martens, Wed 11 Nov 18:00 Beijing: offered, not confirmed', kind: 'hold', starts_at_utc: '2026-11-11 10:00:00.000000' },
      { title: 'Call with Ben Baker, Wed Nov 11 22:00 Beijing', kind: 'call', starts_at_utc: '2026-11-11 14:00:00.000000' },
    ],
  }
  const en = briefOpening(digest, 'en', 'Asia/Almaty')
  assert.equal(en.text, '3 new replies, sir, and 2 calls in the next two days.')
  assert.deepEqual(en.blocks[0], { type: 'stat', label: 'New replies', value: '3', delta: 'Joanna Wardlaw · declined', tone: 'ok' })
  assert.deepEqual(en.blocks[1].items, [
    { when: '2026-11-11T15:00', label: 'Libkin and Martens (unconfirmed)', tone: 'warn' },
    { when: '2026-11-11T19:00', label: 'Ben Baker', tone: 'ok' },
  ])
  assert.equal(briefOpening(digest, 'ru', 'Asia/Almaty').text, '3 новых ответа, сэр, и 2 звонка в ближайшие два дня.')
  const empty = briefOpening({}, 'en', 'Asia/Almaty')
  assert.equal(empty.text, 'No new replies, sir, and no calls in the next two days.')
  assert.equal(empty.blocks.length, 1)
})
