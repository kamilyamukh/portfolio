'use client'
import { useEffect, useRef } from 'react'
import type { CoreProps, CoreState } from '../lib/contracts'
import './core.css'

type Look = { bright: number; spin: number; amp: number; disc: number; sweep: number; amber: number }
const LOOK: Record<CoreState, Look> = {
  idle: { bright: 0.5, spin: 0.22, amp: 0.1, disc: 0.32, sweep: 0, amber: 0 },
  listening: { bright: 0.85, spin: 0.5, amp: 1, disc: 0.5, sweep: 0, amber: 0 },
  thinking: { bright: 0.85, spin: 2.8, amp: 0.12, disc: 0.4, sweep: 1, amber: 0 },
  speaking: { bright: 1, spin: 0.7, amp: 1, disc: 1, sweep: 0, amber: 0 },
  error: { bright: 0.7, spin: 0, amp: 0, disc: 0.28, sweep: 0, amber: 1 },
}
const TAU = Math.PI * 2
const BARS = 96
const HIST = 48

function rgb(s: string, fb: [number, number, number]): [number, number, number] {
  const h = s.trim().match(/^#([0-9a-f]{6})$/i)
  if (h) return [parseInt(h[1].slice(0, 2), 16), parseInt(h[1].slice(2, 4), 16), parseInt(h[1].slice(4), 16)]
  const m = s.match(/[\d.]+/g)
  return m && m.length >= 3 ? [+m[0], +m[1], +m[2]] : fb
}

export default function Core({ state, level, size }: CoreProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef({ state, level })
  useEffect(() => {
    live.current = { state, level }
  })

  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const cs = getComputedStyle(cv)
    const cyan = rgb(cs.getPropertyValue('--jv-cyan'), [111, 227, 255])
    const amber = rgb(cs.getPropertyValue('--jv-amber'), [255, 178, 74])
    const tm = parseFloat(cs.getPropertyValue('--jv-t')) || 480
    const tau = tm / 3 / 1000
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

    let px = 0
    let dpr = 1
    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 3)
      px = cv.clientWidth
      cv.width = cv.height = Math.round(px * dpr)
    }
    fit()

    // eased state
    const cur = { ...LOOK[live.current.state] }
    let lvl = 0
    const hist = new Float32Array(HIST)
    let hAcc = 0
    let ph = [0, 0, 0, 0] // arc phases and tick highlight
    let t = 0
    let sweepA = 0

    const draw = (dt: number, still: boolean) => {
      const { state: st, level } = live.current
      const tgt = LOOK[st]
      const k = still ? 1 : 1 - Math.exp(-dt / tau)
      for (const key of Object.keys(tgt) as (keyof Look)[]) cur[key] += (tgt[key] - cur[key]) * k

      t += dt
      const raw = Math.max(0, Math.min(1, level()))
      // fast attack, slow release
      lvl += (raw - lvl) * (raw > lvl ? 1 - Math.exp(-dt / 0.04) : 1 - Math.exp(-dt / 0.18))
      hAcc += dt
      while (hAcc > 0.028) {
        hAcc -= 0.028
        hist.copyWithin(1, 0)
        hist[0] = lvl
      }
      ph[0] += dt * cur.spin * 0.5
      ph[1] -= dt * cur.spin * 0.8
      ph[2] += dt * cur.spin * 0.35
      ph[3] += dt * (0.05 + cur.spin * 0.1)
      sweepA += dt * cur.spin * 2.2

      const breath = st === 'idle' ? 0.5 + 0.5 * Math.sin(t * 0.9) : 0.5
      const B = cur.bright * (st === 'idle' ? 0.8 + 0.4 * breath : 1)
      const c = [0, 1, 2].map((i) => Math.round(cyan[i] + (amber[i] - cyan[i]) * cur.amber)) as number[]
      const col = (a: number) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`
      const W = px
      const cx = W / 2
      const R = cx * 0.93
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, W, W)
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'

      // line with a wide soft pass under a thin hard one: cheap bloom
      const line = (x1: number, y1: number, x2: number, y2: number, w: number, a: number) => {
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        ctx.lineTo(x2, y2)
        ctx.strokeStyle = col(a * 0.14)
        ctx.lineWidth = w * 4
        ctx.stroke()
        ctx.strokeStyle = col(a)
        ctx.lineWidth = w
        ctx.stroke()
      }
      const arc = (r: number, a0: number, a1: number, w: number, a: number) => {
        ctx.beginPath()
        ctx.arc(cx, cx, r * R, a0, a1)
        ctx.strokeStyle = col(a * 0.14)
        ctx.lineWidth = w * 4
        ctx.stroke()
        ctx.strokeStyle = col(a)
        ctx.lineWidth = w
        ctx.stroke()
      }
      const radial = (ang: number, r0: number, r1: number, w: number, a: number) =>
        line(cx + Math.cos(ang) * r0 * R, cx + Math.sin(ang) * r0 * R, cx + Math.cos(ang) * r1 * R, cx + Math.sin(ang) * r1 * R, w, a)

      // 1. soft inner disc: depth first
      const dr = 0.4 * (0.9 + cur.disc * 0.08 + lvl * 0.1 * cur.disc)
      const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, dr * R)
      const da = (0.06 + cur.disc * 0.34) * B + lvl * 0.25 * cur.disc
      g.addColorStop(0, col(da))
      g.addColorStop(0.55, col(da * 0.35))
      g.addColorStop(1, col(0))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cx, dr * R, 0, TAU)
      ctx.fill()
      // faint wide halo
      const h = ctx.createRadialGradient(cx, cx, 0.3 * R, cx, cx, R)
      h.addColorStop(0, col(0.05 * B))
      h.addColorStop(1, col(0))
      ctx.fillStyle = h
      ctx.fillRect(0, 0, W, W)
      arc(0.41, 0, TAU, 1, 0.22 * B + 0.1 * lvl * cur.amp)

      // 2. bar ring following level
      for (let i = 0; i < BARS; i++) {
        const a = (i / BARS) * TAU - Math.PI / 2
        const m = Math.min(i, BARS - i) // mirror left/right
        const v = hist[Math.min(HIST - 1, Math.floor(m * 0.5))]
        const n = 0.5 + 0.5 * Math.sin(m * 1.7 + t * 2.1 + Math.sin(m * 0.6 + t))
        const idle = 0.015 + 0.012 * (0.5 + 0.5 * Math.sin(m * 0.5 - t * 0.8))
        const len = idle + cur.amp * v * (0.35 + 0.65 * n) * 0.17
        radial(a, 0.45, 0.45 + len, 1.4, (0.4 + 0.5 * Math.min(1, len * 7)) * B)
      }

      // 3. fine dot ring
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * TAU + ph[2]
        const f = 0.5 + 0.5 * Math.cos(a - ph[2] * 2.5)
        arc(0.69, a, a + 0.012, 1.6, (0.18 + 0.5 * f * f) * B)
      }

      // 4. segmented arcs, different speeds and directions
      const segs: [number, number][] = [[0, 0.7], [0.9, 0.5], [1.55, 0.15], [1.8, 0.15], [2.1, 0.9], [3.2, 0.3], [3.65, 1.2], [5.05, 0.4], [5.6, 0.45]]
      for (const [s, l] of segs) arc(0.77, s + ph[0], s + l + ph[0], 1.5, 0.75 * B)
      arc(0.84, ph[1], ph[1] + 1.9, 1, 0.5 * B)
      arc(0.84, ph[1] + Math.PI, ph[1] + Math.PI + 1.1, 1, 0.5 * B)
      for (const e of [ph[1], ph[1] + 1.9, ph[1] + Math.PI, ph[1] + Math.PI + 1.1]) radial(e, 0.82, 0.86, 1, 0.6 * B)

      // thinking: a bright head with a fading trail on the outer arc
      if (cur.sweep > 0.01) {
        const N = 70
        for (let i = 0; i < N; i++) {
          const a1 = sweepA - (i / N) * 2.4
          const f = 1 - i / N
          arc(0.84, a1 - 2.4 / N, a1, 1.8, f * f * cur.sweep * 1.2)
        }
        const hx = cx + Math.cos(sweepA) * 0.84 * R
        const hy = cx + Math.sin(sweepA) * 0.84 * R
        const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, R * 0.07)
        hg.addColorStop(0, col(cur.sweep))
        hg.addColorStop(1, col(0))
        ctx.fillStyle = hg
        ctx.beginPath()
        ctx.arc(hx, hy, R * 0.07, 0, TAU)
        ctx.fill()
      }

      // 5. tick ring, brightening near a slow index
      const T = 180
      for (let i = 0; i < T; i++) {
        const a = (i / T) * TAU - Math.PI / 2
        const big = i % 15 === 0 ? 2 : i % 5 === 0 ? 1 : 0
        let d = Math.abs(((a - ph[3] + Math.PI * 3) % TAU) - Math.PI)
        d = Math.min(d, TAU - d)
        const near = Math.exp(-(d * d) / 0.06)
        const r1 = 0.93
        const r0 = r1 + (big === 2 ? 0.06 : big === 1 ? 0.04 : 0.02)
        radial(a, r1, r0, big ? 1.1 : 0.8, ((big ? 0.55 : 0.28) + 0.5 * near) * B)
      }
      arc(0.925, 0, TAU, 0.7, 0.18 * B)
    }

    if (reduced) {
      // one still frame per state; redraw when the state or size changes
      let last = ''
      const still = () => {
        const s = live.current.state
        if (s === last && px === cv.clientWidth) return
        last = s
        if (px !== cv.clientWidth) fit()
        for (let i = 0; i < HIST; i++) hist[i] = 0.55 + 0.35 * Math.sin(i * 0.5)
        ph = [0.4, -0.4, 0.4, 0.4]
        sweepA = 4.2
        t = 0
        draw(0.016, true)
      }
      still()
      const id = setInterval(still, 200)
      return () => clearInterval(id)
    }

    let raf = 0
    let prev = performance.now()
    const frame = (now: number) => {
      draw(Math.min(0.05, (now - prev) / 1000), false)
      prev = now
      raf = requestAnimationFrame(frame)
    }
    const start = () => {
      prev = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const vis = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) start()
    }
    const ro = new ResizeObserver(fit)
    ro.observe(cv)
    document.addEventListener('visibilitychange', vis)
    start()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      document.removeEventListener('visibilitychange', vis)
    }
  }, [])

  const px = size ?? 'var(--jv-core)'
  return <canvas ref={ref} className="jv-core" role="img" aria-label={`Core, ${state}`} style={{ width: px, height: px }} />
}
