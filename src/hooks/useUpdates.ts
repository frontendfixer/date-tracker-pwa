import { useEffect, useRef, useState } from 'react'

import { monitorUpdates } from '../lib/updates'

export function useUpdates() {
  const [status, setStatus] = useState('')
  const [checked, setChecked] = useState<Date>()
  const [checking, setChecking] = useState(false)
  const [ready, setReady] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [applying, setApplying] = useState(false)
  const check = useRef<() => void>(() => {})
  const apply = useRef<() => void>(() => {})

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
      setStatus('Updates require the production app on HTTPS or localhost.')
      return
    }
    const updates = monitorUpdates({
      checking: setChecking,
      finished(message) {
        setStatus(message)
        if (!message) setChecked(new Date())
      },
      ready(value) {
        setReady(value)
        setDismissed(false)
      },
      applying: setApplying,
    })
    check.current = updates.check
    apply.current = updates.apply
    return updates.stop
  }, [])

  return {
    ready,
    applying,
    checking,
    status,
    checked,
    dismissed,
    check: () => check.current(),
    apply: () => apply.current(),
    later: () => setDismissed(true),
  }
}
export type Updates = ReturnType<typeof useUpdates>
