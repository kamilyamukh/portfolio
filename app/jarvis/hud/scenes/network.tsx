'use client'
// Referral network: a seeded Fruchterman-Reingold layout drawn on a canvas.
// People are bright points sized by weight, places are thin rings, edges are
// hairlines, referral edges carry a faint travelling light.
import { useEffect, useRef } from 'react'
import type { NetNode, SceneProps } from '../../lib/contracts'
import './network.css'

type Edge = { a: number; b: number; pp: boolean; phase: number }
type P = { x: number; y: number }
type Label = { dx: number; dy: number; align: CanvasTextAlign; w: number }

const BASE = 0.62
const SETTLE = 1.7

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
function rng(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3)

const radius = (n: NetNode) => (n.kind === 'person' ? Math.min(7, 1.7 + 1.35 * Math.sqrt(Math.max(0, n.weight))) : 8 + 2.6 * Math.sqrt(Math.max(0, n.weight)))

/** Seeded start positions around the middle (virtual 1600 x 900 space). */
function scatter(nodes: NetNode[]): P[] {
  return nodes.map((n) => {
    const r = rng(hash(n.id))
    const a = r() * Math.PI * 2
    const d = Math.sqrt(r()) * 70
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.6 }
  })
}

/** Fruchterman-Reingold in a 1600 x 900 space. */
function forceLayout(nodes: NetNode[], edges: Edge[]): P[] {
  const n = nodes.length
  const W = 1600
  const H = 900
  const p = scatter(nodes).map((q, i) => {
    // spread the seeds over a ring so nothing starts stacked
    const r = rng(hash(nodes[i].id + '#'))
    const a = (i / n) * Math.PI * 2 + r() * 0.8
    return { x: q.x + Math.cos(a) * 320, y: q.y + Math.sin(a) * 180 }
  })
  const K = Math.sqrt((W * H) / Math.max(n, 1)) * 0.5
  const grav = 1.1 / Math.sqrt(n)
  const iters = n > 300 ? 120 : 320
  const dx = new Float64Array(n)
  const dy = new Float64Array(n)
  for (let it = 0; it < iters; it++) {
    const temp = K * 0.9 * Math.pow(1 - it / iters, 1.6) + 1.5
    dx.fill(0)
    dy.fill(0)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let ex = p[i].x - p[j].x
        let ey = p[i].y - p[j].y
        const d = Math.max(4, Math.hypot(ex, ey))
        const f = (K * K) / d / d
        ex *= f
        ey *= f
        dx[i] += ex
        dy[i] += ey
        dx[j] -= ex
        dy[j] -= ey
      }
    }
    for (const e of edges) {
      const ex = p[e.a].x - p[e.b].x
      const ey = p[e.a].y - p[e.b].y
      const d = Math.max(4, Math.hypot(ex, ey))
      const f = (d / K) * 0.9
      dx[e.a] -= ex * f
      dy[e.a] -= ey * f
      dx[e.b] += ex * f
      dy[e.b] += ey * f
    }
    for (let i = 0; i < n; i++) {
      dx[i] -= p[i].x * grav
      dy[i] -= p[i].y * grav * 1.7
      const d = Math.hypot(dx[i], dy[i]) || 1
      const m = Math.min(d, temp)
      p[i].x = clamp(p[i].x + (dx[i] / d) * m, -W / 2, W / 2)
      p[i].y = clamp(p[i].y + (dy[i] / d) * m, -H / 2, H / 2)
    }
  }
  return p
}

