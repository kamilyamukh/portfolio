'use client'

import { Icon as Iconify } from '@iconify/react/offline'
import type { IconifyIcon } from '@iconify/react/offline'

// Small Hugeicons mark that sits on the text baseline. Decorative.
export function Mark({ icon, size = 14, className = '' }: { icon: IconifyIcon; size?: number; className?: string }) {
  return <Iconify icon={icon} width={size} height={size} aria-hidden="true" className={`inline-block shrink-0 ${className}`} />
}
