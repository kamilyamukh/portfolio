'use client'
import { useState } from 'react'
import './gate.css'

const MESSAGES: Record<number, string> = {
  401: 'Access denied.',
  429: 'Too many attempts. Try again in ten minutes.',
}

export default function Gate() {
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy || !value) return
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/jarvis/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: value }),
      })
      if (res.ok) return location.reload()
      setError(MESSAGES[res.status] ?? 'Access denied.')
      setValue('')
    } catch {
      setError('Access denied.')
    }
    setBusy(false)
  }

  return (
    <form className="jv-gate" onSubmit={submit}>
      <div className="jv-gate-ring" aria-hidden>
        <svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="96" className="faint" />
          <circle cx="100" cy="100" r="84" className="arc" pathLength="100" />
          <path d="M100 4v10M100 186v10M4 100h10M186 100h10" className="tick" />
        </svg>
      </div>
      <label className="jv-gate-label" htmlFor="jv-pass">
        <span>01</span> Access code
      </label>
      <div className="jv-gate-field">
        <i className="c tl" /><i className="c tr" /><i className="c bl" /><i className="c br" />
        <input
          id="jv-pass"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={busy}
          aria-invalid={!!error}
          aria-describedby="jv-gate-msg"
        />
      </div>
      <p id="jv-gate-msg" className="jv-gate-msg" role="alert">{error}</p>
    </form>
  )
}
