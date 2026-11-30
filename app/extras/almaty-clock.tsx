'use client'

import { useSyncExternalStore } from 'react'

const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit', hour12: false })

// The snapshot is a "HH:MM" string, so React re-renders only when the minute changes.
function subscribe(cb: () => void) {
  const id = setInterval(cb, 10_000)
  return () => clearInterval(id)
}

export default function AlmatyClock() {
  const t = useSyncExternalStore(subscribe, () => fmt.format(new Date()), () => '')
  if (!t) return null
  return <span className="tabular-nums"> · {t}</span>
}
