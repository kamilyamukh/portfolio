'use client'

import { Icon as Iconify } from '@iconify/react/offline'
import userIcon from '@iconify-icons/hugeicons/user'
import { Badge, Connector, Count, Roll, Stage, type Act } from '@/kit'
import '../look.css'
import './naming.css'

// The naming game in one scene: 24 players on a ring, every round they pair
// off and each says a name. Four made-up names are in use at the start; the
// ring recolors round by round until all 24 say ROKA ("Agreed"). One player
// (marked, on the right) shows its memory of 12 names, grouped by name, with
// the notch at 8 of 12: when a name fills 8 slots the player says it every
// time (the paper's threshold). Started from the stageshow golds `subscriptions`
// (a system story, no cursor, counters rolling), `many-of-one` (one thing
// repeated, one in focus) and `payout-flow` (slow overlapping arrivals), laid
// out like `demos/recount` (one surface inset a gutter, running off the foot).
// Plays once when it scrolls into view and holds on the payoff.
//
// The run is illustrative, not a result: names, pairings and the round it ends
// on (12) are invented. It was played with the paper's rules, memory of 12 and
// the threshold of 8, and is checked by check.mjs. The one real number is the
// last caption: Qwen 14B groups of 24 players, 14.4 rounds on average.

type S = { round: number; talk: boolean; heard: boolean; agreed: boolean }
const START: S = { round: 1, talk: true, heard: false, agreed: false }
const ROUNDS = 12
const END: S = { round: ROUNDS, talk: false, heard: true, agreed: true }

// R = ROKA, T = TEVI, M = MULO, K = KEPI; names are made up in the paper's style
const L = 'RTMK'
const NAMES = ['ROKA', 'TEVI', 'MULO', 'KEPI']
const PLAYERS = 24
const SLOTS = 12
const THRESHOLD = 8

// Player 0's memory when the run starts (newest first), then what each of the
// 24 players says in each of the 12 rounds, then who meets whom
const SEED = 'TTTMRRMMTTRM'
const SAYS = [
  'TRRRRKKRTTMRMRRRKMRRMRTT',
  'RRRTRRRRTTRRTRTRRTRKTRMR',
  'TRRRMRMRRRTRRRRRRRRRKRTR',
  'TRRRKRTRRRRRRRRRRRRRRRRT',
  'TRMTRRKRRTRRRRTRRRRTTRRR',
  'RRRKRRRRMRRTRRRRMRRRRRRM',
  'RRRTMRRRRRRRRRRRRRTRRRRR',
  'RRRRTRKRKRRRRRRRRRRRRRRR',
  'RRRTRRRRRRRRRRRRRRRRRRRR',
  'RRRRRRRRRTRRRRRRRTRRRRRR',
  'RRRRRRRRRMRRRRRRRRRRRRRR',
  'RRRRRRRRRRRRRRRRRRRRRRRR',
]
const PAIRS: [number, number][][] = [
  [[12, 22], [6, 4], [5, 23], [9, 8], [21, 7], [20, 16], [2, 11], [3, 17], [0, 15], [19, 13], [1, 14], [18, 10]],
  [[1, 5], [18, 10], [11, 9], [6, 12], [20, 21], [17, 4], [8, 2], [23, 13], [3, 19], [14, 7], [15, 0], [16, 22]],
  [[12, 17], [9, 15], [21, 2], [18, 23], [8, 4], [7, 16], [19, 22], [14, 10], [11, 1], [3, 5], [13, 0], [20, 6]],
  [[10, 8], [11, 22], [2, 0], [15, 16], [6, 3], [23, 9], [5, 18], [7, 12], [14, 19], [21, 17], [13, 1], [4, 20]],
  [[7, 4], [3, 17], [6, 16], [9, 10], [1, 5], [20, 18], [2, 8], [11, 19], [14, 13], [15, 23], [12, 0], [21, 22]],
  [[12, 15], [1, 21], [22, 0], [20, 7], [2, 19], [10, 13], [6, 17], [3, 11], [14, 4], [8, 18], [9, 16], [23, 5]],
  [[12, 4], [14, 17], [6, 5], [9, 22], [11, 7], [1, 3], [13, 0], [21, 19], [15, 10], [23, 20], [2, 18], [16, 8]],
  [[16, 4], [10, 22], [7, 15], [21, 9], [13, 18], [19, 3], [11, 0], [8, 17], [1, 20], [14, 2], [23, 6], [12, 5]],
  [[11, 4], [21, 12], [3, 9], [1, 20], [23, 16], [14, 18], [7, 2], [8, 22], [13, 5], [0, 10], [17, 19], [15, 6]],
  [[15, 11], [16, 7], [13, 4], [6, 18], [9, 8], [22, 1], [17, 21], [3, 5], [19, 10], [12, 23], [2, 0], [14, 20]],
  [[0, 10], [11, 12], [22, 8], [21, 15], [1, 7], [20, 2], [14, 13], [17, 19], [6, 4], [9, 5], [16, 3], [23, 18]],
  [[14, 10], [13, 6], [7, 9], [12, 3], [5, 21], [23, 2], [22, 20], [17, 4], [0, 11], [8, 16], [19, 15], [1, 18]],
]

