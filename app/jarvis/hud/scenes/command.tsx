'use client'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { Datasets, SceneProps } from '../../lib/contracts'
import HudChart, { hudBase } from '../chart'
import './boards.css'

const base = hudBase

const RM = '(prefers-reduced-motion: reduce)'
export function useReduced() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(RM)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(RM).matches,
    () => false,
  )
}

/** Counts 0..n, one part per `step` ms; everything at once under reduced motion. */
export function useReveal(n: number, step = 260) {
  const reduced = useReduced()
  const [k, setK] = useState(0)
  useEffect(() => {
    if (reduced) return
    const t = setInterval(() => setK((v) => (v >= n ? v : v + 1)), step)
    return () => clearInterval(t)
  }, [n, step, reduced])
  return reduced ? n : k
}

function Figure({ label, value, fmt = (v) => Math.round(v).toLocaleString('en-US'), on, tone }: {
  label: string; value: number; fmt?: (v: number) => string; on: boolean; tone?: 'warn'
}) {
  const reduced = useReduced()
  const [v0, setV] = useState(0)
  const v = reduced ? value : v0
  useEffect(() => {
    if (!on || reduced) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1100)
      setV(value * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [on, value, reduced])
  return (
    <div className="jv-bd-fig" data-on={on} data-tone={tone}>
      <span className="jv-bd-label">{label}</span>
      <span className="jv-bd-num">{fmt(v)}</span>
    </div>
  )
}

const pct = (a: number, b: number) => (b ? (100 * a) / b : 0)

function Heat({ heat, on }: { heat: Datasets['heat']; on: boolean }) {
  const { cells, weeks, max } = useMemo(() => {
    const first = heat.length ? new Date(heat[0].date + 'T00:00:00Z').getUTCDay() : 0
    const cs = heat.map((h, i) => ({ ...h, w: Math.floor((i + first) / 7), d: (i + first) % 7 }))
    return { cells: cs, weeks: cs.length ? cs[cs.length - 1].w + 1 : 0, max: Math.max(1, ...heat.map((h) => h.count)) }
  }, [heat])
  const S = 10, G = 3
  return (
    <svg className="jv-bd-heat" viewBox={`0 0 ${weeks * (S + G)} ${7 * (S + G)}`} preserveAspectRatio="xMinYMin meet" data-on={on} role="img" aria-label="Activity, last 26 weeks">
      {cells.map((c) => (
        <rect
          key={c.date}
          x={c.w * (S + G)}
          y={c.d * (S + G)}
          width={S}
          height={S}
          rx={1}
          style={{ animationDelay: `${c.w * 40}ms`, fillOpacity: 0.06 + 0.94 * Math.pow(c.count / max, 0.7) }}
        >
          <title>{`${c.date}: ${c.count}`}</title>
        </rect>
      ))}
    </svg>
  )
}

export default function Command({ data }: SceneProps) {
  const n = useReveal(6)
  // Token colors for canvas; read once in the browser (charts mount only after the first client render).
  const [pal] = useState(() => {
    const cs = typeof document === 'undefined' ? null : getComputedStyle(document.querySelector('.jv') ?? document.body)
    const g = (k: string, d: string) => cs?.getPropertyValue(k).trim() || d
    return { cyan: g('--jv-cyan', '#6fe3ff'), ok: g('--jv-ok', '#5ef2b0'), t2: g('--jv-text-2', '#86b9cc'), t3: g('--jv-text-3', '#4d7486'), faint: g('--jv-line-faint', 'rgba(111,227,255,0.12)') }
  })

  const lines = useMemo(() => {
    if (!data) return {}
    const a = data.activity
    const axis = { axisLine: { lineStyle: { color: pal.t3 } }, axisTick: { show: false }, axisLabel: { color: pal.t3, fontFamily: 'IBM Plex Mono, monospace', fontSize: 10 } }
    return {
      ...base(),
      grid: { left: 30, right: 14, top: 12, bottom: 22 },
      xAxis: { type: 'category', data: a.map((d) => d.date.slice(5)), boundaryGap: false, ...axis, axisLabel: { ...axis.axisLabel, interval: 4 } },
      yAxis: { type: 'value', show: true, splitNumber: 3, axisLine: { show: false }, axisTick: { show: false }, axisLabel: axis.axisLabel, splitLine: { lineStyle: { color: pal.faint } } },
      series: [
        { type: 'line', name: 'Sent', data: a.map((d) => d.sent), symbol: 'none', lineStyle: { width: 1.6, color: pal.cyan }, areaStyle: { color: pal.cyan, opacity: 0.08 }, animationDuration: 1600 },
        { type: 'line', name: 'Replied', data: a.map((d) => d.replied), symbol: 'none', lineStyle: { width: 1.6, color: pal.ok }, animationDuration: 1600, animationDelay: 300 },
      ],
    }
  }, [data, pal])

  const bars = useMemo(() => {
    if (!data) return {}
    const c = data.campaigns.slice(0, 6).map((x) => ({ name: x.name, r: pct(x.replied, x.sent) })).reverse()
    return {
      ...base(),
      grid: { left: 4, right: 38, top: 2, bottom: 2, containLabel: false },
      xAxis: { type: 'value', show: false, max: Math.max(...c.map((x) => x.r)) * 1.05 },
      yAxis: { type: 'category', data: c.map((x) => x.name), show: false },
      series: [{
        type: 'bar', barWidth: 3, data: c.map((x) => x.r),
        itemStyle: { color: pal.cyan },
        label: { show: true, position: 'right', color: pal.t2, fontFamily: 'IBM Plex Mono, monospace', fontSize: 10, formatter: (p: { value: number }) => `${p.value.toFixed(0)}%` },
        animationDuration: 1000, animationDelay: (i: number) => i * 90,
      }],
    }
  }, [data, pal])

  if (!data) return <div className="jv-bd-none">Outreach is not linked</div>
  const t = data.totals
  const camps = data.campaigns.slice(0, 6)
  const stages = data.stages
  const smax = Math.max(1, ...stages.map((s) => s.count))

  return (
    <div className="jv-bd jv-bd-cmd">
      <header className="jv-bd-figs">
        <Figure label="Sent" value={t.sent} on={n >= 1} />
        <Figure label="Replied" value={t.replied} on={n >= 1} />
        <Figure label="Reply rate" value={pct(t.replied, t.sent)} fmt={(v) => `${v.toFixed(1)}%`} on={n >= 1} />
        <Figure label="Drafts waiting" value={t.draftsWaiting} on={n >= 1} tone={t.draftsWaiting ? 'warn' : undefined} />
      </header>

      <section className="jv-bd-focus" data-on={n >= 2}>
        <div className="jv-bd-head">
          <span className="jv-bd-label">Last 30 days</span>
          <span className="jv-bd-key"><i style={{ background: 'var(--jv-cyan)' }} />Sent</span>
          <span className="jv-bd-key"><i style={{ background: 'var(--jv-ok)' }} />Replied</span>
        </div>
        {n >= 2 && <HudChart className="jv-bd-chart" option={lines} ariaLabel="Emails sent and replies, last 30 days" />}
      </section>

      <section className="jv-bd-cell" data-on={n >= 3}>
        <div className="jv-bd-head"><span className="jv-bd-label">26 weeks</span></div>
        <Heat heat={data.heat} on={n >= 3} />
      </section>

      <section className="jv-bd-cell" data-on={n >= 4}>
        <div className="jv-bd-head"><span className="jv-bd-label">Reply rate by campaign</span></div>
        <div className="jv-bd-bars">
          <ul>{camps.map((c) => <li key={c.name} title={c.name}>{c.name}</li>)}</ul>
          {n >= 4 && <HudChart className="jv-bd-chart" option={bars} ariaLabel="Reply rate by campaign" />}
        </div>
      </section>

      <section className="jv-bd-cell" data-on={n >= 5}>
        <div className="jv-bd-head"><span className="jv-bd-label">Outcomes</span></div>
        <ol className="jv-bd-stages">
          {stages.map((s, i) => (
            <li key={s.stage} style={{ ['--w' as string]: `${(100 * s.count) / smax}%`, ['--i' as string]: i }}>
              <span>{s.stage}</span><b>{s.count}</b><i />
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
