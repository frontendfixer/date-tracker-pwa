import { useEffect, useState } from 'react'
import { Download, Share2 } from 'lucide-react'
import { dayCount, fullDate, type Timeline } from '../lib/timeline'
import { formatQuantity } from '../lib/format'

async function makeCard({ age, baby, due, today }: Timeline): Promise<Blob> {
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1080
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1080)
  gradient.addColorStop(0, '#ffeddc')
  gradient.addColorStop(1, '#f2dcd8')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1080, 1080)
  ctx.beginPath()
  ctx.arc(540, 540, 466, 0, 2 * Math.PI)
  ctx.fillStyle = '#fffaf3'
  ctx.fill()
  ctx.strokeStyle = '#c27b79'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.textAlign = 'center'
  ctx.fillStyle = '#854251'
  ctx.font = '500 46px "Fraunces Variable", serif'
  ctx.fillText('✧  Since  ✧', 540, 250)
  ctx.font = '600 210px "Fraunces Variable", serif'
  ctx.fillText(String(age.days), 540, 495, 790)
  ctx.font = '500 52px "Fraunces Variable", serif'
  ctx.fillText(`${age.days === 1 ? 'day' : 'days'} ${baby ? 'old' : 'along'}`, 540, 571)
  ctx.fillStyle = '#492f37'
  ctx.font = '500 38px "Inter Variable", sans-serif'
  ctx.fillText(`${formatQuantity(age.weeks, 'week')} · ${dayCount(age.weekRemainderDays)}`, 540, 692)
  ctx.font = '400 32px "Inter Variable", sans-serif'
  ctx.fillText(baby ? fullDate(today) : `Due ${fullDate(due)}`, 540, 790)
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject())))
}

export function Share({ time }: { time: Timeline }) {
  const [card, setCard] = useState<{ file: File; url: string }>()
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let url: string
    makeCard(time)
      .then((blob) => {
        if (!active) return
        url = URL.createObjectURL(blob)
        setCard({ file: new File([blob], 'since.png', { type: 'image/png' }), url })
      })
      .catch(() => setError('Unable to create this image.'))
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [time.today])
  async function share() {
    try {
      await navigator.share({ files: [card!.file] })
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setError('Try saving the image instead.')
    }
  }
  return (
    <>
      {card && (
        <>
          <img className="preview" src={card.url} alt="Preview of your progress card" />
          <p>Only the details shown above will be shared.</p>
          {navigator.canShare?.({ files: [card.file] }) && (
            <button className="primary" onClick={share}>
              <Share2 />
              Share image
            </button>
          )}
          <a href={card.url} download="since.png">
            <Download />
            Save image
          </a>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </>
  )
}
