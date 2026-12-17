import { useState } from 'react'
import { differenceInCalendarDays, format } from 'date-fns'
import {
  CalendarDays,
  CalendarPlus,
  ChevronRight,
  Flag,
  Leaf,
  PencilLine,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { dayCount, distance, fullDate, trimesters, type Timeline, type Tracker } from '../lib/timeline'
import { formatQuantity, unitWord, untilDueParts, untilDueWeeksLine } from '../lib/format'
import { weekly } from '../lib/weekly'
import { Branch, Star } from './Art'
import { CountUp } from './CountUp'
import type { Panel } from './Panels'

const units = ['day', 'week', 'month'] as const
function Counter({ time, discreet }: { time: Timeline; discreet: boolean }) {
  const [index, setIndex] = useState(0)
  const [reverse, setReverse] = useState(false)
  const duration = reverse ? time.left : time.age
  const unit = units[index]
  const n = [duration.days, duration.weeks, duration.months][index]
  const remainder = index === 1 ? duration.weekRemainderDays : duration.monthRemainderDays
  const label = `${unitWord(n, unit)}${index ? ` + ${dayCount(remainder)}` : ''}`
  const direction = !reverse
    ? time.baby && !discreet
      ? 'old'
      : 'elapsed'
    : time.remaining.days < 0
      ? 'past'
      : 'to go'
  const percent = reverse ? 100 - time.percent : time.percent
  const angle = (percent / 100) * Math.PI * 2
  return (
    <div className={`counter ${time.celebration ? 'celebrate' : ''}`}>
      <svg className="decoration" aria-hidden="true" viewBox="0 0 390 240">
        <Branch transform="translate(109 205) rotate(-9) scale(.78)" />
        <Branch transform="translate(281 205) rotate(9) scale(-.78 .78)" />
        <g color="var(--gold)">
          <Star x={60} y={52} />
          <Star x={88} y={35} r={0.52} />
          <Star x={322} y={40} />
          <Star x={348} y={64} r={0.6} />
        </g>
      </svg>
      <button
        className="ring"
        aria-pressed={reverse}
        aria-label={`${percent}%. Show ${reverse ? 'elapsed time' : 'countdown'}`}
        onClick={() => setReverse(!reverse)}
      >
        <svg viewBox="0 0 240 240" aria-hidden="true">
          <circle cx="120" cy="120" r="109" fill="var(--paper)" stroke="var(--line)" strokeWidth="9" />
          <circle
            className="arc"
            cx="120"
            cy="120"
            r="109"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="9"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - percent}
            transform="rotate(-90 120 120)"
          />
          <circle
            cx={120 + Math.sin(angle) * 109}
            cy={120 - Math.cos(angle) * 109}
            r="7.5"
            stroke="var(--bg)"
            strokeWidth="3"
            fill="var(--accent)"
          />
        </svg>
        <span>
          {percent}%{time.baby && !discreet && ' of month'}
        </span>
      </button>
      <button
        className="total"
        aria-label={`${n} ${label} ${direction}. Show ${units[(index + 1) % 3]}s`}
        onClick={() => setIndex((index + 1) % 3)}
      >
        <CountUp value={n} className={n > 999 ? 'figure narrow' : 'figure'} />
        <span>{label}</span>
        <small>{direction}</small>
      </button>
    </div>
  )
}

