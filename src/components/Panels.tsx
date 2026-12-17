import { useState } from 'react'
import { addDays, differenceInCalendarDays, format, parseISO, subDays } from 'date-fns'
import { RefreshCw, Bell, ChevronRight, EyeOff, Hash, LockKeyhole, Sun } from 'lucide-react'
import { dueDate } from '../lib/due'
import { distance, fullDate, iso, type Timeline, type Tracker } from '../lib/timeline'
import { weekly } from '../lib/weekly'
import type { Store } from '../hooks/useTracker'
import type { Updates } from '../hooks/useUpdates'
import type { Device } from '../hooks/useDevice'
import { Share } from './Share'
import { Sheet } from './Sheet'

export type Panel =
  | 'Settings'
  | 'Share progress'
  | 'This week'
  | 'Milestones'
  | 'Trimesters'
  | 'Due date'
  | 'Appointment'
  | 'Baby arrived'
  | 'Birth date'
  | 'Change date'
  | 'Privacy lock'
  | 'Delete data'

type Props = {
  panel: Panel
  show: (panel?: Panel) => void
  store: Store
  data: Tracker
  time: Timeline
  device: Device
  updates: Updates
  erase: () => void
}

export function Panels(props: Props) {
  const { panel, show, store, data, time, device, erase } = props
  const { age, today, stages, due, upcoming, baby, lmp } = time
  const close = () => show()
  const { size, note } = weekly(age.weeks)
  function content() {
    switch (panel) {
      case 'Share progress':
        return <Share time={time} />
      case 'This week':
        return (
          <>
            <h3>
              Week {age.weeks}
              {size && ` · About the size of ${size}`}
            </h3>
            <p>{note}</p>
            <small>
              Development varies. Comparisons are illustrative, not measurements. General information only,
              not medical advice.
            </small>
            <small>Reference: NHS Start for Life, pregnancy week by week.</small>
          </>
        )
      case 'Milestones':
        return (
          <>
            {upcoming.map((item) => (
              <p className="line" key={item.title}>
                <span>
                  {item.title}
                  <small>{fullDate(item.date)}</small>
                </span>
                {distance(differenceInCalendarDays(item.date, today))}
              </p>
            ))}
            {!upcoming.length && (
              <p>
                Your estimated due date is {fullDate(due)}. Check with your care team about what comes next.
              </p>
            )}
            {!baby && <button onClick={() => show('Baby arrived')}>Baby arrived</button>}
          </>
        )
      case 'Trimesters':
        return (
          <>
            {stages.map((stage, i) => (
              <p key={i} className="line">
                <span>
                  {stage.title}
                  {i === time.trimester && ' · Now'}
                  <small>
                    {fullDate(stage.date)} – {fullDate(stages[i + 1] ? subDays(stages[i + 1].date, 1) : due)}
                  </small>
                </span>
              </p>
            ))}
            <p>
              New trimesters start at 14 and 28 completed weeks.{' '}
              {data.due && 'Weeks are based on your adjusted due date.'}
            </p>
            <small>Last period · {fullDate(lmp)}</small>
          </>
        )
      case 'Settings':
        return <Settings {...props} />
      case 'Privacy lock':
        return <Privacy {...props} />
      case 'Delete data':
        return (
          <>
            <p>Delete your saved dates, reminders and PIN from this device? This can’t be undone.</p>
            <button className="danger" onClick={erase}>
              Delete all data
            </button>
            <button onClick={close}>Cancel</button>
          </>
        )
      default:
        return <DateForm {...props} />
    }
  }
  return (
    <Sheet title={panel} close={close}>
      {content()}
      {store.error && <p role="alert">{store.error}</p>}
      {device.notice && <p role="status">{device.notice}</p>}
    </Sheet>
  )
}

function Settings({ data, store, device, updates, show }: Props) {
  return (
    <>
      <div className="rows">
        <button className="row" onClick={() => show('Privacy lock')}>
          <LockKeyhole />
          <span>Privacy lock</span>
          {store.sealed ? 'On' : 'Off'}
          <ChevronRight />
        </button>
        <button
          className="row"
          disabled={store.busy}
          role="switch"
          aria-checked={!!data.discreet}
          onClick={() => store.save({ ...data, discreet: !data.discreet })}
        >
          <EyeOff />
          <span>
            Discreet mode<small>Hide personal labels and sharing</small>
          </span>
          {data.discreet ? 'On' : 'Off'}
        </button>
        <button
          className="row"
          role="switch"
          aria-checked={device.reminder !== 'Off'}
          onClick={() => device.notifications(device.reminder === 'Off')}
        >
          <Bell />
          <span>
            Weekly check-in
            <small>{device.reminder === 'Off' ? 'Generic notification, no dates' : device.reminder}</small>
          </span>
          {device.reminder === 'Off' ? 'Off' : 'On'}
        </button>
        {'setAppBadge' in navigator && !data.discreet && (
          <button
            className="row"
            disabled={store.busy}
            role="switch"
            aria-checked={!!data.badge}
            onClick={() => store.save({ ...data, badge: !data.badge })}
          >
            <Hash />
            <span>
              App icon badge<small>Show completed weeks on supported installations</small>
            </span>
            {data.badge ? 'On' : 'Off'}
          </button>
        )}
        {'wakeLock' in navigator && (
          <button
            className="row"
            role="switch"
            aria-checked={device.awake}
            onClick={() => device.setAwake(!device.awake)}
          >
            <Sun />
            <span>Keep screen awake</span>
            {device.awake ? 'On' : 'Off'}
          </button>
        )}
      </div>
      <small>
        Reminders run when you open Since or while it’s active. Background delivery depends on your browser
        and isn’t guaranteed.
      </small>
      <section className="updates" aria-label="Application updates">
        <strong>Since {__APP_BUILD__}</strong>
        <button
          className="row"
          disabled={
            updates.checking ||
            updates.applying ||
            store.busy ||
            !import.meta.env.PROD ||
            !('serviceWorker' in navigator)
          }
          onClick={updates.ready ? updates.apply : updates.check}
        >
          <RefreshCw />
          <span>
            {updates.applying
              ? 'Updating…'
              : updates.ready
                ? 'Update now'
                : updates.checking
                  ? 'Checking…'
                  : 'Check for updates'}
          </span>
        </button>
        <small role="status">
          {updates.status ||
            (updates.ready
              ? 'A new version is ready.'
              : !updates.checking && updates.checked
                ? 'You’re up to date.'
                : '')}
        </small>
        {updates.checked && <small>Last checked: {updates.checked.toLocaleString()}</small>}
      </section>
      {store.sealed && (
        <button
          className="primary"
          onClick={() => {
            show()
            store.lock()
          }}
        >
          Lock now
        </button>
      )}
      <button className="quiet" onClick={() => show('Delete data')}>
        Delete data
      </button>
    </>
  )
}

