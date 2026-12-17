import { afterEach, describe, expect, it, vi } from 'vitest'
import { monitorUpdates } from '../lib/updates'

function setup() {
  vi.useFakeTimers()
  const worker = Object.assign(new EventTarget(), { state: 'installing', postMessage: vi.fn() })
  const registration = Object.assign(new EventTarget(), {
    update: vi.fn().mockResolvedValue(undefined),
    active: {},
    installing: null as typeof worker | null,
    waiting: null as typeof worker | null,
  })
  const serviceWorker = Object.assign(new EventTarget(), {
    register: vi.fn().mockResolvedValue(registration),
    controller: {},
  })
  const win = Object.assign(new EventTarget(), {
    setInterval,
    clearInterval,
    setTimeout,
    clearTimeout,
    location: { reload: vi.fn() },
  })
  const doc = Object.assign(new EventTarget(), { hidden: false })
  const device = { serviceWorker, onLine: true }
  vi.stubGlobal('window', win)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('navigator', device)
  const events = { checking: vi.fn(), ready: vi.fn(), finished: vi.fn(), applying: vi.fn() }
  const monitor = monitorUpdates(events)
  return { monitor, worker, registration, serviceWorker, win, doc, device, events }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('installed PWA updates', () => {
  it('checks at startup, on resume, reconnect, and every 30 minutes only while visible', async () => {
    const { monitor, registration, win, doc, device, events } = setup()
    await vi.advanceTimersByTimeAsync(0)
    expect(registration.update).toHaveBeenCalledTimes(1)
    doc.hidden = true
    await vi.advanceTimersByTimeAsync(30 * 60_000)
    expect(registration.update).toHaveBeenCalledTimes(1)
    doc.hidden = false
    doc.dispatchEvent(new Event('visibilitychange'))
    win.dispatchEvent(new Event('focus')) // coalesce overlapping checks
    await vi.advanceTimersByTimeAsync(30 * 60_000)
    expect(registration.update).toHaveBeenCalledTimes(3)
    device.onLine = false
    await monitor.check()
    expect(events.finished).toHaveBeenLastCalledWith(expect.stringMatching(/offline/))
    device.onLine = true
    win.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(registration.update).toHaveBeenCalledTimes(4)
    monitor.stop()
    win.dispatchEvent(new Event('focus'))
    await vi.advanceTimersByTimeAsync(30 * 60_000)
    expect(registration.update).toHaveBeenCalledTimes(4)
  })

  it('waits for a successful install, explicit consent and controller change before reloading', async () => {
    const { monitor, worker, registration, events, serviceWorker, win } = setup()
    await vi.advanceTimersByTimeAsync(0)
    registration.installing = worker
    registration.dispatchEvent(new Event('updatefound'))
    expect(events.ready).not.toHaveBeenCalled()
    registration.installing = null
    registration.waiting = worker
    worker.state = 'installed'
    worker.dispatchEvent(new Event('statechange'))
    expect(events.ready).toHaveBeenCalledWith(true)
    expect(worker.postMessage).not.toHaveBeenCalled()
    monitor.apply()
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' })
    expect(win.location.reload).not.toHaveBeenCalled()
    serviceWorker.dispatchEvent(new Event('controllerchange'))
    expect(win.location.reload).toHaveBeenCalledOnce()
    monitor.stop()
  })

  it('can recover from a failed check and never reloads on behalf of another window', async () => {
    const { monitor, registration, events, serviceWorker, win } = setup()
    registration.update.mockRejectedValueOnce(new Error('network unavailable'))
    await vi.advanceTimersByTimeAsync(0)
    expect(events.finished).toHaveBeenLastCalledWith(expect.stringMatching(/Could not check/))
    await monitor.check()
    expect(events.finished).toHaveBeenLastCalledWith('')
    serviceWorker.controller = {}
    serviceWorker.dispatchEvent(new Event('controllerchange'))
    expect(events.ready).toHaveBeenCalledWith(true)
    expect(win.location.reload).not.toHaveBeenCalled()
    monitor.apply()
    expect(win.location.reload).toHaveBeenCalledOnce()
    monitor.stop()
  })
})
