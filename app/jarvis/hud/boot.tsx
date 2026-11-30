'use client'
// The start-up: terse system lines tick by, hairlines draw a frame, a thin ring
// closes where the core will be, then the layer clears to the page. About
// 2.5 s. Any key or click ends it; reduced motion skips it. onDone fires once.
import { useEffect, useRef } from 'react'
import type { BootProps } from '../lib/contracts'
import './boot.css'

export const BOOT_MS = 2500

const LINES: [string, string][] = [
  ['Optics calibrated', 'ok'],
  ['Audio path open', 'ok'],
  ['Memory mounted', 'ok'],
  ['Outreach link', 'standby'],
  ['Core ready', 'live'],
]

export default function Boot({ onDone }: BootProps) {
  const done = useRef(false)
  const cb = useRef(onDone)
  useEffect(() => {
    cb.current = onDone
  })

  useEffect(() => {
    const finish = () => {
      if (done.current) return
      done.current = true
      cb.current()
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }
    const timer = setTimeout(finish, BOOT_MS)
    window.addEventListener('keydown', finish)
    window.addEventListener('pointerdown', finish)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', finish)
      window.removeEventListener('pointerdown', finish)
    }
  }, [])

  return (
    <div className="jv-boot" aria-hidden="true">
      <i className="jv-boot-br is-tl" />
      <i className="jv-boot-br is-tr" />
      <i className="jv-boot-br is-bl" />
      <i className="jv-boot-br is-br" />
      <i className="jv-boot-rule is-l" />
      <i className="jv-boot-rule is-r" />
      <svg className="jv-boot-ring" viewBox="0 0 400 400">
        <circle cx="200" cy="200" r="199" pathLength={1} className="jv-boot-arc" />
        <circle cx="200" cy="200" r="168" className="jv-boot-inner" />
        <path d="M200 0v10M200 390v10M0 200h10M390 200h10" className="jv-boot-tick" />
      </svg>
      <ul className="jv-boot-log">
        {LINES.map(([text, status], i) => (
          <li key={text} style={{ animationDelay: `${300 + i * 320}ms` }}>
            <span>{text}</span>
            <b className={`is-${status}`} style={{ animationDelay: `${440 + i * 320}ms` }}>
              {status}
            </b>
          </li>
        ))}
      </ul>
    </div>
  )
}
