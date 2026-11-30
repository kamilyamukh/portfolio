'use client'

import { useEffect, useState } from 'react'
import copyIcon from '@iconify-icons/hugeicons/copy-01'
import tickIcon from '@iconify-icons/hugeicons/tick-02'
import { Mark } from './mark'

// The mailto link stays; a small button beside it copies the address.
export default function CopyEmail({ email, className }: { email: string; className: string }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const id = setTimeout(() => setDone(false), 1600)
    return () => clearTimeout(id)
  }, [done])

  return (
    <span className="inline-flex items-center gap-1.5">
      <a href={`mailto:${email}`} className={className}>{email}</a>
      <button
        type="button"
        aria-label="Copy email address"
        onClick={() => navigator.clipboard?.writeText(email).then(() => setDone(true), () => {})}
        className="cursor-pointer text-muted transition-colors hover:text-ink"
      >
        <Mark icon={done ? tickIcon : copyIcon} size={14} />
      </button>
      <span role="status" className="sr-only">{done ? 'Email address copied' : ''}</span>
      <span aria-hidden="true" className="text-muted transition-opacity duration-300" style={{ opacity: done ? 1 : 0 }}>Copied</span>
    </span>
  )
}
