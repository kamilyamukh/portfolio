'use client'

import { useEffect, useRef, useState } from 'react'

// Keys A S D F G H J play C D E F G A B. Colors are the NeuHarmony note colors (copied, not imported).
// Hidden extras: P plays the opening of Ode to Joy, playing it yourself is
// noticed, and ? lists every hidden key for a few seconds.
const KEYS = [
  { k: 'a', note: 'C', f: 261.63, c: '#e5484d' },
  { k: 's', note: 'D', f: 293.66, c: '#f76b15' },
  { k: 'd', note: 'E', f: 329.63, c: '#eeaa00' },
  { k: 'f', note: 'F', f: 349.23, c: '#30a46c' },
  { k: 'g', note: 'G', f: 392.0, c: '#00a2c7' },
  { k: 'h', note: 'A', f: 440.0, c: '#3e63dd' },
  { k: 'j', note: 'B', f: 493.88, c: '#8e4ec6' },
]

// Soft piano-ish tone: three partials with a fast attack and an exponential decay.
function play(ctx: AudioContext, f: number) {
  const t = ctx.currentTime
  const out = ctx.createGain()
  out.gain.setValueAtTime(0.0001, t)
  out.gain.exponentialRampToValueAtTime(0.22, t + 0.012)
  out.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
  out.connect(ctx.destination)
  ;[[1, 1], [2, 0.35], [3, 0.12]].forEach(([m, g]) => {
    const o = ctx.createOscillator()
    const og = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = f * m
    og.gain.value = g
    o.connect(og).connect(out)
    o.start(t)
    o.stop(t + 1.7)
  })
}

// The opening of Ode to Joy, as note names.
const ODE = ['E', 'E', 'F', 'G', 'G', 'F', 'E', 'D']
// The retro-mode code ends in B, A: that A must not sound a note.
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const HELP = ['A to J  play notes', 'P  plays a tune', 'Click the name', 'Click a figure to replay it', 'Up up down down left right left right B A']

export default function Piano() {
  const [shown, setShown] = useState(false)
  const [lit, setLit] = useState<string | null>(null)
  const [note, setNote] = useState('') // a short label over the strip
  const [help, setHelp] = useState(false)
  const ctx = useRef<AudioContext | null>(null)
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null)
  const unlit = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    let recent: string[] = [] // the last keys, for the retro code
    let played: string[] = [] // the last notes, for the tune
    let helpTimer: ReturnType<typeof setTimeout> | null = null

    function sound(k: (typeof KEYS)[number]) {
      ctx.current ??= new AudioContext()
      if (ctx.current.state === 'suspended') void ctx.current.resume()
      play(ctx.current, k.f)
      setShown(true)
      setLit(k.note)
      if (unlit.current) clearTimeout(unlit.current)
      unlit.current = setTimeout(() => setLit(null), 220)
      if (hide.current) clearTimeout(hide.current)
      hide.current = setTimeout(() => {
        setShown(false)
        setNote('')
      }, 4000)
    }

    function tune() {
      setNote('Ode to Joy')
      ODE.forEach((n, i) => timers.push(setTimeout(() => sound(KEYS.find((x) => x.note === n)!), i * 300)))
    }

    function onKey(e: KeyboardEvent) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (e.key === '?') {
        setHelp(true)
        if (helpTimer) clearTimeout(helpTimer)
        helpTimer = setTimeout(() => setHelp(false), 6000)
        return
      }
      if (e.shiftKey) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      recent = [...recent, k].slice(-KONAMI.length)
      if (recent.length === KONAMI.length && recent.every((x, i) => x === KONAMI[i])) return
      if (k === 'p') return tune()
      const key = KEYS.find((x) => x.k === k)
      if (!key) return
      sound(key)
      played = [...played, key.note].slice(-ODE.length)
      if (played.length === ODE.length && played.every((x, i) => x === ODE[i])) {
        played = []
        setNote('Ode to Joy. Well played.')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      timers.forEach(clearTimeout)
      if (helpTimer) clearTimeout(helpTimer)
      if (hide.current) clearTimeout(hide.current)
      if (unlit.current) clearTimeout(unlit.current)
      void ctx.current?.close()
    }
  }, [])

  return (
    <>
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-6 left-6 z-10 rounded-md border border-rule bg-[#fdfdfc] px-3.5 py-3 text-[13px] leading-[21px] text-muted shadow-[0_2px_12px_rgba(0,0,0,0.05)] transition-opacity duration-300 motion-reduce:transition-none"
      style={{ opacity: help ? 1 : 0, visibility: help ? 'visible' : 'hidden', transitionProperty: 'opacity, visibility' }}
    >
      {HELP.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex flex-col items-center transition-transform duration-300 ease-out motion-reduce:transition-none"
      style={{ transform: shown ? 'translateY(0)' : 'translateY(110%)', visibility: shown ? 'visible' : 'hidden', transitionProperty: 'transform, visibility' }}
    >
      <div className="mb-1.5 h-[21px] text-[13px] text-muted transition-opacity duration-300 motion-reduce:transition-none" style={{ opacity: note ? 1 : 0 }}>
        {note}
      </div>
      <div className="flex gap-[3px] rounded-t-md border border-b-0 border-rule bg-[#fdfdfc] p-1.5 pb-0 shadow-[0_-1px_8px_rgba(0,0,0,0.04)]">
        {KEYS.map((x) => (
          <div
            key={x.note}
            className="h-12 w-7 rounded-b-[3px] border border-t-0 transition-colors duration-150 motion-reduce:transition-none"
            style={{
              background: lit === x.note ? x.c : '#fff',
              borderColor: lit === x.note ? x.c : '#e4e4e0',
              boxShadow: `inset 0 -4px 0 ${x.c}`,
            }}
          />
        ))}
      </div>
    </div>
    </>
  )
}
