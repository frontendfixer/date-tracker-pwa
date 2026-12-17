import { useEffect, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import type { Timeline } from '../lib/timeline'

// Capture only the live tracker, never the device screen, dialog or lock screen.
async function captureTracker() {
  const screen = document.querySelector<HTMLElement>('.stage > .screen')
  const tracker = screen?.querySelector('.reveal')
  if (!screen || !tracker) throw new Error('No tracker to capture')

  const arc = tracker.querySelector('.arc')
  const animations = [...tracker.getAnimations(), ...(arc?.getAnimations() ?? [])]
  const [{ domToBlob }] = await Promise.all([
    import('modern-screenshot'),
    document.fonts.ready,
    Promise.allSettled(animations.map((animation) => animation.finished)),
  ])
  if (!tracker.isConnected || document.hidden) throw new Error('Tracker is no longer visible')
  const stage = getComputedStyle(screen.parentElement!)
  return domToBlob(screen, {
    scale: 2,
    maximumCanvasSize: 4096,
    backgroundColor: stage.backgroundColor,
    style: { background: stage.background },
    filter: (node) =>
      node.parentElement !== screen || (node instanceof Element && node.matches('header, .reveal')),
    onCloneNode(clone) {
      // CountUp exposes the final value immediately, even mid-animation.
      if (!(clone instanceof HTMLElement)) return
      const figure = clone.querySelector('.figure')
      const final = clone.querySelector('.total .sr-only')?.textContent
      if (figure && final) figure.textContent = final
    },
  })
}

export function Share({ time }: { time: Timeline }) {
  const [capture, setCapture] = useState<{ file: File; url: string }>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let url: string
    setCapture(undefined)
    setError('')
    captureTracker()
      .then((blob) => {
        if (!active) return
        url = URL.createObjectURL(blob)
        setCapture({ file: new File([blob], 'since.png', { type: 'image/png' }), url })
      })
      .catch(() => {
        if (active) setError('Could not capture the tracker. Close this preview and try again.')
      })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [time.today])

  async function share(file: File) {
    try {
      await navigator.share({ files: [file] })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setError('Try saving the screenshot instead.')
    }
  }
  return (
    <>
      {!capture && !error && <p role="status">Preparing screenshot…</p>}
      {capture && (
        <>
          <img className="preview" src={capture.url} alt="Screenshot of your tracker" />
          <p>Check the preview before sharing. It includes the dates and appointments on your screen.</p>
          {navigator.canShare?.({ files: [capture.file] }) && (
            <button className="primary" onClick={() => share(capture.file)}>
              <Share2 />
              Share screenshot
            </button>
          )}
          <a href={capture.url} download="since.png">
            <Download />
            Save screenshot
          </a>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
