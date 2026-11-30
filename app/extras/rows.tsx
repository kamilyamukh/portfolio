'use client'

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import plusIcon from '@iconify-icons/hugeicons/add-01'
import { Mark } from './mark'
import Replay from './replay'

// The page at rest is one screen of short lines. A line with more to show is
// a button: it opens in place with the longer text and its figure, and the
// line that was open closes. Only one is open at a time, so the page stays
// short.

// `open` is undefined until the visitor has opened a line: that ends the cue.
type OpenId = string | null | undefined
const Open = createContext<{ open: OpenId; setOpen: (id: string | null) => void }>({ open: undefined, setOpen: () => {} })

export function Rows({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<OpenId>(undefined)
  return <Open.Provider value={{ open, setOpen }}>{children}</Open.Provider>
}

type RowProps = {
  title: string
  tagline: string
  /** The longer text shown when the line is open. */
  children: ReactNode
  figure?: ReactNode
  /** What the figure shows, for screen readers. */
  label?: string
  logo?: ReactNode
  /** This line's mark pulses a few times, until any line has been opened, to show that lines open. */
  cue?: boolean
}

export function Row({ title, tagline, children, figure, label, logo, cue }: RowProps) {
  const id = useId()
  const { open, setOpen } = useContext(Open)
  const isOpen = open === id
  // The panel's content is mounted on opening (so the figure plays then) and
  // kept until the closing motion has finished.
  const [shown, setShown] = useState(false)
  const li = useRef<HTMLLIElement>(null)

  useEffect(() => {
    if (isOpen) return
    const t = setTimeout(() => setShown(false), 460)
    return () => clearTimeout(t)
  }, [isOpen])

  function toggle() {
    if (isOpen) return setOpen(null)
    setShown(true)
    setOpen(id)
    // Once it has opened, bring the whole entry into view.
    setTimeout(() => li.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 480)
  }

  return (
    <li ref={li} className="scroll-my-6">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        aria-controls={`${id}-panel`}
        className="group flex w-full cursor-pointer items-start gap-3 py-[5px] text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="font-medium decoration-ink/30 decoration-1 underline-offset-[3px] group-hover:underline">{title}</span>
          <span className="text-muted"> · {tagline}</span>
        </span>
        <Mark
          icon={plusIcon}
          size={13}
          className={`mt-[5px] text-muted transition-[transform,color] duration-300 group-hover:text-ink motion-reduce:transition-none ${isOpen ? 'rotate-45' : ''} ${cue && open === undefined ? 'cue-pulse' : ''}`}
        />
      </button>
      <div id={`${id}-panel`} className="row-panel" data-open={isOpen || undefined}>
        <div className="min-h-0 overflow-hidden">
          {shown && (
            <div className="pt-2 pb-6">
              {logo && <div className="mb-2">{logo}</div>}
              <div className="text-ink/80">{children}</div>
              {figure && <Replay label={label}>{figure}</Replay>}
            </div>
          )}
        </div>
      </div>
    </li>
  )
}

/** A line with nothing more behind it. */
export function Line({ children }: { children: ReactNode }) {
  return <li className="py-[5px]">{children}</li>
}