// Player 0's memory after each round, from the paper's update: it hears its
// partner's name, drops its oldest slot holding the name it said when the two
// differed, and keeps the newest 12. State k is the memory after k rounds.
type Cell = { id: number; n: number }
const MEM: Cell[][] = [[...SEED].map((c, i) => ({ id: SLOTS - 1 - i, n: L.indexOf(c) }))]
SAYS.forEach((say, r) => {
  const mem = MEM[r]!
  const pair = PAIRS[r]!.find((p) => p.includes(0))!
  const heard = L.indexOf(say[pair[0] === 0 ? pair[1] : pair[0]]!)
  const own = L.indexOf(say[0]!)
  const gone = own === heard ? -1 : mem.map((c) => c.n).lastIndexOf(own)
  MEM.push([{ id: SLOTS + r, n: heard }, ...mem.filter((_, i) => i !== gone).slice(0, SLOTS - 1)])
})

// Each cell keeps one id for life, so it can slide to its place in the
// grouped strip. Before it is heard it waits at its first place; after it
// leaves memory it fades where it last was.
const IDS = Array.from({ length: SLOTS + ROUNDS }, (_, id) => id)
const RANK = MEM.map((m) => new Map([...m].sort((a, b) => a.n - b.n || b.id - a.id).map((c, i) => [c.id, i])))
const BORN = IDS.map((id) => MEM.findIndex((m) => m.some((c) => c.id === id)))
const DIED = IDS.map((id) => {
  const k = MEM.findIndex((m, i) => i > BORN[id]! && !m.some((c) => c.id === id))
  return k < 0 ? MEM.length : k
})
const NAME_OF = IDS.map((id) => MEM[BORN[id]!]!.find((c) => c.id === id)!.n)
const cellRank = (id: number, k: number) => RANK[Math.min(Math.max(k, BORN[id]!), DIED[id]! - 1)]!.get(id)!

// The ring: the marked player sits a little below 3 o'clock, level with its
// memory card (at 6 o'clock on the phone, where the card is below)
const RING = {
  wide: { R: 112, r: 9, pad: 14, from: 15 },
  compact: { R: 104, r: 8, pad: 13, from: 90 },
}
const ring = (layout: 'wide' | 'compact') => {
  const { R, r, pad, from } = RING[layout]
  const c = R + pad
  return {
    size: 2 * c,
    r,
    at: Array.from({ length: PLAYERS }, (_, k) => {
      const a = ((from + (360 / PLAYERS) * k) * Math.PI) / 180
      return { x: +(c + R * Math.cos(a)).toFixed(2), y: +(c + R * Math.sin(a)).toFixed(2) }
    }),
  }
}
const GEOMETRY = { wide: ring('wide'), compact: ring('compact') }

const script = async (a: Act<S>) => {
  await a.wait(1100)
  a.mark('rounds')
  for (let i = 1; i <= ROUNDS; i++) {
    // The ring recolors and the pairs light up; a beat later the marked player
    // hears its partner and its memory moves; then the lines let go
    if (i > 1) a.put({ round: i, talk: true, heard: false })
    await a.wait(i < 3 ? 440 : 360)
    a.put({ heard: true })
    await a.wait(i < 3 ? 200 : 180)
    a.put({ talk: false })
    await a.wait(i < 3 ? 260 : 240)
  }
  a.mark('agreed')
  a.put({ agreed: true })
  await a.wait(2600)
}

