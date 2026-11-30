'use client'
// Data panels around the core: open instruments (brackets, hairlines, exact
// type) docked in two columns, each tied to the core by a thin leader.
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Icon } from '@iconify/react/offline'
import arrowUpRight from '@iconify-icons/hugeicons/arrow-up-right-01'
import type { Block, ChartBlock, PanelsProps, TableBlock, Tone } from '../lib/contracts'
import HudChart, { chartOption } from './chart'
import './panels.css'

const MAX_VISIBLE = 6
const MAX_SOLO = 4 // one right column, as in scene mode
const ROW_START = 260 // ms before the first row: lines first, then content

const pad2 = (n: number) => String(n).padStart(2, '0')
const rowStyle = (i: number) => ({ '--i': i }) as CSSProperties
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- Pieces ---------- */

/** A figure that counts up from zero to its first number. */
function Figure({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const m = /-?\d[\d,]*(?:\.\d+)?/.exec(text)
    if (!el || !m || reduced()) return
    const raw = m[0]
    const dec = raw.includes('.') ? raw.split('.')[1].length : 0
    const to = parseFloat(raw.replace(/,/g, ''))
    const fmt = (v: number) =>
      text.slice(0, m.index) +
      (raw.includes(',') ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec)) +
      text.slice(m.index + raw.length)
    el.textContent = fmt(0)
    let raf = 0
    const t0 = performance.now() + ROW_START + 60
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / 900))
      el.textContent = fmt(to * ((1 - Math.pow(2, -10 * p)) / (1 - Math.pow(2, -10))))
      if (p < 1) raf = requestAnimationFrame(tick)
      else el.textContent = text
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      el.textContent = text
    }
  }, [text])
  return <span ref={ref}>{text}</span>
}

function Chip({ children, tone }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className="jv-pn-chip" data-tone={tone}>
      {children}
    </span>
  )
}

/** "Thu 14 Nov", plus " 14:00" when the ISO string carries a time. */
function when(iso: string): { day: string; time: string } {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(iso)
  if (!m) return { day: iso, time: '' }
  const d = new Date(+m[1], +m[2] - 1, +m[3])
  const day = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  return { day, time: m[4] ? `${m[4]}:${m[5]}` : '' }
}

function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

/** A chart block in a fixed-height box. The option is memoized on the block, so a
    sibling panel arriving never replays this chart's draw-in. */
function Chart({ b }: { b: ChartBlock }) {
  const option = useMemo(() => chartOption(b), [b])
  return (
    <div className="jv-pn-row" style={rowStyle(0)}>
      <HudChart option={option} className={`jv-pn-hc is-${b.kind}`} ariaLabel={b.title} />
    </div>
  )
}

