'use client'

import { useEffect } from 'react'

// Two small things for whoever looks closer: a note in the console, and a tab
// title that changes while the page is in the background.
export default function Whispers() {
  useEffect(() => {
    console.info('%cHi. The keys A to J play, P plays a tune, and ? lists the rest.', 'font: 13px system-ui; color: #767672')
    const title = document.title
    const onVisibility = () => {
      document.title = document.hidden ? 'Still here, at the piano' : title
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      document.title = title
    }
  }, [])
  return null
}
