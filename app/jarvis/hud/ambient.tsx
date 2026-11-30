'use client'
// Quiet telemetry at the four edges while Jarvis is idle. Never in the central
// 700 px, never under the clock (top-left), the Connect control (top-right)
// or the captions (bottom center).
import { useMemo, useState, useSyncExternalStore } from 'react'
import type { AmbientProps, Datasets } from '../lib/contracts'
import './ambient.css'

// One shared clock, whole seconds. 0 on the server so nothing mismatches.
function subscribe(cb: () => void) {
  const id = setInterval(cb, 1000)
  return () => clearInterval(id)
}
const second = () => Math.floor(Date.now() / 1000)
const noSecond = () => 0

/** A figure that glows briefly when its text changes, and is still otherwise. */
function Fig({ v, warn }: { v: string; warn?: boolean }) {
  const [s, setS] = useState({ v, n: 0 })
  if (s.v !== v) setS({ v, n: s.n + 1 })
  return (
    <span key={s.n} className={`jv-amb-fig${s.n ? ' is-tick' : ''}${warn ? ' is-warn' : ''}`}>
      {v}
    </span>
  )
}

const num = (n: number) => n.toLocaleString('en-US')
const cityOf = (tz: string) => tz.split('/').pop()!.replace(/_/g, ' ')

function offsetOf(tz: string, at: Date) {
  const part = new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(at).find((p) => p.type === 'timeZoneName')
  return (part?.value ?? '').replace('GMT', 'UTC') || 'UTC'
}

function clockRows(at: Date) {
  const own = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const others = ['America/New_York', 'Europe/London', 'Asia/Tokyo'].filter((z) => z !== own).slice(0, 2)
  return [own, ...others].map((tz) => ({
    tz,
    city: cityOf(tz),
    time: new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(at),
    off: offsetOf(tz, at),
  }))
}

const hms = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

const SW = 200
const SH = 34
function sparkPath(activity: Datasets['activity']) {
  const max = Math.max(1, ...activity.map((d) => d.sent))
  const step = SW / Math.max(1, activity.length - 1)
  const pts = activity.map((d, i) => [i * step, SH - 3 - (d.sent / max) * (SH - 8)] as const)
  return { d: pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' '), end: pts[pts.length - 1] }
}

export default function Ambient({ data, visible }: AmbientProps) {
  const sec = useSyncExternalStore(subscribe, second, noSecond)
  const [seen, setSeen] = useState(false)
  if (visible && !seen) setSeen(true) // the sparkline draws once, the first time it is shown

  const minute = Math.floor(sec / 60)
  const clocks = useMemo(() => (minute ? clockRows(new Date(minute * 60000)) : []), [minute])
  const spark = useMemo(() => (data && data.activity.length > 1 ? sparkPath(data.activity) : null), [data])

  const t = data?.totals
  const rate = t && t.sent > 0 ? `${((t.replied / t.sent) * 100).toFixed(1)}%` : '0.0%'
  const next = sec && data ? data.calls.map((c) => ({ c, at: Date.parse(c.startsAtUtc) })).filter((x) => x.at / 1000 > sec).sort((a, b) => a.at - b.at)[0] : undefined
  const sent30 = data ? data.activity.reduce((a, d) => a + d.sent, 0) : 0

  return (
    <div className={`jv-amb${visible ? ' is-on' : ''}`} aria-hidden="true">
      {t && (
        <div className="jv-amb-block jv-amb-tl">
          <div className="jv-amb-head">Outreach</div>
          <div className="jv-amb-row"><span>Sent</span><Fig v={num(t.sent)} /></div>
          <div className="jv-amb-row"><span>Replied</span><Fig v={num(t.replied)} /></div>
          <div className="jv-amb-row"><span>Reply rate</span><Fig v={rate} /></div>
          <div className="jv-amb-row"><span>Replies 24h</span><Fig v={`+${t.newReplies24h}`} /></div>
          <div className="jv-amb-row"><span>Drafts waiting</span><Fig v={num(t.draftsWaiting)} warn={t.draftsWaiting > 0} /></div>
        </div>
      )}

      {clocks.length > 0 && (
        <div className="jv-amb-block jv-amb-tr">
          <div className="jv-amb-head">World clocks</div>
          {clocks.map((c) => (
            <div className="jv-amb-row jv-amb-clock" key={c.tz}>
              <span>{c.city}</span>
              <Fig v={c.time} />
              <em>{c.off}</em>
            </div>
          ))}
        </div>
      )}

      {spark && (
        <div className={`jv-amb-block jv-amb-bl${seen ? ' is-seen' : ''}`}>
          <div className="jv-amb-row"><span>Sent, 30 days</span><Fig v={num(sent30)} /></div>
          <svg width={SW} height={SH} viewBox={`0 0 ${SW} ${SH}`}>
            <line x1="0" y1={SH - 0.5} x2={SW} y2={SH - 0.5} className="jv-amb-base" />
            <path d={spark.d} pathLength={1} className="jv-amb-line" />
            <circle cx={spark.end[0]} cy={spark.end[1]} r="2" className="jv-amb-dot" />
          </svg>
        </div>
      )}

      {data && (
        <div className="jv-amb-block jv-amb-br">
          <div className="jv-amb-head">Next call</div>
          {next ? (
            <>
              <div className="jv-amb-count"><Fig v={hms(Math.max(0, Math.floor(next.at / 1000) - sec))} /></div>
              <div className="jv-amb-sub">{next.c.label}{next.c.confirmed ? '' : ' · unconfirmed'}</div>
            </>
          ) : (
            <div className="jv-amb-sub">None in 48 hours</div>
          )}
        </div>
      )}
    </div>
  )
}