function Table({ b }: { b: TableBlock }) {
  const cols = b.columns.slice(0, 4)
  const num = (j: number) => b.rows.length > 0 && b.rows.every((r) => /^[-+~]?[\d.,:%/\s]+[a-z%]{0,3}$/i.test(r[j] ?? ''))
  return (
    <table className="jv-pn-tbl">
      <thead>
        <tr className="jv-pn-row" style={rowStyle(0)}>
          {cols.map((c, j) => (
            <th key={j} data-num={num(j) && j > 0 ? '' : undefined}>
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {b.rows.slice(0, 6).map((r, i) => (
          <tr key={i} className="jv-pn-row" style={rowStyle(i + 1)}>
            {cols.map((_, j) => (
              <td key={j} title={r[j]} data-num={num(j) && j > 0 ? '' : undefined}>
                {r[j]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* ---------- One panel ---------- */

const TYPE_NAME: Record<Block['type'], string> = {
  stat: 'Readout',
  list: 'List',
  chart: 'Chart',
  timeline: 'Timeline',
  profile: 'Profile',
  sources: 'Sources',
  table: 'Table',
}

function head(b: Block): { label: string; aside?: string; tone?: Tone } {
  switch (b.type) {
    case 'stat':
      return { label: TYPE_NAME.stat, tone: b.tone }
    case 'list':
    case 'timeline':
      return { label: b.title }
    case 'chart':
      return { label: b.title, aside: b.unit && b.unit.length > 2 ? b.unit : undefined }
    default:
      return { label: TYPE_NAME[b.type] }
  }
}

function Body({ b }: { b: Block }) {
  switch (b.type) {
    case 'stat':
      return (
        <div className="jv-pn-stat">
          <div className="jv-pn-fig jv-pn-row" style={rowStyle(0)} data-len={b.value.length > 9 ? 'l' : b.value.length > 6 ? 'm' : 's'}>
            <Figure text={b.value} />
          </div>
          <div className="jv-pn-stat-label jv-pn-row" style={rowStyle(1)}>
            {b.label}
          </div>
          {b.delta && (
            <div className="jv-pn-delta jv-pn-row" style={rowStyle(2)}>
              {b.delta}
            </div>
          )}
        </div>
      )
    case 'list':
      return (
        <ul className="jv-pn-list">
          {b.rows.slice(0, 6).map((r, i) => (
            <li key={i} className="jv-pn-row jv-pn-li" style={rowStyle(i)} data-tone={r.tone}>
              <span className="jv-pn-li-main">
                <span className="jv-pn-title" title={r.title}>
                  {r.title}
                </span>
                {r.meta && (
                  <span className="jv-pn-meta" title={r.meta}>
                    {r.meta}
                  </span>
                )}
              </span>
              {r.status && <Chip tone={r.tone}>{r.status}</Chip>}
            </li>
          ))}
        </ul>
      )
    case 'chart':
      return <Chart b={b} />
    case 'timeline':
      return (
        <ol className="jv-pn-tl">
          {b.items.slice(0, 6).map((it, i) => {
            const w = when(it.when)
            return (
              <li key={i} className="jv-pn-row jv-pn-tl-item" style={rowStyle(i)} data-tone={it.tone}>
                <span className="jv-pn-tl-dot" />
                <span className="jv-pn-tl-when">
                  {w.day}
                  {w.time && <b>{w.time}</b>}
                </span>
                <span className="jv-pn-title">{it.label}</span>
              </li>
            )
          })}
        </ol>
      )
    case 'profile':
      return (
        <div className="jv-pn-profile">
          <div className="jv-pn-name jv-pn-row" style={rowStyle(0)}>
            {b.name}
          </div>
          {b.role && (
            <div className="jv-pn-role jv-pn-row" style={rowStyle(1)}>
              {b.role}
            </div>
          )}
          <dl className="jv-pn-facts">
            {b.facts.slice(0, 5).map((f, i) => (
              <div key={i} className="jv-pn-row jv-pn-fact" style={rowStyle(i + 2)}>
                <dt>{f.label}</dt>
                <dd title={f.value}>{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )
    case 'table':
      return <Table b={b} />
    case 'sources': {
      const items = b.items.filter((s) => /^https:\/\//i.test(s.url)).slice(0, 5)
      return (
        <ol className="jv-pn-src">
          {items.map((s, i) => (
            <li key={i} className="jv-pn-row" style={rowStyle(i)}>
              <a href={s.url} target="_blank" rel="noopener noreferrer">
                <span className="jv-pn-src-n">{pad2(i + 1)}</span>
                <span className="jv-pn-li-main">
                  <span className="jv-pn-title">{s.title}</span>
                  <span className="jv-pn-meta">{host(s.url)}</span>
                </span>
                <Icon icon={arrowUpRight} className="jv-pn-src-ic" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ol>
      )
    }
  }
}

const Panel = memo(function Panel({ k, index, side, block }: { k: string; index: number; side: 'l' | 'r'; block: Block }) {
  const h = head(block)
  return (
    <section className="jv-pn" data-k={k} data-side={side} data-tone={h.tone}>
      <i className="jv-pn-br jv-pn-br-tl" />
      <i className="jv-pn-br jv-pn-br-tr" />
      <i className="jv-pn-br jv-pn-br-bl" />
      <i className="jv-pn-br jv-pn-br-rb" />
      <header className="jv-pn-head">
        <span className="jv-pn-idx">{pad2(index + 1)}</span>
        <span className="jv-pn-label" title={h.label}>
          {h.label}
        </span>
        {h.aside && <span className="jv-pn-aside">{h.aside}</span>}
      </header>
      <i className="jv-pn-rule" />
      <div className="jv-pn-body">
        <Body b={block} />
      </div>
    </section>
  )
})

/* ---------- The layer ---------- */

type Leader = { key: string; d: string; sx: number; sy: number; ex: number; ey: number; tone?: Tone }

export default function Panels({ blocks, receding, side: mode = 'both' }: PanelsProps & { side?: 'both' | 'right' }) {
  const solo = mode === 'right'
  const rootRef = useRef<HTMLDivElement>(null)
  const coreRef = useRef<HTMLDivElement>(null)
  const tops = useRef(new Map<string, number>())
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [leaders, setLeaders] = useState<Leader[]>([])

  const first = Math.max(0, blocks.length - (solo ? MAX_SOLO : MAX_VISIBLE))
  const visible = blocks.slice(first).map((b, i) => ({ ...b, index: first + i }))
  const sig = visible.map((v) => v.key).join('|')

  const measure = useCallback(() => {
    const root = rootRef.current
    const core = coreRef.current
    if (!root || !core) return
    const rb = root.getBoundingClientRect()
    const cb = core.getBoundingClientRect()
    const cx = cb.left - rb.left + cb.width / 2
    const cy = cb.top - rb.top + cb.height / 2
    const R = cb.width / 2
    const next: Leader[] = []
    root.querySelectorAll<HTMLElement>('.jv-pn').forEach((el) => {
      const r = el.getBoundingClientRect()
      const hd = el.querySelector('.jv-pn-head')!.getBoundingClientRect()
      const left = el.dataset.side === 'l'
      const sx = (left ? r.right : r.left) - rb.left
      const sy = hd.top + hd.height / 2 - rb.top
      const ex0 = sx + (left ? 26 : -26)
      const dx = ex0 - cx
      const dy = sy - cy
      const len = Math.hypot(dx, dy) || 1
      const ex = cx + (dx / len) * R
      const ey = cy + (dy / len) * R
      next.push({ key: el.dataset.k!, d: `M${sx} ${sy}L${ex0} ${sy}L${ex} ${ey}`, sx, sy, ex, ey, tone: el.dataset.tone as Tone | undefined })
    })
    setSize({ w: rb.width, h: rb.height })
    setLeaders(next)
  }, [])

  // Existing panels glide to their new place (the group re-centers), and the
  // leaders follow them frame by frame.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const still = reduced()
    const seen = new Map<string, number>()
    root.querySelectorAll<HTMLElement>('.jv-pn').forEach((el) => {
      const k = el.dataset.k!
      const now = el.offsetTop + (el.offsetParent as HTMLElement).offsetTop
      const was = tops.current.get(k)
      seen.set(k, now)
      if (!still && was !== undefined && Math.abs(was - now) > 1) {
        el.style.transition = 'none'
        el.style.transform = `translateY(${was - now}px)`
        void el.offsetHeight
        el.style.transition = ''
        el.style.transform = ''
      }
    })
    tops.current = seen
    measure()
    if (still) return
    let raf = 0
    const t0 = performance.now()
    const loop = () => {
      measure()
      if (performance.now() - t0 < 700) raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [sig, measure])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    return () => ro.disconnect()
  }, [measure])

  const col = (side: 'l' | 'r') => (
    <div className={`jv-pn-col jv-pn-col-${side}${solo ? ' is-solo' : ''}`}>
      {visible
        .filter((v) => solo || v.index % 2 === (side === 'l' ? 0 : 1))
        .map((v) => (
          <Panel key={v.key} k={v.key} index={v.index} side={side} block={v.block} />
        ))}
    </div>
  )

  return (
    <div ref={rootRef} className={`jv-pn-layer${receding ? ' is-receding' : ''}`}>
      <div ref={coreRef} className="jv-pn-core" aria-hidden="true" />
      <svg className="jv-pn-leaders" width={size.w} height={size.h} aria-hidden="true">
        {(solo ? [] : leaders).map((l) => (
          <g key={l.key} data-tone={l.tone} className="jv-pn-leader">
            <path d={l.d} pathLength={1} />
            <circle cx={l.sx} cy={l.sy} r="2" className="jv-pn-ld-a" />
            <circle cx={l.ex} cy={l.ey} r="2.5" className="jv-pn-ld-b" />
          </g>
        ))}
      </svg>
      {!solo && col('l')}
      {col('r')}
    </div>
  )
}
