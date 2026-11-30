'use client'
// Day ring: a 24-hour dial drawn as an aura around the centered core.
// Everything lives between radius 210 and 290 of a 600 px square.
import { useId, useSyncExternalStore } from 'react'
import type { CallItem, SceneProps } from '../../lib/contracts'
import './day.css'

const R_DIAL = 226
const R_NEXT = 214
const R_NUM = 247
const R_NAME = 258
const R_TIME = 277
const CW = 5.7 // glyph width of 9.5px mono

const tick = () => Math.floor(Date.now() / 1000)
const subscribe = (cb: () => void) => {
  const id = setInterval(cb, 1000)
  return () => clearInterval(id)
}

const rad = (deg: number) => (deg * Math.PI) / 180
const xy = (r: number, deg: number) => [r * Math.sin(rad(deg)), -r * Math.cos(rad(deg))] as const
const f1 = (n: number) => n.toFixed(2)
const pad = (n: number) => String(n).padStart(2, '0')
const day = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()

function zoneTime(d: Date, tz: string) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(d)
}
const city = (tz: string) => (tz.split('/').pop() ?? tz).replace(/_/g, ' ')

function shortName(c: CallItem) {
  const s = c.label.length > 13 ? c.label.slice(0, 12).trimEnd() + '…' : c.label
  return s
}

/** Text set along an arc so it stays upright; the lower half runs the other way. */
function ArcText({ id, r, deg, text, className, children }: { id: string; r: number; deg: number; text: string; className?: string; children?: React.ReactNode }) {
  const span = ((text.length * CW + 6) / r) * (180 / Math.PI) / 2
  const [x1, y1] = xy(r, deg - span)
  const [x2, y2] = xy(r, deg + span)
  const flip = Math.cos(rad(deg)) < 0
  const d = flip ? `M${f1(x2)} ${f1(y2)}A${r} ${r} 0 0 0 ${f1(x1)} ${f1(y1)}` : `M${f1(x1)} ${f1(y1)}A${r} ${r} 0 0 1 ${f1(x2)} ${f1(y2)}`
  return (
    <>
      <path id={id} d={d} fill="none" />
      <text className={className}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {children ?? text}
        </textPath>
      </text>
    </>
  )
}

