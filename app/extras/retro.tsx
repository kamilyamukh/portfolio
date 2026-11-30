'use client'

import { useEffect } from 'react'

const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

// Konami code toggles data-retro on <html>; the look itself lives in globals.css.
export default function Retro() {
  useEffect(() => {
    let i = 0
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      i = k === CODE[i] ? i + 1 : k === CODE[0] ? 1 : 0
      if (i === CODE.length) {
        i = 0
        document.documentElement.toggleAttribute('data-retro')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return null
}