type Props = { data: Tracker; time: Timeline; show: (panel: Panel) => void }
export function Reveal({ data, time, show }: Props) {
  const { age, baby, due, start, today, appointment, remaining, upcoming, target, stages, nextStage } = time
  const { size } = weekly(age.weeks)
  const next = upcoming[0]
  const remainingWeeks = untilDueWeeksLine(remaining)
  const hidden = !!data.discreet
  const weeks = `${formatQuantity(age.weeks, 'week')} · ${dayCount(age.weekRemainderDays)}`
  const heading = baby
    ? `${formatQuantity(age.months, 'month')} · ${dayCount(age.monthRemainderDays)}`
    : weeks
  const until = (date: Date) => distance(differenceInCalendarDays(date, today))
  const active = appointment && appointment >= today
  const action = baby ? 'Birth date' : 'Due date'
  return (
    <section className="reveal">
      <div className="hero">
        <div className="eyebrow">
          {hidden ? 'Since' : baby ? 'Born' : data.due ? 'Dated from' : 'Last period'} ·{' '}
          {format(start, 'EEE, d MMM yyyy')}
        </div>
        <Counter time={time} discreet={hidden} />
        <h1>{heading}</h1>
        {time.celebration && !hidden && (
          <span className="occasion">
            <Sparkles size={15} />
            {baby
              ? age.days === 0
                ? 'Welcome, little one'
                : 'Monthly milestone'
              : remaining.days === 0
                ? 'Due today'
                : `${formatQuantity(age.weeks, 'week')} today`}
          </span>
        )}
        {!hidden && !baby && (
          <button className="trimester" onClick={() => show('Trimesters')}>
            {trimesters[time.trimester]} <ChevronRight size={15} />
            <span className="segments" aria-hidden="true">
              {stages.map((stage, i) => {
                const end = stages[i + 1]?.date ?? due
                const days = differenceInCalendarDays(end, stage.date)
                const progress = differenceInCalendarDays(today, stage.date) / days
                return (
                  <span key={stage.title}>
                    <i style={{ width: `${Math.min(1, Math.max(0, progress)) * 100}%` }} />
                  </span>
                )
              })}
            </span>
          </button>
        )}
        {baby && <p>{weeks}</p>}
      </div>
      {!hidden && !baby && (
        <button className="growth" onClick={() => show('This week')}>
          <Leaf size={18} />
          {size ? `About the size of ${size}` : 'This week’s insight'} <ChevronRight size={16} />
        </button>
      )}
      <button className="due" onClick={() => show(action)}>
        <span className="date-icon">
          <CalendarDays size={22} />
        </span>
        <span className="details">
          <small>
            {hidden
              ? 'Target'
              : baby
                ? `Next · ${next.title}`
                : data.due
                  ? 'Adjusted due date'
                  : 'Estimated due date'}
          </small>
          <strong>{fullDate(target)}</strong>
          <span>
            {format(target, 'EEEE')}
            {remainingWeeks && ` · ${remainingWeeks}`}
          </span>
        </span>
        <span className="countdown">
          {remaining.days === 0 ? (
            <b className="today">{hidden ? 'Today' : 'Due today'}</b>
          ) : (
            <>
              <b>{Math.abs(remaining.days)}</b>
              {hidden && remaining.days < 0
                ? `${unitWord(Math.abs(remaining.days), 'day')} past`
                : untilDueParts(remaining).label}
            </>
          )}
        </span>
      </button>
      {!hidden && (
        <div className="rows">
          <button className="row" onClick={() => show('Milestones')}>
            {time.celebration ? <Sparkles /> : <Flag />}
            <span>
              {baby ? 'Monthly milestones' : next ? `Next · ${next.title}` : 'Milestones'}
              {nextStage && (
                <small>
                  {nextStage.title} in {dayCount(differenceInCalendarDays(nextStage.date, today))}
                </small>
              )}
            </span>
            <em>{next ? until(next.date) : fullDate(due)}</em>
            <ChevronRight />
          </button>
          <button className="row" onClick={() => show('Appointment')}>
            <CalendarPlus />
            <span>{active ? `Visit · ${format(appointment, 'd MMM')}` : 'Add appointment'}</span>
            {active && <em>{until(appointment)}</em>}
            <ChevronRight />
          </button>
        </div>
      )}
      <footer>
        <button onClick={() => show(baby ? 'Birth date' : 'Change date')}>
          <RotateCcw size={16} />
          Change date
        </button>
        {!hidden && !baby && (
          <button onClick={() => show('Baby arrived')}>
            <PencilLine size={16} />
            Baby arrived
          </button>
        )}
      </footer>
    </section>
  )
}
