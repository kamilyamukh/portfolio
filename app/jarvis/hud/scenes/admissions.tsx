'use client'
import { useMemo } from 'react'
import type { AppRow, SceneProps } from '../../lib/contracts'
import { useReveal } from './command'
import './boards.css'

const COLS = [
  { key: 'planned', label: 'Planned' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'submitted', label: 'Submitted' },
]
const DAY = 86400000
const iso = (d: Date) => d.toISOString().slice(0, 10)

function Calendar({ apps, from }: { apps: AppRow[]; from: Date }) {
  const start = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()))
  start.setTime(start.getTime() - ((start.getUTCDay() + 6) % 7) * DAY) // Monday
  const by = new Map<string, number>()
  for (const a of apps) if (a.deadline && a.status !== 'submitted') by.set(a.deadline, (by.get(a.deadline) ?? 0) + 1)
  const today = iso(from)
  const days = Array.from({ length: 56 }, (_, i) => new Date(start.getTime() + i * DAY))
  return (
    <div className="jv-bd-cal">
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="jv-bd-dow">{d}</span>)}
      {days.map((d, i) => {
        const k = iso(d), c = by.get(k)
        return (
          <span key={k} className="jv-bd-day" data-today={k === today} data-has={!!c} data-past={k < today} style={{ animationDelay: `${Math.floor(i / 7) * 70}ms` }}>
            {d.getUTCDate() === 1 || i === 0 ? <em>{d.toLocaleString('en', { month: 'short', timeZone: 'UTC' })}</em> : null}
            {c ? <b>{c}</b> : d.getUTCDate()}
          </span>
        )
      })}
    </div>
  )
}

export default function Admissions({ data }: SceneProps) {
  const n = useReveal(4, 300)
  const from = useMemo(() => (data ? new Date(data.fetchedAt) : new Date()), [data])
  if (!data) return <div className="jv-bd-none">Outreach is not linked</div>
  const apps = data.applications
  const today = iso(from)
  const next = apps
    .filter((a) => a.deadline && a.status !== 'submitted' && a.deadline >= today)
    .sort((a, b) => a.deadline!.localeCompare(b.deadline!))
    .slice(0, 6)
  const left = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / DAY)

  return (
    <div className="jv-bd jv-bd-adm">
      <header className="jv-bd-pipe">
        {COLS.map((c, i) => {
          const rows = apps.filter((a) => a.status === c.key)
          return (
            <div key={c.key} className="jv-bd-col" data-on={n >= 1 + i} data-k={c.key}>
              <span className="jv-bd-label">{c.label}</span>
              <span className="jv-bd-num">{rows.length}</span>
              <ul>
                {rows.slice(0, 4).map((r) => <li key={r.college}>{r.college}</li>)}
                {rows.length > 4 && <li className="jv-bd-more">+{rows.length - 4} more</li>}
              </ul>
              {i < 2 && <svg className="jv-bd-arrow" viewBox="0 0 40 10"><path d="M0 5H38M33 1l5 4-5 4" /></svg>}
            </div>
          )
        })}
      </header>
      <section className="jv-bd-cell" data-on={n >= 4}>
        <div className="jv-bd-head"><span className="jv-bd-label">Next eight weeks</span></div>
        <Calendar apps={apps} from={from} />
      </section>
      <section className="jv-bd-cell" data-on={n >= 4}>
        <div className="jv-bd-head"><span className="jv-bd-label">Nearest deadlines</span></div>
        <table className="jv-bd-tbl">
          <tbody>
            {next.map((a) => (
              <tr key={a.college}>
                <td>{a.college}</td><td>{a.owner}</td><td>{a.round}</td>
                <td data-hot={left(a.deadline!) <= 7}>{left(a.deadline!)}d</td>
              </tr>
            ))}
            {!next.length && <tr><td>No open deadlines</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  )
}