export default function Network({ data, spec }: SceneProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const hl = useRef('')
  const kick = useRef<() => void>(() => {})
  const net = data?.network
  const empty = !net || net.nodes.length === 0

  useEffect(() => {
    hl.current = (spec.highlight ?? '').trim().toLowerCase()
    kick.current()
  }, [spec.highlight])

  useEffect(() => {
    const cv = ref.current
    if (!cv || !net || net.nodes.length === 0) return
    const ctx = cv.getContext('2d')
    if (!ctx) return
    const cs = getComputedStyle(cv)
    const col = {
      cyan: cs.getPropertyValue('--jv-cyan').trim() || '#6fe3ff',
      text: cs.getPropertyValue('--jv-text').trim() || '#dff6ff',
      text2: cs.getPropertyValue('--jv-text-2').trim() || '#86b9cc',
    }
    const font = `10px ${cs.fontFamily}`
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const nodes = net.nodes
    const N = nodes.length
    const idx = new Map(nodes.map((n, i) => [n.id, i]))
    const edges: Edge[] = []
    for (const e of net.edges) {
      const a = idx.get(e.from)
      const b = idx.get(e.to)
      if (a === undefined || b === undefined || a === b) continue
      edges.push({ a, b, pp: nodes[a].kind === 'person' && nodes[b].kind === 'person', phase: (hash(e.from + '>' + e.to) % 1000) / 1000 })
    }
    const adj: number[][] = nodes.map(() => [])
    for (const e of edges) {
      adj[e.a].push(e.b)
      adj[e.b].push(e.a)
    }
    const unit = forceLayout(nodes, edges)
    const start = scatter(nodes)
    const ph = nodes.map((n) => {
      const r = rng(hash(n.id + '~'))
      return [r() * 6.28, r() * 6.28, r() * 6.28]
    })
    const rad = nodes.map(radius)

    let w = 0
    let h = 0
    let base: P[] = []
    let labels: Label[] = []
    const v = new Float64Array(N).fill(BASE)
    const tn = new Float64Array(N).fill(BASE)
    const ev = new Float64Array(edges.length).fill(BASE)
    const te = new Float64Array(edges.length).fill(BASE)
    let lastHl = '\u0000'

    function placeLabels() {
      ctx!.font = font
      const placed: { x0: number; y0: number; x1: number; y1: number }[] = []
      const out: Label[] = new Array(N)
      const order = [...nodes.keys()].sort((a, b) => nodes[b].weight - nodes[a].weight)
      const samples: P[] = []
      if (N <= 200) {
        for (const e of edges) {
          for (let s = 1; s < 10; s++) {
            const t = s / 10
            samples.push({ x: base[e.a].x + (base[e.b].x - base[e.a].x) * t, y: base[e.a].y + (base[e.b].y - base[e.a].y) * t })
          }
        }
      }
      for (const i of order) {
        const tw = ctx!.measureText(nodes[i].label).width
        const r = rad[i]
        const g = r + 6
        const cands: Label[] = [
          { dx: g, dy: 0, align: 'left', w: tw },
          { dx: -g, dy: 0, align: 'right', w: tw },
          { dx: 0, dy: -(r + 10), align: 'center', w: tw },
          { dx: 0, dy: r + 10, align: 'center', w: tw },
          { dx: g * 0.75, dy: -(r + 8), align: 'left', w: tw },
          { dx: -g * 0.75, dy: -(r + 8), align: 'right', w: tw },
          { dx: g * 0.75, dy: r + 8, align: 'left', w: tw },
          { dx: -g * 0.75, dy: r + 8, align: 'right', w: tw },
        ]
        let best = 0
        let bestScore = Infinity
        cands.forEach((c, ci) => {
          const x = base[i].x + c.dx
          const y = base[i].y + c.dy
          const x0 = c.align === 'left' ? x : c.align === 'right' ? x - tw : x - tw / 2
          const rect = { x0: x0 - 3, x1: x0 + tw + 3, y0: y - 8, y1: y + 8 }
          let s = ci * 3
          if (rect.x0 < 4 || rect.x1 > w - 4 || rect.y0 < 2 || rect.y1 > h - 2) s += 1000
          for (let j = 0; j < N; j++) {
            const rr = rad[j] + 4
            const cx = clamp(base[j].x, rect.x0, rect.x1)
            const cy = clamp(base[j].y, rect.y0, rect.y1)
            if (Math.hypot(cx - base[j].x, cy - base[j].y) < rr) s += 500
          }
          for (const q of placed) if (rect.x0 < q.x1 && rect.x1 > q.x0 && rect.y0 < q.y1 && rect.y1 > q.y0) s += 400
          for (const q of samples) if (q.x > rect.x0 - 2 && q.x < rect.x1 + 2 && q.y > rect.y0 - 2 && q.y < rect.y1 + 2) s += 22
          if (s < bestScore) {
            bestScore = s
            best = ci
            ;(cands as (Label & { rect?: typeof rect })[])[ci].rect = rect
          }
        })
        out[i] = cands[best]
        placed.push((cands[best] as Label & { rect: (typeof placed)[0] }).rect)
      }
      labels = out
    }

    function fit() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = cv!.clientWidth
      h = cv!.clientHeight
      if (!w || !h) return
      cv!.width = Math.round(w * dpr)
      cv!.height = Math.round(h * dpr)
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0)
      const padX = Math.min(120, w * 0.13)
      const padY = Math.min(48, h * 0.1)
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
      for (const q of unit) {
        x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x)
        y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y)
      }
      let s = Math.min((w - padX * 2) / (x1 - x0 || 1), (h - padY * 2) / (y1 - y0 || 1))
      // a small graph stays a tight constellation instead of flying to the corners
      if (edges.length) {
        const mean = edges.reduce((m, e) => m + Math.hypot(unit[e.a].x - unit[e.b].x, unit[e.a].y - unit[e.b].y), 0) / edges.length
        s = Math.min(s, 190 / (mean || 1))
      }
      const mx = (x0 + x1) / 2
      const my = (y0 + y1) / 2
      base = unit.map((q) => ({ x: w / 2 + (q.x - mx) * s, y: h / 2 + (q.y - my) * s }))
      placeLabels()
    }

    function retarget() {
      const q = hl.current
      lastHl = q
      const match = q ? nodes.map((n) => n.label.toLowerCase().includes(q)) : []
      const any = match.some(Boolean)
      for (let i = 0; i < N; i++) {
        tn[i] = !any ? BASE : match[i] ? 1 : adj[i].some((j) => match[j]) ? 0.78 : 0.16
      }
      edges.forEach((e, k) => {
        te[k] = !any ? BASE : match[e.a] || match[e.b] ? 1 : 0.1
      })
      if (reduce) {
        v.set(tn)
        ev.set(te)
      }
    }

    let raf = 0
    let t = 0
    let prev = 0
    const pos: P[] = nodes.map(() => ({ x: 0, y: 0 }))

    function frame(now: number) {
      const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0
      prev = now
      if (!w || !h) return
      t = reduce ? 99 : t + dt
      if (hl.current !== lastHl) retarget()
      const k = 1 - Math.exp(-dt * 5)
      for (let i = 0; i < N; i++) v[i] += (tn[i] - v[i]) * (reduce ? 1 : k)
      for (let i = 0; i < edges.length; i++) ev[i] += (te[i] - ev[i]) * (reduce ? 1 : k)

      const drift = reduce ? 0 : 2.6 * clamp((t - 1.4) / 1.6)
      const cx = w / 2
      const cy = h / 2
      for (let i = 0; i < N; i++) {
        const p = easeOut((t - i * 0.015) / SETTLE)
        const sxp = cx + (start[i].x * 0.4 - 0) * (1 - p)
        const syp = cy + start[i].y * 0.4 * (1 - p)
        const d = drift
        pos[i].x = sxp + (base[i].x - cx) * p + (Math.sin(t * 0.37 + ph[i][0]) + 0.6 * Math.sin(t * 0.13 + ph[i][2])) * d
        pos[i].y = syp + (base[i].y - cy) * p + (Math.cos(t * 0.29 + ph[i][1]) + 0.6 * Math.cos(t * 0.17 + ph[i][2])) * d
      }

      ctx!.clearRect(0, 0, w, h)
      ctx!.lineCap = 'round'
      const fade = clamp((t - 0.5) / 1)

      // edges
      ctx!.strokeStyle = col.cyan
      ctx!.lineWidth = 0.8
      edges.forEach((e, k2) => {
        const a = pos[e.a]
        const b = pos[e.b]
        const ang = Math.atan2(b.y - a.y, b.x - a.x)
        const ra = rad[e.a] + (nodes[e.a].kind === 'place' ? 2 : 3)
        const rb = rad[e.b] + (nodes[e.b].kind === 'place' ? 2 : 3)
        const x0 = a.x + Math.cos(ang) * ra
        const y0 = a.y + Math.sin(ang) * ra
        const x1 = b.x - Math.cos(ang) * rb
        const y1 = b.y - Math.sin(ang) * rb
        const len = Math.hypot(x1 - x0, y1 - y0)
        if (len < 6) return
        const e1 = ev[k2]
        ctx!.globalAlpha = (0.07 + 0.46 * e1) * fade
        ctx!.beginPath()
        ctx!.moveTo(x0, y0)
        ctx!.lineTo(x1, y1)
        ctx!.stroke()
        if (e.pp && !reduce) {
          const f = (t * 0.16 + e.phase) % 1
          const seg = Math.min(0.22, 46 / len)
          const f0 = Math.max(0, f - seg)
          const f1 = Math.min(1, f)
          if (f1 > f0) {
            const gx0 = x0 + (x1 - x0) * f0
            const gy0 = y0 + (y1 - y0) * f0
            const gx1 = x0 + (x1 - x0) * f1
            const gy1 = y0 + (y1 - y0) * f1
            const gr = ctx!.createLinearGradient(gx0, gy0, gx1, gy1)
            gr.addColorStop(0, 'rgba(111,227,255,0)')
            gr.addColorStop(1, col.cyan)
            ctx!.strokeStyle = gr
            ctx!.globalAlpha = (0.25 + 0.7 * e1) * fade
            ctx!.lineWidth = 1.3
            ctx!.beginPath()
            ctx!.moveTo(gx0, gy0)
            ctx!.lineTo(gx1, gy1)
            ctx!.stroke()
            ctx!.strokeStyle = col.cyan
            ctx!.lineWidth = 0.8
          }
        }
      })

      // nodes
      for (let i = 0; i < N; i++) {
        const n = nodes[i]
        const { x, y } = pos[i]
        const vi = v[i]
        const lit = clamp((vi - BASE) / (1 - BASE))
        const born = clamp((t - i * 0.015) / 0.5)
        if (n.kind === 'person') {
          const tw = reduce ? 1 : 0.92 + 0.08 * Math.sin(t * 1.3 + ph[i][0])
          const r = rad[i] * (1 + 0.22 * lit)
          const gr = ctx!.createRadialGradient(x, y, 0, x, y, r * 6)
          gr.addColorStop(0, col.cyan)
          gr.addColorStop(1, 'rgba(111,227,255,0)')
          ctx!.fillStyle = gr
          ctx!.globalAlpha = (0.1 + 0.3 * vi) * born * tw
          ctx!.beginPath()
          ctx!.arc(x, y, r * 6, 0, 6.2832)
          ctx!.fill()
          ctx!.fillStyle = col.text
          ctx!.globalAlpha = (0.25 + 0.75 * clamp(vi / BASE * 0.85)) * born * tw
          ctx!.beginPath()
          ctx!.arc(x, y, r, 0, 6.2832)
          ctx!.fill()
          if (lit > 0.05) {
            ctx!.strokeStyle = col.cyan
            ctx!.lineWidth = 0.8
            ctx!.globalAlpha = 0.7 * lit
            ctx!.beginPath()
            ctx!.arc(x, y, r + 5, 0, 6.2832)
            ctx!.stroke()
            if (!reduce) {
              const f = (t * 0.5) % 1
              ctx!.globalAlpha = 0.4 * lit * (1 - f)
              ctx!.beginPath()
              ctx!.arc(x, y, r + 5 + f * 16, 0, 6.2832)
              ctx!.stroke()
            }
          }
        } else {
          const r = rad[i] * (1 + 0.12 * lit)
          ctx!.strokeStyle = col.cyan
          ctx!.lineWidth = 1
          ctx!.globalAlpha = (0.2 + 0.7 * clamp(vi / BASE * 0.85)) * born
          ctx!.beginPath()
          ctx!.arc(x, y, r, 0, 6.2832)
          ctx!.stroke()
          ctx!.globalAlpha = (0.08 + 0.22 * vi) * born
          ctx!.beginPath()
          ctx!.arc(x, y, r + 3.5, 0, 6.2832)
          ctx!.stroke()
          ctx!.fillStyle = col.text
          ctx!.globalAlpha = (0.25 + 0.6 * vi) * born
          ctx!.beginPath()
          ctx!.arc(x, y, 1.3, 0, 6.2832)
          ctx!.fill()
          if (lit > 0.05) {
            ctx!.globalAlpha = 0.5 * lit
            ctx!.beginPath()
            ctx!.arc(x, y, r + 7, 0, 6.2832)
            ctx!.stroke()
          }
        }
      }

      // labels
      ctx!.font = font
      ctx!.textBaseline = 'middle'
      const lf = clamp((t - 1.3) / 0.9)
      if (lf > 0) {
        for (let i = 0; i < N; i++) {
          const L = labels[i]
          if (!L) continue
          const vi = v[i]
          const a = vi >= BASE ? 1 : 0.15 + 0.85 * Math.pow(vi / BASE, 1.5)
          ctx!.globalAlpha = a * lf
          ctx!.fillStyle = vi > 0.95 ? col.text : col.text2
          ctx!.textAlign = L.align
          ctx!.fillText(nodes[i].label, pos[i].x + L.dx, pos[i].y + L.dy)
        }
      }
      ctx!.globalAlpha = 1
    }

    const loop = (now: number) => {
      frame(now)
      if (!reduce) raf = requestAnimationFrame(loop)
    }
    kick.current = () => {
      if (reduce) {
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(loop)
      }
    }
    fit()
    retarget()
    raf = requestAnimationFrame(loop)
    const ro = new ResizeObserver(() => {
      fit()
      kick.current()
    })
    ro.observe(cv)
    document.fonts?.ready.then(() => {
      fit()
      kick.current()
    })
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      kick.current = () => {}
    }
  }, [net])

  if (empty) {
    return (
      <div className="jv-net jv-net-quiet">
        <span>{data ? 'No referrals yet' : 'Outreach is not linked'}</span>
      </div>
    )
  }
  return (
    <div className="jv-net" role="img" aria-label="Referral network">
      <canvas ref={ref} className="jv-net-cv" />
    </div>
  )
}
