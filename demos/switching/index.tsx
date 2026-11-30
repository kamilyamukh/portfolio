'use client'

import type { CSSProperties } from 'react'
import { Icon as Iconify } from '@iconify/react/offline'
import refreshIcon from '@iconify-icons/hugeicons/refresh'
import tickIcon from '@iconify-icons/hugeicons/tick-02'
import { Badge, Bar, Meter, Roll, Spinner, Stage, type Act } from '@/kit'
import '../look.css'
import './switching.css'

// A long run of the strategy-switching study, as its run view: four
// conditions side by side, one dot per round showing whether the player
// raised or lowered their guess, so a switch is where the color changes. The
// job pill says Running, then Restarted (the cloud job restarts itself, and
// the dots do not move), then Running again; the budget meter climbs with the
// run and the pill ends on Completed. The next step (a preprint) fades in last.
// No cursor: the system does the work.
//
// Started from two stageshow golds: `recount` (this site's chromeless table
// card, inset at the top and sides and running off the bottom just under its
// last row) for the layout, and `dark-hero` for the status that changes on one
// pill. The result's placeholder shares a cell with its text, as in `loading`.
//
// Conditions and their names are the study's (goldstone-switching-prompts:
// standard, line A "own switches", line B "group flips", control C "rounds
// played"); each task round is a number guess from 0 to 50, 15 rounds a game.
// The 60 choices drawn below are invented (REHEARSAL.md).

type S = { n: number; k: 0 | 1 | 2 | 3; budget: number; done: boolean }

const ROUNDS = 15
// U: the player raised their guess this round, D: lowered it. Invented.
const ROWS = [
  { name: 'Standard', sub: 'no added line', seq: 'UDUDDUDUUDUDUDD' },
  { name: 'Line A', sub: 'own switches', seq: 'DUDUUDUDDUDDUDD' },
  { name: 'Line B', sub: 'group flips', seq: 'UUDUDDUDUDUUDUD' },
  { name: 'Control C', sub: 'rounds played', seq: 'DUUDUDUDDUDDUDD' },
]

// The job pill's four words: the run, its restart, the run again, the finish
const STATUS = ['Running', 'Restarted', 'Running', 'Completed']

// Opens mid-run so the still already shows rounds, a pill and a budget
const START: S = { n: 4, k: 0, budget: 4 / ROUNDS, done: false }
const END: S = { n: ROUNDS, k: 3, budget: 1, done: true }

const switches = (seq: string, n: number) => {
  let c = 0
  for (let i = 1; i < n; i++) if (seq[i] !== seq[i - 1]) c++
  return c
}

const script = async (a: Act<S>) => {
  await a.wait(900)
  a.mark('rounds')
  for (let n = 5; n <= 8; n++) {
    a.put({ n, budget: n / ROUNDS })
    await a.wait(340)
  }
  await a.wait(500)
  a.mark('restart') // the job restarts itself; every dot stays where it was
  a.put({ k: 1 })
  await a.wait(1500)
  a.mark('resume')
  a.put({ k: 2 })
  await a.wait(700)
  for (let n = 9; n <= ROUNDS; n++) {
    a.put({ n, budget: n / ROUNDS })
    await a.wait(340)
  }
  await a.wait(500)
  a.mark('stop') // the run finishes on its own
  a.put({ k: 3 })
  await a.wait(1100)
  a.mark('done')
  a.put({ done: true })
  await a.wait(600)
}

export default function Switching() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 408 }}
      initial={START}
      play="once"
      poster={END}
      script={script}
      className="fig sw"
    >
      {(s, _rect, layout) => (
        <section className="sw-card">
          <header className="sw-head">
            <div className="sw-titlerow">
              <span className="sw-title">Strategy switching</span>
              <Badge tone={s.k === 1 ? 'warning' : s.k === 3 ? 'success' : 'neutral'} className="sw-pill" icon={<Mark k={s.k} />}>
                <Roll>{STATUS[s.k]!}</Roll>
              </Badge>
            </div>
            <div className="sw-sub sw-model">Llama 3.3 70B</div>
            <div className="sw-budget">
              <span className="sw-sub">Budget</span>
              <Meter value={s.budget} tone={s.k === 3 ? 'success' : 'accent'} className="sw-meter" />
            </div>
          </header>

          <div className="sw-row sw-row--head">
            <span>Condition</span>
            <span className="sw-legend">
              <span className="sw-key">
                <i className="sw-dot sw-dot--key" data-on data-d="U" />
                <span><span className="sw-w">Guess </span>{'raised'}</span>
              </span>
              <span className="sw-key">
                <i className="sw-dot sw-dot--key" data-on data-d="D" />
                <span><span className="sw-w">Guess </span>{'lowered'}</span>
              </span>
            </span>
            <span className="sw-num sw-w">Switches</span>
          </div>

          {ROWS.map((r, ri) => (
            <div key={r.name} className="sw-row" style={{ '--d': `${ri * 70}ms` } as CSSProperties}>
              <span className="sw-label">
                <span className="sw-name">{r.name}</span>
                {/* Wide: the condition's own words. On a phone the count sits
                    in that line instead, and the count column is gone. */}
                <span className="sw-sub">
                  <span className="sw-w">{r.sub}</span>
                  {/* Drawn only on the phone design: a Roll measures its text when it
                      mounts, so one mounted hidden would keep a stale width */}
                  {layout === 'compact' && (
                    <span className="sw-c">
                      <Roll align="start">{String(switches(r.seq, s.n))}</Roll> switches
                    </span>
                  )}
                </span>
              </span>
              <span className="sw-dots">
                {Array.from({ length: ROUNDS }, (_, i) => (
                  <i key={i} className="sw-dot" data-on={i < s.n || undefined} data-d={r.seq[i]} />
                ))}
              </span>
              <span className="sw-num sw-w">
                <Roll align="end">{String(switches(r.seq, s.n))}</Roll>
              </span>
            </div>
          ))}

          {/* The next step's placeholder and its words share one cell, so nothing
              moves when the words arrive */}
          <div className="sw-row sw-row--result" data-done={s.done || undefined}>
            <span className="sw-name">Next</span>
            <span className="sw-slot">
              <Bar w={132} h={8} r={4} tone={2} className="sw-sk" />
              <span className="sw-real">Preprint in preparation</span>
            </span>
          </div>
        </section>
      )}
    </Stage>
  )
}

// The pill's mark: a spinner while the job runs, the restart glyph while it
// restarts, a tick once the run is complete. One 12px cell, crossfaded,
// so the words never shift sideways.
function Mark({ k }: { k: number }) {
  const running = k === 0 || k === 2
  return (
    <span className="sw-mark">
      <span className="sw-mark__i" data-on={running || undefined}>
        <Spinner size={12} />
      </span>
      <span className="sw-mark__i" data-on={k === 1 || undefined}>
        <Iconify icon={refreshIcon} width={12} height={12} aria-hidden />
      </span>
      <span className="sw-mark__i" data-on={k === 3 || undefined}>
        <Iconify icon={tickIcon} width={12} height={12} aria-hidden />
      </span>
    </span>
  )
}
