'use client'

import { Icon as Iconify } from '@iconify/react/offline'
import groupIcon from '@iconify-icons/hugeicons/user-group'
import userIcon from '@iconify-icons/hugeicons/user'
import type { CSSProperties } from 'react'
import { Bar, Stage, type Act } from '@/kit'
import '../look.css'
import './pilot.css'

// The paper as an object: a journal page (masthead "Curieux", title and text
// as bars, one small figure of the colored notes) with the study card in front
// of its edge. The card reads "Pilot" and "n = 5"; its five participant marks
// fill one by one, and they are identical on purpose: nothing about any child
// is drawn. Started from the stageshow golds `static-card` (a card straddling
// the hero's edge, over its margin) and `tilted-stack` (paper, bars as text),
// drawn as the page's pinned-top, bottom-bleed layout.
// Plays once when it scrolls into view and holds on the five marks.

type S = { n: number }
const N = 5

// Copied from demos/neuharmony: a plain rainbow, C to B
const HUE = ['#e5484d', '#f76b15', '#eeaa00', '#30a46c', '#00a2c7', '#3e63dd', '#8e4ec6']
// A rising phrase, as set notes: C E G, then back down
const NOTES = [0, 2, 4, 6, 4, 2, 0]

const script = async (a: Act<S>) => {
  await a.wait(900)
  a.mark('mark')
  for (let i = 1; i <= N; i++) {
    a.put({ n: i })
    await a.wait(520)
  }
  a.mark('done')
  await a.wait(2000)
}

export default function Pilot() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 440 }}
      initial={{ n: 0 }}
      play="once"
      poster={{ n: N }}
      script={script}
      className="fig pl"
    >
      {(s) => (
        <>
          <section className="pl-page">
            <div className="pl-mast">
              <span className="pl-journal">Curieux</span>
              <Bar w={56} h={7} r={3.5} tone={1} />
            </div>
            <div className="pl-title">
              <Bar w={240} h={14} r={7} tone={3} />
              <Bar w={170} h={14} r={7} tone={3} />
            </div>
            <Bar w={110} h={7} r={3.5} tone={1} />
            <div className="pl-fig">
              <div className="pl-notes">
                {NOTES.map((n, i) => (
                  <i key={i} style={{ background: HUE[n], ['--lift' as string]: n } as CSSProperties} />
                ))}
              </div>
              <Bar w={90} h={6} r={3} tone={1} />
            </div>
            <div className="pl-body">
              {[100, 94, 100, 86, 100, 92, 70, 100, 96, 100, 88].map((w, i) => (
                <Bar key={i} w={`${w}%` as unknown as number} h={7} r={3.5} tone={1} />
              ))}
            </div>
          </section>
          <section className="pl-card">
            <div className="pl-head">
              <span className="pl-mark">
                <Iconify icon={groupIcon} width={24} height={24} aria-hidden />
              </span>
              <span className="pl-name">Pilot</span>
              <span className="pl-n">n = {N}</span>
            </div>
            <div className="pl-people">
              {Array.from({ length: N }, (_, i) => (
                <span key={i} className="pl-person" data-on={i < s.n || undefined}>
                  <Iconify icon={userIcon} width={22} height={22} aria-hidden />
                </span>
              ))}
            </div>
          </section>
        </>
      )}
    </Stage>
  )
}
