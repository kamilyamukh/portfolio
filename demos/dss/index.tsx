'use client'

import { Bar, Collapse, Count, Stage, type Act } from '@/kit'
import '../look.css'
import './dss.css'

// The Kazakh DSS in one scene: a transcript in the CHILDES style, two child
// lines. In each the verb is found and marked, its parts are glossed and it is
// tagged "Main verb". A small "Rule draft" card stays beside it, as bars:
// the scoring rules are still being drafted, so no score, point or total is
// shown anywhere. Started from the stageshow golds `table-edit` (one surface
// inset at the top and sides, running off the bottom) and `payout-flow` (a
// smaller card straddling its edge), after the Reko figure on this page.
// Plays once when it scrolls into view and holds on the payoff.
//
// Both lines are constructed examples, not lines from the Balausa corpus.

// 0 as written, 1 the verb is found and marked, 2 glossed and tagged
type S = { a: 0 | 1 | 2; b: 0 | 1 | 2 }
const START: S = { a: 0, b: 0 }

const LINES = [
  {
    key: 'a' as const,
    before: 'мен үйге',
    verb: 'барамын',
    gloss: 'бар-а-мын',
    parts: 'go, non-past, 1st person singular',
    meaning: 'I am going home.',
  },
  {
    key: 'b' as const,
    before: 'бала доп',
    verb: 'ойнап жатыр',
    gloss: 'ойна-п жатыр',
    parts: 'play, converb + progressive auxiliary, 3rd person',
    meaning: 'The child is playing ball.',
  },
]

// Placeholder rows for the rest of the file; the crop takes them
const FILLER = [58, 74, 46, 66, 52, 70, 44, 60]

const script = async (a: Act<S>) => {
  await a.wait(700)
  a.mark('find-1')
  a.put({ a: 1 }) // the verb is found and marked
  await a.wait(900)
  a.mark('gloss-1')
  a.put({ a: 2 }) // its parts open under the line and the tag lands
  await a.wait(1700)
  a.mark('find-2')
  a.put({ b: 1 })
  await a.wait(900)
  a.mark('gloss-2')
  a.put({ b: 2 })
  await a.wait(900)
  a.mark('done')
}

export default function Dss() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 464 }}
      initial={START}
      play="once"
      poster={{ a: 2, b: 2 }}
      script={script}
      className="fig ds"
    >
      {(s, _rect, layout) => (
        <>
          <section className="ds-card">
            <header className="ds-head">
              <span className="ds-title">Transcript</span>
              <Bar w={40} h={5} tone={2} />
            </header>
            {LINES.map((l) => (
              <div key={l.key} className="ds-block">
                <div className="ds-line">
                  <span className="ds-who">*CHI:</span>
                  <span className="ds-said">
                    {l.before} <span className="ds-verb" data-found={s[l.key] >= 1 || undefined}>{l.verb}</span> .
                  </span>
                </div>
                <Collapse open={s[l.key] >= 2}>
                  <div className="ds-gloss">
                    <div className="ds-morph">
                      <span className="ds-parts">{l.gloss}</span>
                      <span className="ds-tag" data-on={s[l.key] >= 2 || undefined}>Main verb</span>
                    </div>
                    <div className="ds-sense">{l.parts}</div>
                    <div className="ds-sense ds-meaning">&ldquo;{l.meaning}&rdquo;</div>
                  </div>
                </Collapse>
              </div>
            ))}
            {/* The rest of the file. On a phone it leaves as the glosses open, so
                the card ends on the last line */}
            <Collapse open={layout === 'wide' || s.a < 2}>
              {FILLER.map((w, i) => (
                <div key={i} className="ds-block ds-filler">
                  <div className="ds-line">
                    <Bar w={28} h={5} tone={2} />
                    <Bar w={w} h={5} tone={3} />
                  </div>
                </div>
              ))}
            </Collapse>
          </section>

          <aside className="ds-rule">
            <div className="ds-rule__head">
              <span className="ds-title">Rule draft</span>
              <span className="ds-status">Draft</span>
            </div>
            <div className="ds-rule__row">
              <span className="ds-rule__label">Category</span>
              <span className="ds-rule__value">Main verb</span>
            </div>
            <div className="ds-rule__row">
              <span className="ds-rule__label">Examples</span>
              <span className="ds-rule__value">
                <Count value={(s.a >= 2 ? 1 : 0) + (s.b >= 2 ? 1 : 0)} duration={500} />
              </span>
            </div>
            {[
              [54, 30],
              [70, 22],
            ].map(([a, b], i) => (
              <div key={i} className="ds-rule__row">
                <Bar w={a} h={5} tone={3} />
                <Bar w={b} h={5} tone={2} />
              </div>
            ))}
          </aside>
        </>
      )}
    </Stage>
  )
}