export default function Naming() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 540 }}
      initial={START}
      play="once"
      poster={END}
      script={script}
      className="fig ng"
    >
      {(s, rect, layout) => {
        const g = GEOMETRY[layout]
        const says = SAYS[s.round - 1]!
        const k = s.heard ? s.round : s.round - 1
        const count = (n: number) => [...says].filter((c) => c === L[n]).length
        const reached = MEM[k]!.filter((c) => c.n === 0).length >= THRESHOLD
        const node = rect('focus')
        const mem = rect('mem')
        return (
          <>
            <section className="ng-card">
              <header className="ng-head">
                <div className="ng-lead">
                  <div className="ng-title">Naming game</div>
                  <div className="ng-sub">
                    <Roll variant="fade">{s.agreed ? 'Qwen 14B groups of 24: 14.4 rounds on average' : 'Illustrated game, 24 players'}</Roll>
                  </div>
                </div>
                <div className="ng-stat">
                  <span className="ng-agreed" data-on={s.agreed || undefined}>
                    <Badge tone="success" dot>
                      Agreed
                    </Badge>
                  </span>
                  <div className="ng-round">
                    <span>Round</span>
                    <Count value={s.round} duration={420} />
                  </div>
                </div>
              </header>

              <div className="ng-body">
                <ul className="ng-legend">
                  {NAMES.map((name, n) => (
                    <li key={name} className="ng-key" data-n={n} data-zero={count(n) === 0 || undefined}>
                      <i />
                      <span className="ng-name">{name}</span>
                      <Count className="ng-count" value={count(n)} duration={420} />
                    </li>
                  ))}
                </ul>

                <div className="ng-ring" style={{ width: g.size, height: g.size, ['--r' as string]: `${g.r}px` }}>
                  <svg className="ng-mesh" width={g.size} height={g.size} data-on={s.talk || undefined} aria-hidden>
                    <defs>
                      {PAIRS[s.round - 1]!.map(([p, q], i) => (
                        <linearGradient key={i} id={`ng-${layout}-${i}`} gradientUnits="userSpaceOnUse" x1={g.at[p]!.x} y1={g.at[p]!.y} x2={g.at[q]!.x} y2={g.at[q]!.y}>
                          <stop offset="0" stopColor={`var(--ng-${L.indexOf(says[p]!)})`} />
                          <stop offset="1" stopColor={`var(--ng-${L.indexOf(says[q]!)})`} />
                        </linearGradient>
                      ))}
                    </defs>
                    {PAIRS[s.round - 1]!.map(([p, q], i) => (
                      <line key={i} x1={g.at[p]!.x} y1={g.at[p]!.y} x2={g.at[q]!.x} y2={g.at[q]!.y} stroke={`url(#ng-${layout}-${i})`} />
                    ))}
                  </svg>
                  {g.at.map((at, i) => (
                    <i key={i} className="ng-node" data-n={L.indexOf(says[i]!)} data-focus={i === 0 || undefined} data-target={i === 0 ? 'focus' : undefined} style={{ left: at.x - g.r, top: at.y - g.r }} />
                  ))}
                </div>

              </div>
            </section>

            <aside className="ng-mem" data-target="mem">
              <div className="ng-mem__head">
                <Iconify icon={userIcon} width={16} height={16} aria-hidden />
                <span>Memory {SLOTS}</span>
              </div>
              <div className="ng-strip">
                {Array.from({ length: SLOTS }, (_, i) => (
                  <i key={i} className="ng-slot" style={{ ['--rank' as string]: i }} />
                ))}
                {IDS.map((id) => (
                  <i key={id} className="ng-cell" data-n={NAME_OF[id]} data-on={(BORN[id]! <= k && k < DIED[id]!) || undefined} style={{ ['--rank' as string]: cellRank(id, k) }} />
                ))}
                <span className="ng-notch" data-hit={reached || undefined} style={{ ['--rank' as string]: THRESHOLD }}>
                  <b>
                    {THRESHOLD} of {SLOTS}
                  </b>
                </span>
              </div>
            </aside>

            {node.width > 0 && mem.width > 0 && (
              <Connector
                show
                route="straight"
                from={layout === 'compact' ? { x: node.x + node.width / 2, y: mem.y } : { x: mem.x, y: node.y + node.height / 2 }}
                to={layout === 'compact' ? { x: node.x + node.width / 2, y: node.y + node.height + 5 } : { x: node.x + node.width + 5, y: node.y + node.height / 2 }}
                className="ng-leader"
              />
            )}
          </>
        )
      }}
    </Stage>
  )
}
