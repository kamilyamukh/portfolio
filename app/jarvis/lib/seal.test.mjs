// Run: node --test "app/jarvis/lib/*.test.mjs"
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { seal, unseal } from './seal.ts'

test('a sealed value comes back', () => {
  assert.deepEqual(unseal(seal({ a: 1, b: 'x' }, 60, 's1'), 's1'), { a: 1, b: 'x' })
})

test('a tampered, foreign, expired or missing token unseals to null', () => {
  const t = seal({ a: 1 }, 60, 's1')
  const flipped = t.slice(0, -2) + (t.endsWith('A') ? 'B' : 'A') + t.slice(-1)
  assert.equal(unseal(flipped, 's1'), null)
  assert.equal(unseal(t, 's2'), null)
  assert.equal(unseal(seal({ a: 1 }, -1, 's1'), 's1'), null)
  assert.equal(unseal(undefined, 's1'), null)
  assert.equal(unseal('not-a-token', 's1'), null)
})
