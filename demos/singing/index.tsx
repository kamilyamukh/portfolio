'use client'

import { Icon as Iconify } from '@iconify/react/offline'
import noteIcon from '@iconify-icons/hugeicons/music-note-01'
import { Badge, Count, Stage, type Act } from '@/kit'
import '../look.css'
import './singing.css'

// Singing in caregiver speech, in one scene: a transcript in the CHILDES
// style scrolls by, and each caregiver line that carries one of the four
// singing codes gets its code marked and a "Sung" tag. The tally follows the
// marks, then the scan widens to every corpus: 24 cells light, the label
// rolls to 23 of 24 and the count rolls up to the real total, 6,918 of
// 2,235,176 caregiver utterances. No cursor: the system does the work.
//
// Started from three stageshow golds: `table-edit` for the layout (one
// surface inset at the top and sides, running off the bottom), `loading` for
// the rows resolving in place, and `payout-flow` for slow overlapping
// arrivals; laid out like `demos/recount` and `demos/dss` on this page.
// Plays once when it scrolls into view and holds on the payoff.
//
// Real: 6,918, 2,235,176, 24 corpora, 23 of 24 that mark singing, the four
// codes (`@si`, `&=sings`, `[=! sings]`, `∲`) and the corpus order of the
// cells (the results file's own order: Serra, the one with no code, is last).
// Invented: every transcript line, and the running tally before the final
// count, which is the figure's own count of the marks on screen.

const TOTAL = 6918
const UTTERANCES = 2235176
const CORPORA = 24
const WITH_SINGING = 23

type Part = { t: string; code?: true }
type Line = { who: 'MOT' | 'FAT'; parts: Part[]; sung?: true }

const talk = (who: Line['who'], t: string): Line => ({ who, parts: [{ t }] })

// Caregiver lines, all constructed. The sung ones carry exactly one code each:
// a sung word, an event, a sung scope and CA singing. The rhymes are public
// domain. About one line in three is sung, far more than in the real
// corpora, so that the marks show in a short scroll.
const LINES: Line[] = [
  talk('MOT', 'where is your teddy ?'),
  { who: 'MOT', sung: true, parts: [{ t: 'twinkle_twinkle' }, { t: '@si', code: true }, { t: ' .' }] },
  talk('MOT', 'come here , sweetheart .'),
  talk('MOT', 'do you want some milk ?'),
  { who: 'MOT', sung: true, parts: [{ t: '&=sings', code: true }, { t: ' la la la .' }] },
  talk('MOT', 'that is a big bubble !'),
  talk('FAT', 'shall we get your shoes ?'),
  { who: 'MOT', sung: true, parts: [{ t: '<baa baa> ' }, { t: '[=! sings]', code: true }, { t: ' .' }] },
  talk('MOT', 'good job .'),
  talk('MOT', 'one more bite .'),
  { who: 'MOT', sung: true, parts: [{ t: '∲', code: true }, { t: 'round and round' }, { t: '∲', code: true }, { t: ' .' }] },
  talk('MOT', 'what is that ?'),
  { who: 'FAT', sung: true, parts: [{ t: 'lalala' }, { t: '@si', code: true }, { t: ' .' }] },
  talk('MOT', 'shall we read a book ?'),
  talk('MOT', 'time for your bath .'),
  talk('MOT', 'up we go !'),
]

// shift: rows scrolled off the top; n: lines the scan has read so far;
// total: the final count (null while the tally follows the marks)
type S = { shift: number; n: number; total: number | null; lit: boolean }
const START: S = { shift: 0, n: 3, total: null, lit: false }
const END: S = { shift: 7, n: LINES.length, total: TOTAL, lit: true }

const sungIn = (n: number) => LINES.slice(0, n).filter((l) => l.sung).length

const script = async (a: Act<S>) => {
  await a.wait(1000)
  a.mark('mark')
  a.put({ n: 5 }) // the &=sings line is read and marked: tally 2
  await a.wait(1500)
  a.mark('scroll')
  a.put({ shift: 7 }) // the transcript scrolls; each sung line is marked at the foot
  await a.wait(1100)
  a.put({ n: 8 })
  await a.wait(1000)
  a.put({ n: 11 })
  await a.wait(900)
  a.put({ n: 13 })
  await a.wait(700)
  a.put({ n: LINES.length })
  await a.wait(300)
  a.mark('count')
  a.put({ total: TOTAL, lit: true }) // the scan covers every corpus
  await a.wait(2800)
  a.mark('done')
}

export default function Singing() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 466 }}
      initial={START}
      play="once"
      poster={END}
      script={script}
      className="fig sg"
    >
      {(s) => {
        return (
          <section className="sg-card">
            <header className="sg-head">
              <div>
                <div className="sg-title">Singing in caregiver speech</div>
                <div className="sg-sub">24 CHILDES home-routine corpora</div>
              </div>
              {/* The one big number. It is right-aligned in a slot of its own, so
                  the "of" beside it holds still while the digits roll */}
              <div className="sg-stat">
                <div className="sg-tally">
                  <span className="sg-count">
                    <Count value={s.total ?? sungIn(s.n)} duration={s.total ? 1800 : 500} stagger={s.total ? 110 : 45} />
                  </span>
                  <span className="sg-of">of {UTTERANCES.toLocaleString('en-US')}</span>
                </div>
                <div className="sg-sub">utterances marked as sung</div>
              </div>
            </header>

            <div className="sg-strip">
              <span className="sg-sub">
                <span>Singing marked in</span>
                <span className="sg-n">
                  <Count value={s.lit ? WITH_SINGING : 1} duration={1400} />
                </span>
                <span>of {CORPORA} corpora</span>
              </span>
              <span className="sg-cells" aria-hidden>
                {Array.from({ length: CORPORA }, (_, i) => (
                  <span key={i} className="sg-cell" data-on={i === 0 || (s.lit && i < WITH_SINGING) || undefined} style={{ ['--i' as string]: i }} />
                ))}
              </span>
            </div>

            {/* The transcript's viewport: it clips the lines scrolled past at the
                top and fades out at the foot, where the next lines come in */}
            <div className="sg-list" data-crop>
              <div className="sg-track" style={{ ['--sg-shift' as string]: s.shift }}>
                {LINES.map((l, i) => {
                  const found = !!l.sung && i < s.n
                  return (
                    <div key={i} className="sg-row">
                      <span className="sg-who">*{l.who}:</span>
                      <span className="sg-said">
                        {l.parts.map((p, k) =>
                          p.code ? (
                            <span key={k} className="sg-code" data-found={found || undefined}>
                              {p.t}
                            </span>
                          ) : (
                            p.t
                          ),
                        )}
                      </span>
                      {l.sung ? (
                        <span className="sg-tag" data-on={found || undefined}>
                          <Badge tone="success" icon={<Iconify icon={noteIcon} width={12} height={12} aria-hidden />}>
                            Sung
                          </Badge>
                        </span>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )
      }}
    </Stage>
  )
}
