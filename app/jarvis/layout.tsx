import type { Metadata } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google'
import './hud/tokens.css'

export const metadata: Metadata = {
  title: 'Jarvis',
  robots: { index: false, follow: false },
}

const sans = IBM_Plex_Sans({
  weight: ['300', '400', '500'],
  subsets: ['latin', 'cyrillic'],
  variable: '--font-plex-sans',
})
const mono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin', 'cyrillic'],
  variable: '--font-plex-mono',
})

export default function JarvisLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`jv ${sans.variable} ${mono.variable}`}
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background:
          'radial-gradient(ellipse at 50% 42%, var(--jv-bg-2) 0%, var(--jv-bg) 70%)',
        color: 'var(--jv-text)',
        fontFamily: 'var(--jv-sans)',
      }}
    >
      {children}
    </div>
  )
}
