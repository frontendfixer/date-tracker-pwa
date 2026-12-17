import { useEffect, useState } from 'react'

const tag = 'since-weekly'
interface PeriodicRegistration extends ServiceWorkerRegistration {
  periodicSync?: {
    register(tag: string, options: { minInterval: number }): Promise<void>
    unregister(tag: string): Promise<void>
  }
}
function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Session only */
  }
}
const themes = ['System', 'Light', 'Dark']
export function useDevice(today: Date, badge?: number) {
  const [theme, setTheme] = useState(() => read('theme') || 'System')
  const [awake, setAwake] = useState(false)
  const [reminder, setReminder] = useState(() => read(tag) || 'Off')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)')
    const update = () => {
      const dark = theme === 'System' ? media.matches : theme === 'Dark'
      document.documentElement.dataset.theme = dark ? 'dark' : 'light'
      document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach((m) => m.setAttribute('content', dark ? '#19171f' : '#fbf7f0'))
    }
    write('theme', theme)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [theme])
  useEffect(() => {
    if (badge) navigator.setAppBadge?.(badge).catch(() => {})
    else navigator.clearAppBadge?.().catch(() => {})
  }, [badge])
  useEffect(() => {
    if (!awake) return
    let active = true
    let lock: WakeLockSentinel | undefined
    async function request() {
      if (document.hidden) return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (!active) void lock.release()
      } catch {
        setAwake(false)
        setNotice('Your device could not keep the screen awake.')
      }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      active = false
      void lock?.release()
      document.removeEventListener('visibilitychange', request)
    }
  }, [awake])

  useEffect(() => {
    if (reminder === 'Off') return
    const check = () => {
      if (!document.hidden) navigator.serviceWorker?.controller?.postMessage({ type: tag, action: 'check' })
    }
    check()
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [reminder, today])

  async function notifications(enable: boolean) {
    setNotice('')
    try {
      if (enable && (!('Notification' in window) || !navigator.serviceWorker?.controller)) {
        setNotice('Open the installed app after its first load in a browser with notification support.')
        return
      }
      if (enable && (await Notification.requestPermission()) !== 'granted') {
        setNotice('Notifications are disabled in your browser.')
        return
      }
      const reg: PeriodicRegistration | undefined = await navigator.serviceWorker?.getRegistration()
      reg?.active?.postMessage({ type: tag, action: enable ? 'start' : 'stop' })
      let status = 'Off'
      if (enable) {
        status = 'On opening the app'
        if (reg?.periodicSync) {
          try {
            await reg.periodicSync.register(tag, { minInterval: 86400000 })
            status = 'Background when available'
          } catch {
            /* Fall back to on-open checks. */
          }
        }
      } else await reg?.periodicSync?.unregister(tag).catch(() => {})
      setReminder(status)
      write(tag, status)
    } catch {
      setNotice('Unable to change reminders on this device.')
    }
  }
  return {
    theme,
    cycle: () => setTheme(themes[(themes.indexOf(theme) + 1) % themes.length]),
    awake,
    setAwake,
    reminder,
    notifications,
    notice,
    setNotice,
  }
}
export type Device = ReturnType<typeof useDevice>
