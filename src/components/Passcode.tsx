import { CalendarDays, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { parseDateCode } from '../lib/dateCode'
import { iso } from '../lib/timeline'
import { WelcomeArt } from './Art'
import type { Store } from '../hooks/useTracker'

export function Passcode({ today, store, reset }: { today: Date; store: Store; reset: () => void }) {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  if (store.sealed)
    return (
      <form
        className="welcome"
        onSubmit={(e) => {
          e.preventDefault()
          void store.unlock(value)
          setValue('')
        }}
      >
        <LockKeyhole size={40} />
        <h1>Welcome back</h1>
        <label htmlFor="pin">Enter your PIN to unlock Since.</label>
        <input
          id="pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]{6,}"
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="primary" disabled={store.busy}>
          Unlock
        </button>
        <button type="button" className="quiet" onClick={reset}>
          Forgot PIN? Reset app
        </button>
      </form>
    )
  function apply(raw: string) {
    const code = raw.replace(/\D/g, '').slice(0, 6)
    setValue(code)
    setInvalid(false)
    if (code.length < 6) return
    if (!parseDateCode(code, today)) {
      setInvalid(true)
      navigator.vibrate?.(30)
    } else {
      void store.save({ code })
    }
  }
  return (
    <section className="welcome">
      <WelcomeArt />
      <h1>
        When did your last
        <br />
        period start?
      </h1>
      <p>Enter the first day of your last period.</p>
      <label className={`digits ${invalid ? 'invalid' : ''}`}>
        <input
          type="text"
          inputMode="numeric"
          aria-label="First day of last period, DDMMYY"
          aria-invalid={invalid}
          autoComplete="off"
          value={value}
          maxLength={6}
          onChange={(e) => apply(e.target.value)}
          onFocus={(e) => {
            if (invalid) e.target.select()
          }}
          onPaste={(e) => {
            e.preventDefault()
            apply(e.clipboardData.getData('text'))
          }}
        />
        {['DD', 'MM', 'YY'].map((hint, i) => {
          const part = value.slice(i * 2, i * 2 + 2)
          return (
            <span key={hint} className={Math.floor(value.length / 2) === i ? 'current' : ''}>
              {part}
              <span>{hint.slice(part.length)}</span>
            </span>
          )
        })}
      </label>
      {invalid && <div role="alert">Use DDMMYY, today or earlier.</div>}
      <label className="calendar-link">
        <CalendarDays size={18} />
        Choose from calendar
        <input
          type="date"
          aria-label="Choose from calendar"
          min="2000-01-01"
          max={iso(today)}
          onChange={(e) => {
            const date = e.target.value
            if (date && e.target.validity.valid) apply(format(parseISO(date), 'ddMMyy'))
          }}
        />
      </label>
      <footer>
        <ShieldCheck size={17} /> Your dates stay on this device
      </footer>
    </section>
  )
}