function Privacy({ store, show, data }: Props) {
  const [error, setError] = useState('')
  async function submit(pin: string | null) {
    if (await store.save(data, pin)) show()
  }
  if (store.sealed)
    return (
      <>
        <p>Removing the lock stores your dates without encryption on this device.</p>
        <button disabled={store.busy} className="danger" onClick={() => submit(null)}>
          Remove PIN
        </button>
      </>
    )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const fields = new FormData(e.currentTarget)
        const pin = String(fields.get('pin'))
        if (pin !== fields.get('confirm')) setError('PINs do not match.')
        else if (pin === data.code) setError('Choose a PIN different from your date.')
        else {
          setError('')
          void submit(pin)
        }
      }}
    >
      <p>
        Encrypt saved dates and lock when you leave Since. Use a long, unique PIN. Forgotten PINs cannot be
        recovered.
      </p>
      <label>
        New PIN · at least 6 digits
        <input
          name="pin"
          autoComplete="new-password"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{6,}"
          required
        />
      </label>
      <label>
        Confirm PIN
        <input
          name="confirm"
          autoComplete="new-password"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{6,}"
          required
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <button disabled={store.busy} className="primary">
        Enable lock
      </button>
    </form>
  )
}

function DateForm({ panel, time, data, store, show }: Props) {
  const { today, lmp, due, baby } = time
  const editDue = panel === 'Due date'
  const appointment = panel === 'Appointment'
  const change = panel === 'Change date'
  const start = editDue
    ? iso(due)
    : change
      ? iso(lmp)
      : appointment
        ? data.appointment || ''
        : data.birth || iso(today)
  const [value, setValue] = useState(start)
  const min = editDue ? iso(addDays(lmp, 1)) : appointment ? iso(today) : change ? '2000-01-01' : iso(lmp)
  const max = editDue ? iso(addDays(today, 280)) : appointment ? undefined : iso(today)
  const label = change
    ? 'First day of last period'
    : appointment
      ? 'Next visit'
      : editDue
        ? 'Clinician’s due date'
        : 'Date of birth'
  const field = editDue ? 'due' : appointment ? 'appointment' : 'birth'
  async function save(next: Tracker) {
    if (await store.save(next)) show()
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (change) void save({ ...data, code: format(parseISO(value), 'ddMMyy'), due: undefined })
        else void save({ ...data, [field]: value })
      }}
    >
      {editDue && (
        <>
          <p>
            Last period · {fullDate(lmp)}
            <br />
            Estimated · {fullDate(dueDate(lmp))}
          </p>
          <small>
            We add 9 calendar months and 7 days. An adjusted date sets 40 weeks exactly and updates the whole
            timeline. Use the date from your care team.
          </small>
        </>
      )}
      {change && (
        <p>Confirming a new start date recalculates your timeline and removes any adjusted due date.</p>
      )}
      {field === 'birth' && !change && (
        <p>
          Track your baby’s age and monthly milestones instead of a due date. You can switch back anytime.
        </p>
      )}
      <label>
        {label}
        <input
          type="date"
          required
          min={min}
          max={max}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button
        className="primary"
        disabled={store.busy || (change && value === start) || (editDue && !data.due && value === start)}
      >
        {change
          ? 'Confirm change'
          : appointment
            ? 'Save appointment'
            : editDue
              ? 'Set adjusted date'
              : 'Track baby age'}
      </button>
      {!change && data[field] && (
        <button type="button" disabled={store.busy} onClick={() => save({ ...data, [field]: undefined })}>
          {baby && !appointment
            ? 'Back to pregnancy'
            : appointment
              ? 'Remove appointment'
              : 'Use calculated date'}
        </button>
      )}
      <button type="button" className="quiet" onClick={() => show()}>
        Cancel
      </button>
    </form>
  )
}
