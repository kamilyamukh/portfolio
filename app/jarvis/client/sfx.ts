// Interface sounds, synthesized with Web Audio: no files. Sine and triangle
// tones with fast envelopes plus a little filtered noise for air, pitched low
// enough to sit under the assistant's voice. Peak values below are before the
// master gain (SFX_MASTER), which keeps the whole set quiet.
import type { Sfx, SfxName } from '../lib/contracts'

export const SFX_MASTER = 0.15
export const SFX_NAMES: SfxName[] = ['boot', 'listen', 'heard', 'think', 'panel', 'scene', 'done', 'error']
const STORE = 'jv_muted'
const PANEL_GAP_MS = 140 // six ticks a second at most, so a row of panels never rattles

type Tone = { type?: OscillatorType; f: number; f2?: number; t: number; dur: number; peak: number; attack?: number; lp?: number }

function tone(c: BaseAudioContext, out: AudioNode, o: Tone) {
  const osc = c.createOscillator()
  osc.type = o.type ?? 'sine'
  osc.frequency.setValueAtTime(o.f, o.t)
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, o.t)
  g.gain.linearRampToValueAtTime(o.peak, o.t + (o.attack ?? 0.008))
  g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.dur)
  osc.connect(g)
  let tail: AudioNode = g
  if (o.lp) {
    const f = c.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = o.lp
    g.connect(f)
    tail = f
  }
  tail.connect(out)
  osc.start(o.t)
  osc.stop(o.t + o.dur + 0.02)
}

type Air = { t: number; dur: number; peak: number; f: number; f2?: number; q?: number; attack?: number }

function air(c: BaseAudioContext, out: AudioNode, o: Air) {
  const n = Math.ceil(c.sampleRate * (o.dur + 0.02))
  const buf = c.createBuffer(1, n, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  const src = c.createBufferSource()
  src.buffer = buf
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = o.q ?? 1
  bp.frequency.setValueAtTime(o.f, o.t)
  if (o.f2) bp.frequency.exponentialRampToValueAtTime(o.f2, o.t + o.dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, o.t)
  g.gain.linearRampToValueAtTime(o.peak, o.t + (o.attack ?? 0.004))
  g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.dur)
  src.connect(bp)
  bp.connect(g)
  g.connect(out)
  src.start(o.t)
  src.stop(o.t + o.dur + 0.02)
}

/** Schedules one sound on any audio context (the live one, or an offline one for measuring). */
export function scheduleSfx(c: BaseAudioContext, out: AudioNode, name: SfxName, t: number) {
  switch (name) {
    case 'boot': // about 1.2 s: a low swell with air, then two soft notes
      tone(c, out, { f: 70, f2: 150, t, dur: 1.1, peak: 0.7, attack: 0.45, lp: 400 })
      tone(c, out, { type: 'triangle', f: 220, t: t + 0.25, dur: 0.8, peak: 0.16, attack: 0.3, lp: 900 })
      air(c, out, { t, dur: 1.0, peak: 0.14, f: 300, f2: 1500, attack: 0.5 })
      tone(c, out, { f: 523, t: t + 0.85, dur: 0.3, peak: 0.3 })
      tone(c, out, { f: 784, t: t + 0.98, dur: 0.22, peak: 0.2 })
      break
    case 'listen': // rising pair
      tone(c, out, { f: 392, t, dur: 0.1, peak: 0.7 })
      tone(c, out, { type: 'triangle', f: 392, t, dur: 0.1, peak: 0.2 })
      tone(c, out, { f: 587, t: t + 0.07, dur: 0.13, peak: 0.7 })
      tone(c, out, { type: 'triangle', f: 587, t: t + 0.07, dur: 0.13, peak: 0.2 })
      break
    case 'heard': // falling pair
      tone(c, out, { f: 587, t, dur: 0.1, peak: 0.7 })
      tone(c, out, { type: 'triangle', f: 587, t, dur: 0.1, peak: 0.2 })
      tone(c, out, { f: 392, t: t + 0.07, dur: 0.13, peak: 0.7 })
      tone(c, out, { type: 'triangle', f: 392, t: t + 0.07, dur: 0.13, peak: 0.2 })
      break
    case 'think': // a soft rising hum
      tone(c, out, { type: 'triangle', f: 196, f2: 294, t, dur: 0.3, peak: 0.6, attack: 0.06, lp: 700 })
      tone(c, out, { f: 392, t: t + 0.12, dur: 0.18, peak: 0.16 })
      break
    case 'panel': // a tiny tick
      tone(c, out, { f: 880, f2: 520, t, dur: 0.05, peak: 0.5, attack: 0.002 })
      air(c, out, { t, dur: 0.012, peak: 0.18, f: 3000, q: 2, attack: 0.001 })
      break
    case 'scene': // about 600 ms: a low swell that opens and settles
      tone(c, out, { f: 98, f2: 196, t, dur: 0.6, peak: 0.8, attack: 0.22, lp: 500 })
      tone(c, out, { type: 'triangle', f: 147, f2: 294, t, dur: 0.55, peak: 0.2, attack: 0.2, lp: 800 })
      air(c, out, { t, dur: 0.55, peak: 0.16, f: 400, f2: 1600, attack: 0.25 })
      break
    case 'done': // one soft bell
      tone(c, out, { f: 392, t, dur: 0.35, peak: 0.6, attack: 0.006 })
      tone(c, out, { type: 'triangle', f: 784, t, dur: 0.22, peak: 0.12 })
      break
    case 'error': // low and short, never a buzzer
      tone(c, out, { f: 146, f2: 98, t, dur: 0.28, peak: 0.85, attack: 0.01, lp: 600 })
      tone(c, out, { type: 'triangle', f: 110, t, dur: 0.22, peak: 0.25, attack: 0.01, lp: 500 })
      break
  }
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let gestured = false
  let lastPanel = -Infinity
  let isMuted = false
  try {
    isMuted = localStorage.getItem(STORE) === '1'
  } catch {
    // storage blocked: stay unmuted for this page
  }

  if (typeof window !== 'undefined') {
    const events = ['pointerdown', 'keydown', 'touchstart'] as const
    const on = () => {
      gestured = true
      for (const e of events) window.removeEventListener(e, on, true)
    }
    for (const e of events) window.addEventListener(e, on, true)
  }

  return {
    play(name) {
      if (isMuted || typeof window === 'undefined') return
      if (!gestured && !navigator.userActivation?.hasBeenActive) return
      if (name === 'panel') {
        const now = performance.now()
        if (now - lastPanel < PANEL_GAP_MS) return
        lastPanel = now
      }
      try {
        if (!ctx) {
          ctx = new AudioContext()
          master = ctx.createGain()
          master.gain.value = SFX_MASTER
          master.connect(ctx.destination)
        }
        if (ctx.state === 'suspended') void ctx.resume()
        scheduleSfx(ctx, master!, name, ctx.currentTime + 0.005)
      } catch {
        // audio unavailable: the interface stays silent
      }
    },
    setMuted(m) {
      isMuted = m
      try {
        localStorage.setItem(STORE, m ? '1' : '0')
      } catch {
        // not persisted
      }
    },
    muted: () => isMuted,
  }
}
