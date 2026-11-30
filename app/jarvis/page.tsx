import { Suspense } from 'react'
import Gate from './gate'
import Jarvis from './jarvis'
import { hasSession } from './lib/session'

async function Door() {
  return (await hasSession()) ? <Jarvis /> : <Gate />
}

export default function Page() {
  return (
    <Suspense>
      <Door />
    </Suspense>
  )
}
