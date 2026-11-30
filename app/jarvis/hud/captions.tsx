'use client'
// Captions: one centered block of at most two lines. Spoken words bright, the
// active word brightest, coming words dim. A new sentence fades in.
import { useState } from 'react'
import type { CaptionsProps, Word } from '../lib/contracts'
import './captions.css'

const PAGE_CHARS = 84 // about two lines at the caption width

/** Splits the words into pages of roughly two lines and picks the active one. */
function page(words: Word[], index: number): { from: number; to: number } {
  const pages: number[] = [0]
  let chars = 0
  words.forEach((w, i) => {
    chars += w.text.length + 1
    if (chars > PAGE_CHARS && i > pages[pages.length - 1]) {
      pages.push(i)
      chars = w.text.length + 1
    }
  })
  const at = Math.max(0, index)
  let p = pages.length - 1
  while (p > 0 && pages[p] > at) p--
  return { from: pages[p], to: pages[p + 1] ?? words.length }
}

export default function Captions({ words, index }: CaptionsProps) {
  // A new sentence is a list that starts differently; it remounts the block.
  const head = words[0] ? `${words[0].text}@${words[0].start}` : ''
  const [seen, setSeen] = useState({ head, n: 0 })
  if (head && head !== seen.head) setSeen({ head, n: seen.n + 1 })
  if (!words.length) return null
  const { from, to } = page(words, index)

  return (
    <p className="jv-cap" aria-live="off">
      <span key={`${seen.n}:${from}`} className="jv-cap-in">
        {words.slice(from, to).map((w, i) => {
          const at = from + i
          return (
            <span key={at} className="jv-cap-w" data-s={at < index ? 'done' : at === index ? 'now' : 'next'}>
              {w.text}{' '}
            </span>
          )
        })}
      </span>
    </p>
  )
}
