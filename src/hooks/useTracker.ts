import { isMatch } from 'date-fns'
import { useEffect, useRef, useState } from 'react'
import { parseDateCode } from '../lib/dateCode'
import type { Tracker } from '../lib/timeline'
import { derive, openVault, seal, type Sealed, type VaultKey } from '../lib/vault'

// Reuse the old key so enabling protection replaces any plaintext in one write.
const STORAGE = 'date-code'
type Session = { data?: Tracker; sealed?: Sealed; vault?: VaultKey }
function load(): Session {
  try {
    const raw = localStorage.getItem(STORAGE)
    if (!raw) return {}
    if (parseDateCode(raw, new Date())) return { data: { code: raw } }
    const record = JSON.parse(raw)
    if (record.ciphertext) return { sealed: record }
    const validDates = [record.birth, record.due, record.appointment].every(
      (day) => day === undefined || (typeof day === 'string' && isMatch(day, 'yyyy-MM-dd')),
    )
    if (validDates && typeof record.code === 'string' && parseDateCode(record.code, new Date())) {
      return { data: record }
    }
  } catch {
    /* Private storage may be unavailable. */
  }
  return {}
}

export function useTracker() {
  const [session, setSession] = useState(load)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const revision = useRef(0)
  const lock = () => {
    revision.current++
    setBusy(false)
    setError('')
    setSession((prev) => (prev.sealed ? { sealed: prev.sealed } : prev))
  }
  useEffect(() => {
    const hide = () => {
      // Conceal dialogs as well as the page while the task switcher is visible.
      document.documentElement.toggleAttribute('data-hidden', document.hidden)
      if (document.hidden) lock()
    }
    const sync = (e: StorageEvent) => {
      if (e.key === STORAGE || e.key === null) {
        lock()
        setSession(load())
      }
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', lock)
    window.addEventListener('storage', sync)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', lock)
      window.removeEventListener('storage', sync)
    }
  }, [])

  async function unlock(pin: string) {
    const id = ++revision.current
    setBusy(true)
    setError('')
    try {
      const unlocked = await openVault(session.sealed!, pin)
      if (id === revision.current) setSession({ ...session, ...unlocked })
    } catch {
      if (id === revision.current) setError('Could not unlock. Check your PIN.')
    } finally {
      if (id === revision.current) setBusy(false)
    }
  }

  // Omit pin to keep the current protection; null explicitly removes it.
  async function save(data: Tracker, pin?: string | null) {
    const id = ++revision.current
    setBusy(true)
    setError('')
    try {
      const vault = pin === undefined ? session.vault : pin ? await derive(pin) : undefined
      const sealed = vault ? await seal(data, vault) : undefined
      if (id !== revision.current) return false
      localStorage.setItem(STORAGE, JSON.stringify(sealed ?? data))
      setSession({ data, vault, sealed })
      return true
    } catch {
      if (id !== revision.current) return false
      if (!session.sealed && pin === undefined) {
        setSession({ data })
        setError('Storage unavailable. Changes are temporary.')
        return true
      }
      setError('Could not save securely. Check browser storage and HTTPS.')
      return false
    } finally {
      if (id === revision.current) setBusy(false)
    }
  }

  function clear() {
    try {
      localStorage.removeItem(STORAGE)
      lock()
      setSession({})
    } catch {
      setError('Could not delete data. Check your browser storage.')
    }
  }
  return { ...session, save, clear, lock, unlock, busy, error, dismiss: () => setError('') }
}
export type Store = ReturnType<typeof useTracker>
