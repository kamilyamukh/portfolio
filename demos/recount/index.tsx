'use client'

import { Bar, Check, Count, Stage, type Act } from '@/kit'
import '../look.css'
import './recount.css'

// The Minneapolis 2021 recount in one scene: the last seven of the 22
// contests, each with its certified figure. The recount column resolves row
// by row, a match mark lands on each a beat after its number, and the count
// rolls up to 22 of 22. No cursor: the system does the work.
//
// Started from two stageshow golds: `table-edit` for the layout (one surface
// inset at the top and sides, running off the bottom just under its last
// row) and `loading` for the motion (a placeholder in the same cell as the
// figure it stands for, so nothing moves when the figure arrives).
//
// Every figure is the winner's vote total in the contest's final round, and
// the number of rounds it took, as certified by the City of Minneapolis
// (sources in REHEARSAL.md). The recount
// column repeats it because the claim is that the two matched exactly. The
// table shows rows 16 to 22 so the last row to resolve is the 22nd contest.

type S = { n: number; checked: number }

const TOTAL = 22
// `rounds` is how many rounds of ranked-choice tabulation the contest took
const ROWS = [
  { no: 16, contest: 'City Council Ward 13', rounds: 1, votes: 10883 },
  { no: 17, contest: 'Park Board District 1', rounds: 1, votes: 14418 },
  { no: 18, contest: 'Park Board District 2', rounds: 3, votes: 5280 },
  { no: 19, contest: 'Park Board District 3', rounds: 1, votes: 9073 },
  { no: 20, contest: 'Park Board District 4', rounds: 1, votes: 11900 },
  { no: 21, contest: 'Park Board District 5', rounds: 2, votes: 13331 },
  { no: 22, contest: 'Park Board District 6', rounds: 3, votes: 11621 },
]

// The contest before the ones in view, cut by the table's header as a
// scrolled list is: it says rows 1 to 15 are above, already matched
const PREV = { no: 15, contest: 'City Council Ward 12', rounds: 1, votes: 9940 }

// Opens with the first row already matched, so the still shows what a match
// looks like before anything moves
const START: S = { n: 1, checked: 1 }
const END: S = { n: ROWS.length, checked: ROWS.length }

const fmt = (n: number) => n.toLocaleString('en-US')

const script = async (a: Act<S>) => {
  await a.wait(900)
  a.mark('recount')
  for (let i = 2; i <= ROWS.length; i++) {
    a.put({ n: i }) // this row's recount arrives and its mark starts turning
    await a.wait(340)
    a.put({ checked: i }) // the mark lands a beat later and the count follows
    await a.wait(240)
  }
  a.mark('done') // 22 of 22: every contest matches
}

export default function Recount() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 408 }}
      initial={START}
      play="once"
      poster={END}
      script={script}
      className="fig rc"
    >
      {(s) => (
        <section className="rc-card">
          <header className="rc-head">
            <div>
              <div className="rc-title">Minneapolis 2021</div>
              <div className="rc-sub">Winner&rsquo;s votes, final round</div>
            </div>
            {/* The one big number: contests matched so far, of the 22 */}
            <div className="rc-stat">
              <div className="rc-tally">
                {/* The roll outlasts the gap between rows, so the counter keeps
                    turning through the run and settles once, at the end */}
                <Count value={ROWS[0]!.no - 1 + s.checked} duration={500} />
                <span>of {TOTAL}</span>
              </div>
              <div className="rc-sub">contests match</div>
            </div>
          </header>
          <div className="rc-row rc-row--head">
            <span className="rc-contest">
              <span className="rc-no" />
              Contest
            </span>
            <span className="rc-num rc-rounds">Rounds</span>
            <span className="rc-num">Certified</span>
            <span className="rc-num">Recount</span>
            <span />
          </div>
          {/* The list's viewport: it clips the row above the ones in view. The
              crop is deliberate (a scrolled list), hence data-crop for film. */}
          <div className="rc-body" data-crop>
            <div className="rc-row" data-ready>
              <span className="rc-contest">
                <span className="rc-no">{PREV.no}</span>
                {PREV.contest}
              </span>
              <span className="rc-num rc-rounds">{PREV.rounds}</span>
              <span className="rc-num">{fmt(PREV.votes)}</span>
              <span className="rc-num">{fmt(PREV.votes)}</span>
              <Check on size={16} />
            </div>
            {ROWS.map((r, i) => (
              <div key={r.no} className="rc-row" data-ready={i < s.n || undefined}>
                <span className="rc-contest">
                  <span className="rc-no">{r.no}</span>
                  {r.contest}
                </span>
                <span className="rc-num rc-rounds">{r.rounds}</span>
                <span className="rc-num">{fmt(r.votes)}</span>
                {/* The placeholder and the figure share one cell: the bar fades
                    as the figure arrives, in place, so nothing moves */}
                <span className="rc-slot rc-num">
                  <Bar w={r.votes >= 10000 ? 42 : 35} h={8} r={4} tone={2} className="rc-sk" />
                  <span className="rc-real">{fmt(r.votes)}</span>
                </span>
                <Check on={i < s.checked} pending={i < s.n && i >= s.checked} size={16} />
              </div>
            ))}
          </div>
        </section>
      )}
    </Stage>
  )
}
