'use client'

import { useEffect, useRef, useState } from 'react'

const REST = 'ametkaliyeva'

// "Kamilya Mukh" is a button: it types the rest of the surname, and back.
export default function Name() {
  const [n, setN] = useState(0)
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])

  function toggle() {
    const next = !open
    setOpen(next)
    if (timer.current) clearInterval(timer.current)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setN(next ? REST.length : 0)
      return
    }
    timer.current = setInterval(() => {
      setN((v) => {
        const w = v + (next ? 1 : -1)
        if (w <= 0 || w >= REST.length) clearInterval(timer.current!)
        return Math.min(REST.length, Math.max(0, w))
      })
    }, 70)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={open}
      aria-label={open ? 'Kamilya Mukhametkaliyeva. Shorten the surname' : 'Kamilya Mukh. Show the full surname'}
      title="Click me"
      className="name-cue cursor-pointer text-left font-[inherit]"
    >
      Kamilya Mukh{REST.slice(0, n)}
      {/* A blinking caret after the name: the cue that there is more to type. */}
      <span aria-hidden="true" className="caret" />
    </button>
  )
}
