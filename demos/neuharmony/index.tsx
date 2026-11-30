'use client'

import type { CSSProperties } from 'react'
import { Icon as Iconify } from '@iconify/react/offline'
import noteIcon from '@iconify-icons/hugeicons/music-note-01'
import { Check, Meter, Roll, Stage, type Act } from '@/kit'
import '../look.css'
import './neuharmony.css'

// NeuHarmony in one scene: a step from a child's plan, its melody written as
// colored notes, over a piano whose keys carry the same colors. The melody
// plays by itself: each note fills as its key goes down, and the step is
// ticked when the phrase is done. Started from the stageshow gold
// `stacked-cards` (a plan over the detail it drives), drawn as one lesson
// screen pinned at the top and running off the bottom.
// Plays once when it scrolls into view and holds on the payoff.

type S = { played: number; down: number; done: boolean }
const START: S = { played: 0, down: -1, done: false }

// ponytail: a plain rainbow, C to B. Her real color mapping is not known
// here; swap these seven values for it.
const HUE: Record<string, string> = {
  C: '#e5484d',
  D: '#f76b15',
  E: '#eeaa00',
  F: '#30a46c',
  G: '#00a2c7',
  A: '#3e63dd',
  B: '#8e4ec6',
}

// The opening of Ode to Joy, in two bars of four
const MELODY = ['E', 'E', 'F', 'G', 'G', 'F', 'E', 'D']
const STEP = 'CDEFGAB'

// White keys, low to high: two octaves F to F on the page, one and a bit on a
// phone, with the melody's octave in the middle
const KEYS = { wide: 'FGABCDEFGABCDEF', compact: 'BCDEFGAB' }
const SHARP_AFTER = 'CDFGA'

const script = async (a: Act<S>) => {
  await a.wait(900)
  a.mark('play')
  for (let i = 0; i < MELODY.length; i++) {
    a.put({ played: i + 1, down: i }) // the note fills as its key goes down
    await a.wait(360)
    a.put({ down: -1 }) // the key comes back up before the next note
    await a.wait(i === 3 ? 360 : 240) // a breath at the bar line
  }
  await a.wait(250)
  a.mark('done')
  a.put({ done: true }) // the step is ticked and the plan moves on
  await a.wait(2000)
}

export default function NeuHarmony() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 368 }}
      initial={START}
      play="once"
      poster={{ played: MELODY.length, down: -1, done: true }}
      script={script}
      className="fig nh"
    >
      {(s, _rect, layout) => {
        const keys = KEYS[layout].split('')
        // The melody sits in the octave that starts at the first C in view
        const c = keys.indexOf('C')
        const downKey = s.down < 0 ? -1 : c + STEP.indexOf(MELODY[s.down])
        // Once the phrase is done, its last key keeps a trace of the playing
        const lastKey = s.played === MELODY.length ? c + STEP.indexOf(MELODY[MELODY.length - 1]) : -1
        return (
          <section className="nh-screen">
            <div className="nh-plan">
              <div className="nh-head">
                <span className="nh-mark">
                  <Iconify icon={noteIcon} width={16} height={16} aria-hidden />
                </span>
                <div className="nh-who">
                  <span className="nh-name">Ode to Joy</span>
                  <span className="nh-sub">Step 3 · Right hand</span>
                </div>
                <Check on={s.done} size={18} />
              </div>
              <div className="nh-progress">
                <span className="nh-sub">Today&rsquo;s plan</span>
                <span className="nh-value">
                  <Roll>{`${s.done ? 3 : 2} of 5 steps`}</Roll>
                </span>
              </div>
              <Meter value={s.done ? 0.6 : 0.4} tone="success" />
              <div className="nh-melody">
                {MELODY.flatMap((n, i) => [
                  // The bar line is a flex child, so it sits halfway between the two bars
                  i === 4 ? <i key="bar" className="nh-barline" /> : null,
                  <span
                    key={i}
                    className="nh-note"
                    data-played={i < s.played || undefined}
                    data-now={i === s.down || undefined}
                    style={{ ['--hue' as string]: HUE[n], ['--lift' as string]: STEP.indexOf(n) - 1 } as CSSProperties}
                  />,
                ])}
              </div>
            </div>

            <div className="nh-piano">
              {keys.map((k, i) => (
                <span key={i} className="nh-key" data-down={i === downKey || undefined} data-last={i === lastKey || undefined} style={{ ['--hue' as string]: HUE[k] } as CSSProperties}>
                  <span className="nh-dot" />
                </span>
              ))}
              {keys.map((k, i) =>
                SHARP_AFTER.includes(k) && i < keys.length - 1 ? <span key={`s${i}`} className="nh-sharp" style={{ ['--i' as string]: i } as CSSProperties} /> : null,
              )}
            </div>
          </section>
        )
      }}
    </Stage>
  )
}
