'use client'

import { Icon as Iconify } from '@iconify/react/offline'
import playIcon from '@iconify-icons/hugeicons/play'
import theaterIcon from '@iconify-icons/hugeicons/mask-theater-01'
import sendIcon from '@iconify-icons/hugeicons/arrow-up-02'
import { Check, Collapse, Field, Stage, Stream, type Act } from '@/kit'
import '../look.css'
import './opera.css'

// One turn of the opera study, as a participant sees it: a clip on the left,
// the AI opera guide beside it. The participant asks one question, the guide's
// answer streams in, a "Turn logged" mark lands, and the curiosity item
// appears. No cursor and no answer given: the study has run with nobody yet,
// so the scale is shown unanswered.
//
// Started from the stageshow golds `ai-chat` (typed question, Thinking, the
// answer streaming in its own height, the thread growing as one) and
// `hero-demo` / `device-pair` (a quiet two-object frame, one surface inset a
// gutter at the top and sides and running off the bottom). The clip title,
// the piece, the "1 not at all" and "7 extremely" anchors and the survey item
// are from the study's data files; the question and the answer are invented
// samples (see REHEARSAL.md).

const Q = 'What is he singing about?'
const A =
  'That is Radamès, an Egyptian captain, in Act 1. He loves Aida, an Ethiopian captive, and hopes a victory in the coming war will let him give her back her homeland.'
const WORDS = A.split(' ').length

// Survey item C1 (the same wording as Q1 before and after the chat)
const ITEM = 'How curious are you about opera right now?'
const POINTS = [1, 2, 3, 4, 5, 6, 7]

type S = {
  draft: string
  sent: boolean
  phase: 'idle' | 'thinking' | 'answer'
  words: number
  logging: boolean
  logged: boolean
  rate: boolean
}

const START: S = { draft: '', sent: false, phase: 'idle', words: 0, logging: false, logged: false, rate: false }
const END: S = { draft: '', sent: true, phase: 'answer', words: WORDS, logging: true, logged: true, rate: true }

const script = async (a: Act<S>) => {
  await a.wait(900)
  a.mark('type')
  await a.type('draft', Q, { interval: 38 })
  await a.wait(420)
  a.mark('send')
  a.put({ sent: true, draft: '' })
  await a.wait(450)
  a.put({ phase: 'thinking' })
  await a.wait(1000)
  a.mark('stream')
  a.put({ phase: 'answer' })
  for (let i = 1; i <= WORDS; i++) {
    a.put({ words: i })
    await a.wait(42)
  }
  await a.wait(350)
  a.mark('logged')
  a.put({ logging: true }) // the row arrives with its mark turning
  await a.wait(520)
  a.put({ logged: true }) // the mark lands, then the words
  await a.wait(900)
  a.mark('rate')
  a.put({ rate: true })
  await a.wait(3000)
}

export default function Opera() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 520 }}
      initial={START}
      play="once"
      poster={END}
      script={script}
      className="fig op"
    >
      {(s) => (
        <section className="op-card">
          {/* The clip: a quiet frame, its title and the piece under it */}
          <div className="op-clip">
            <div className="op-frame">
              <span className="op-play">
                <Iconify icon={playIcon} width={16} height={16} aria-hidden />
              </span>
              <span className="op-scrub">
                <i />
              </span>
            </div>
            <div className="op-meta">
              <div className="op-title">Aida</div>
              <div className="op-piece">Celeste Aida</div>
            </div>
          </div>

          <div className="op-chat">
            <div className="op-thread">
              {/* The empty chat, before the first question */}
              <div className="op-empty" data-on={!s.sent || undefined}>
                <Iconify icon={theaterIcon} width={22} height={22} aria-hidden />
                <span>Ask the AI opera guide</span>
              </div>

              <Collapse open={s.sent} reveal="drop" from="below">
                <div className="op-blk op-blk--q">
                  <div className="op-q">{Q}</div>
                </div>
              </Collapse>

              {/* Thinking is one line; the answer opens to its own height as it
                  closes, so the thread grows once and the rest moves with it */}
              <Collapse open={s.phase === 'thinking'}>
                <div className="op-blk op-thinking">Thinking</div>
              </Collapse>
              <Collapse open={s.phase === 'answer'}>
                <div className="op-blk op-a">
                  <div className="op-who">
                    <Iconify icon={theaterIcon} width={14} height={14} aria-hidden />
                    AI opera guide
                  </div>
                  <Stream className="op-stream" text={A} count={s.words} />
                </div>
              </Collapse>

              <Collapse open={s.logging} reveal="drop">
                <div className="op-blk op-log" data-on={s.logged || undefined}>
                  <Check on={s.logged} pending={s.logging} size={14} />
                  <span>Turn logged</span>
                </div>
              </Collapse>
            </div>

            {/* The survey item, unanswered: no point is chosen. A band across the
                column's foot, above the composer */}
            <Collapse open={s.rate} reveal="drop">
              <div className="op-rate" data-on={s.rate || undefined}>
                <div className="op-item">{ITEM}</div>
                <div className="op-scale">
                  {POINTS.map((n) => (
                    <span key={n} className="op-pt" style={{ ['--i' as string]: n }}>
                      {n}
                    </span>
                  ))}
                </div>
                <div className="op-ends">
                  <span>1 not at all</span>
                  <span>7 extremely</span>
                </div>
              </div>
            </Collapse>

            <Field
              className="op-composer"
              value={s.draft}
              placeholder="Ask a question"
              focused={!s.sent}
              trailing={
                <span className="op-send" data-on={s.draft.length > 0 || undefined}>
                  <Iconify icon={sendIcon} width={14} height={14} aria-hidden />
                </span>
              }
            />
          </div>
        </section>
      )}
    </Stage>
  )
}
