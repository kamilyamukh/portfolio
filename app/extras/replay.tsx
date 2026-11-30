'use client'

import { useState, type ReactNode } from 'react'

// A figure plays once when it scrolls into view. Clicking it plays it again:
// the figure is remounted, which is how the stageshow kit replays a scene.
export default function Replay({ label, children }: { label?: string; children: ReactNode }) {
  const [run, setRun] = useState(0)
  return (
    <div role="img" aria-label={label} className="mt-4 cursor-pointer" onClick={() => setRun((n) => n + 1)}>
      <div key={run}>{children}</div>
    </div>
  )
}