export default function DayRing({ data }: SceneProps) {
  const uid = useId().replace(/:/g, '')
  const sec = useSyncExternalStore(subscribe, tick, () => 0)
  const now = sec ? new Date(sec * 1000) : null

  const hours = now ? now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600 : 0
  const handDeg = (hours / 24) * 360
  const tz = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC'

  type Mark = { c: CallItem; deg: number; tomorrow: boolean; past: boolean; time: string }
  const marks: Mark[] = []
  const due: string[] = []
  if (now && data) {
    const today = day(now)
    const tmr = day(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1))
    for (const c of data.calls) {
      const d = new Date(c.startsAtUtc)
      if (isNaN(+d)) continue
      const k = day(d)
      if (k !== today && k !== tmr) continue
      const hr = d.getHours() + d.getMinutes() / 60
      marks.push({ c, deg: (hr / 24) * 360, tomorrow: k === tmr, past: k === today && +d < +now, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` })
    }
    const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    for (const x of data.deadlines) if (x.date.slice(0, 10) === iso) due.push(x.label)
  }

  // names around the ring, pushed apart so none overlaps its neighbour
  type Name = { key: string; deg: number; text: string; cls: string; time?: string }
  const names: Name[] = marks.map((m, i) => ({
    key: `c${i}`,
    deg: m.deg,
    text: `${shortName(m.c)} ${m.time}`,
    cls: m.tomorrow ? 'jv-day-name jv-day-name-next' : m.c.confirmed ? 'jv-day-name' : 'jv-day-name jv-day-name-warn',
  }))
  if (due.length) names.push({ key: 'due', deg: 354, text: `DUE ${due.length}`, cls: 'jv-day-name jv-day-name-warn' })
  names.sort((a, b) => a.deg - b.deg)
  for (let i = 1; i < names.length; i++) {
    const gap = (((names[i].text.length + names[i - 1].text.length) * CW) / 2 / R_NAME) * (180 / Math.PI) + 2
    if (names[i].deg - names[i - 1].deg < gap) names[i].deg = names[i - 1].deg + gap
  }

  const numbered = (h: number) => !marks.some((m) => !m.tomorrow && Math.abs(m.deg - (h / 24) * 360) < 7)

  const clocks = now
    ? [
        { x: -300, y: -300, anchor: 'start', label: `LOCAL · ${city(tz)}`, tz },
        { x: 300, y: -300, anchor: 'end', label: 'NEW YORK', tz: 'America/New_York' },
        { x: -300, y: 300, anchor: 'start', label: 'LONDON', tz: 'Europe/London', bottom: true },
      ]
    : []

  return (
    <div className="jv-day" aria-label="Day ring">
      <svg className="jv-day-svg" viewBox="-300 -300 600 600" width="600" height="600">
        {/* tracks */}
        <circle className="jv-day-track" r={R_NEXT} />
        <circle className="jv-day-dial jv-day-draw" r={R_DIAL} pathLength={1} />
        {now && <circle className="jv-day-done" r={R_DIAL} pathLength={1} strokeDasharray={`${hours / 24} 1`} transform="rotate(-90)" />}

        {/* ticks: quarter hours, hours, every third hour */}
        <g className="jv-day-ticks">
          {Array.from({ length: 96 }, (_, i) => {
            const h4 = i % 4 === 0
            const h3 = i % 12 === 0
            const len = h3 ? 11 : h4 ? 7 : i % 2 === 0 ? 4 : 2.5
            const [xa, ya] = xy(R_DIAL, i * 3.75)
            const [xb, yb] = xy(R_DIAL + len, i * 3.75)
            return <line key={i} className={h3 ? 'jv-day-tk jv-day-tk3' : h4 ? 'jv-day-tk jv-day-tk1' : 'jv-day-tk'} x1={f1(xa)} y1={f1(ya)} x2={f1(xb)} y2={f1(yb)} style={{ ['--i' as string]: i }} />
          })}
        </g>
        {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => {
          if (!numbered(h)) return null
          const [x, y] = xy(R_NUM, (h / 24) * 360)
          return (
            <text key={h} className="jv-day-num" x={f1(x)} y={f1(y)} style={{ ['--i' as string]: h * 4 }}>
              {pad(h)}
            </text>
          )
        })}

        {/* deadlines due today: notches at the end of the day */}
        {due.slice(0, 5).map((label, i) => {
          const [xa, ya] = xy(R_DIAL + 1, 360 - 2.6 * (i + 1))
          const [xb, yb] = xy(R_DIAL - 10, 360 - 2.6 * (i + 1))
          return (
            <line key={i} className="jv-day-due" x1={f1(xa)} y1={f1(ya)} x2={f1(xb)} y2={f1(yb)} style={{ ['--i' as string]: i }}>
              <title>{label}</title>
            </line>
          )
        })}

        {/* calls */}
        {marks.map((m, i) => {
          const [x, y] = xy(m.tomorrow ? R_NEXT : R_DIAL, m.deg)
          const [lx1, ly1] = xy(R_DIAL + 13, m.deg)
          const [lx2, ly2] = xy(R_NAME - 2, m.deg)
          const cls = `jv-day-mk ${m.c.confirmed ? 'jv-day-mk-on' : 'jv-day-mk-off'} ${m.tomorrow ? 'jv-day-mk-next' : ''} ${m.past ? 'jv-day-mk-past' : ''}`
          return (
            <g key={i} style={{ ['--i' as string]: i }}>
              {!m.tomorrow && <line className="jv-day-lead" x1={f1(lx1)} y1={f1(ly1)} x2={f1(lx2)} y2={f1(ly2)} />}
              <circle className={cls} cx={f1(x)} cy={f1(y)} r={m.tomorrow ? 3 : 4.6}>
                <title>{`${m.c.label}, ${m.time}${m.c.confirmed ? '' : ' (not confirmed)'}`}</title>
              </circle>
            </g>
          )
        })}
        {names.map((n, i) => (
          <g key={n.key} className="jv-day-nm" style={{ ['--i' as string]: i }}>
            <ArcText id={`${uid}n${n.key}`} r={R_NAME} deg={n.deg} text={n.text} className={n.cls} />
          </g>
        ))}

        {/* the present moment */}
        {now && (
          <g className="jv-day-hand" style={{ transform: `rotate(${handDeg}deg)` }}>
            <line x1="0" y1={-(R_NEXT - 4)} x2="0" y2={-(R_DIAL + 14)} />
            <circle cx="0" cy={-R_DIAL} r="2.4" />
            <path d={`M-3 ${-(R_DIAL + 18)}L3 ${-(R_DIAL + 18)}L0 ${-(R_DIAL + 13)}Z`} />
          </g>
        )}
        {now && (
          <ArcText id={`${uid}t`} r={R_TIME} deg={handDeg} text="00:00" className="jv-day-now">
            {`${pad(now.getHours())}:${pad(now.getMinutes())}`}
          </ArcText>
        )}

        {/* world clocks on the corners */}
        {clocks.map((c) => (
          <g key={c.label} className="jv-day-clock" style={{ ['--i' as string]: 5 }}>
            <text x={c.x + (c.anchor === 'start' ? 2 : -2)} y={c.bottom ? c.y - 20 : c.y + 12} textAnchor={c.anchor as 'start' | 'end'} className="jv-day-cl-label">
              {c.label}
            </text>
            <text x={c.x + (c.anchor === 'start' ? 2 : -2)} y={c.bottom ? c.y - 3 : c.y + 29} textAnchor={c.anchor as 'start' | 'end'} className="jv-day-cl-time">
              {zoneTime(now!, c.tz)}
            </text>
          </g>
        ))}
        {now && (
          <g className="jv-day-clock" style={{ ['--i' as string]: 6 }}>
            <text x={298} y={281} textAnchor="end" className="jv-day-cl-label">
              {new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }).format(now).toUpperCase()}
            </text>
            <text x={298} y={296} textAnchor="end" className="jv-day-cl-sub">
              INNER TRACK · TOMORROW
            </text>
          </g>
        )}

        {!data && (
          <text className="jv-day-quiet" x="0" y="294" textAnchor="middle">
            Outreach is not linked
          </text>
        )}
      </svg>
    </div>
  )
}
