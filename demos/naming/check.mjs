// Run: node demos/naming/check.mjs
// Checks the invented run in index.tsx against the game's rules, as far as the
// file lets it: it holds player 0's starting memory and every round's names and
// pairings, not the other 23 players' memories.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const src = readFileSync(new URL('./index.tsx', import.meta.url), 'utf8')
const grab = (name) => new Function(`return ${new RegExp(`const ${name}[^=]*= ([\\s\\S]*?)\\n(?=const |\\n)`).exec(src)[1]}`)()
const SEED = grab('SEED')
const SAYS = grab('SAYS')
const PAIRS = grab('PAIRS')

const P = 24, M = 12, CUT = Math.ceil(M - M / Math.log(M) - 1e-9)
assert.equal(CUT, 8)
assert.equal(SEED.length, M)
assert.equal(SAYS.length, PAIRS.length)
assert.ok(SAYS.every((s) => s.length === P && /^[RTMK]+$/.test(s)))

// every round is a perfect matching of the 24 players
PAIRS.forEach((round) => {
  const seen = round.flat().sort((a, b) => a - b)
  assert.deepEqual(seen, [...Array(P).keys()])
})

// the opening round shows four names; the last round is one name
assert.equal(new Set(SAYS[0]).size, 4)
assert.equal(new Set(SAYS.at(-1)).size, 1)
assert.ok(SAYS.slice(0, -1).every((s) => new Set(s).size > 1), 'agreement comes only in the last round')

// player 0: update the memory as the paper does, and check the threshold rule
let mem = [...SEED] // newest first
SAYS.forEach((say, r) => {
  const count = (n) => mem.filter((c) => c === n).length
  const top = [...new Set(mem)].sort((a, b) => count(b) - count(a))[0]
  if (count(top) >= CUT) assert.equal(say[0], top, `round ${r + 1}: player 0 holds ${CUT} of ${M} and must say it`)
  else assert.ok(mem.includes(say[0]), `round ${r + 1}: player 0 says a name it remembers`)
  const pair = PAIRS[r].find((p) => p.includes(0))
  const heard = say[pair[0] === 0 ? pair[1] : pair[0]]
  if (say[0] !== heard) mem.splice(mem.lastIndexOf(say[0]), 1)
  mem = [heard, ...mem].slice(0, M)
})
assert.equal(mem.join(''), 'R'.repeat(M), 'player 0 ends with 12 of 12 ROKA')
console.log('naming run: ok,', SAYS.length, 'rounds')
