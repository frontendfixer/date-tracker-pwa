const interval = 30 * 60 * 1000
const failed = 'Could not check for updates. Try again later.'
const offline = 'You’re offline. We’ll check again when you reconnect.'

type UpdateEvents = {
  checking(value: boolean): void
  finished(message: string): void
  ready(value: boolean): void
  applying(value: boolean): void
}

// Watch the generated Workbox worker directly so no plugin callback can
// reload a running app before this window has accepted the update.
export function monitorUpdates(events: UpdateEvents) {
  const sw = navigator.serviceWorker
  let registration: ServiceWorkerRegistration | undefined
  let controller = sw.controller
  let installing: ServiceWorker | null = null
  let pending = false
  let stopped = false
  let applying = false
  let reloadOnly = false
  let timeout: number | undefined

  function finish(message: string) {
    events.checking(false)
    events.finished(message)
  }
  function available() {
    finish('')
    events.ready(true)
  }
  function onController() {
    // Another window may accept the update. Never reload this one mid-edit.
    if (applying) return window.location.reload()
    if (controller && controller !== sw.controller) {
      reloadOnly = true
      available()
    }
    controller = sw.controller
  }
  function onState() {
    if (installing?.state === 'installed' && registration?.active) available()
    else if (installing?.state === 'redundant') finish(failed)
    else if (installing?.state === 'activated') finish('')
  }
  function watchInstall() {
    installing?.removeEventListener('statechange', onState)
    installing = registration?.installing ?? null
    if (installing) {
      events.checking(true)
      installing.addEventListener('statechange', onState)
    }
  }
  async function runCheck() {
    if (pending || applying || document.hidden) return
    if (registration?.waiting || registration?.installing || reloadOnly) return
    if (!navigator.onLine) return finish(offline)
    pending = true
    events.checking(true)
    try {
      if (!registration) {
        const reg = await sw.register('/sw.js', { updateViaCache: 'none' })
        if (stopped) return
        registration = reg
        reg.addEventListener('updatefound', watchInstall)
      }
      if (!registration.installing && !registration.waiting && registration.active) {
        await registration.update()
      }
      if (stopped) return
      if (registration.waiting) available()
      else if (registration.installing) watchInstall()
      else finish('')
    } catch {
      if (!stopped) finish(navigator.onLine ? failed : offline)
    } finally {
      pending = false
    }
  }
  function apply() {
    if (reloadOnly) return window.location.reload()
    const waiting = registration?.waiting
    if (!waiting) {
      events.ready(false)
      void runCheck()
      return
    }
    applying = true
    events.applying(true)
    waiting.postMessage({ type: 'SKIP_WAITING' })
    timeout = window.setTimeout(() => {
      applying = false
      events.applying(false)
      events.finished('Update stalled. Please retry or close and reopen Since.')
    }, 15000)
  }
  sw.addEventListener('controllerchange', onController)
  document.addEventListener('visibilitychange', runCheck)
  window.addEventListener('online', runCheck)
  window.addEventListener('focus', runCheck)
  const timer = window.setInterval(runCheck, interval)
  void runCheck()
  function stop() {
    stopped = true
    window.clearTimeout(timeout)
    window.clearInterval(timer)
    sw.removeEventListener('controllerchange', onController)
    registration?.removeEventListener('updatefound', watchInstall)
    installing?.removeEventListener('statechange', onState)
    document.removeEventListener('visibilitychange', runCheck)
    window.removeEventListener('online', runCheck)
    window.removeEventListener('focus', runCheck)
  }
  return { check: runCheck, apply, stop }
}
