import { addMonths, addWeeks, differenceInCalendarDays, format, parseISO, subDays } from 'date-fns'
import { parseDateCode } from './dateCode'
import { dueDate, untilDue } from './due'
import { elapsed } from './elapsed'
import { formatQuantity } from './format'

export type Tracker = {
  code: string
  due?: string
  birth?: string
  appointment?: string
  discreet?: boolean
  badge?: boolean
}

export const iso = (day: Date) => format(day, 'yyyy-MM-dd')
export const fullDate = (day: Date) => format(day, 'd MMMM yyyy')
export const dayCount = (n: number) => formatQuantity(n, 'day')
export const distance = (n: number) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${dayCount(n)}`)
export const trimesters = ['First trimester', 'Second trimester', 'Third trimester']
export const trimesterWeeks = [0, 14, 28]
const milestones = [4, 8, 12, 14, 16, 20, 24, 28, 32, 36, 37, 39, 40]

export function timeline(data: Tracker, today: Date) {
  // A time-zone change can temporarily put a saved start one day ahead.
  const lmp = parseDateCode(data.code, new Date(2099, 11, 31))!
  const due = data.due ? parseISO(data.due) : dueDate(lmp)
  const baby = !!data.birth
  // A clinician's estimate defines 40+0. Preserve the entered LMP separately.
  const start = data.birth ? parseISO(data.birth) : data.due ? subDays(due, 280) : lmp
  const age = elapsed(start, today < start ? start : today)
  const trimester = age.weeks >= 28 ? 2 : age.weeks >= 14 ? 1 : 0
  const stages = trimesterWeeks.map((week, i) => ({ title: trimesters[i], date: addWeeks(start, week) }))
  const nextStage = baby ? undefined : stages[trimester + 1]
  const upcoming = baby
    ? Array.from({ length: 6 }, (_, i) => {
        const n = age.months + i + 1
        return { title: formatQuantity(n, 'month'), date: addMonths(start, n) }
      })
    : milestones
        .map((week) => ({ title: `Week ${week}`, date: addWeeks(start, week) }))
        .filter((item) => item.date > today && item.date < due)
  if (!baby && due > today) upcoming.push({ title: 'Due date', date: due })
  const target = baby ? upcoming[0].date : due
  const remaining = untilDue(target, today)
  const origin = baby ? addMonths(start, age.months) : start
  const fraction = differenceInCalendarDays(today, origin) / differenceInCalendarDays(target, origin)
  const percent = remaining.days <= 0 ? 100 : Math.min(99, Math.max(0, Math.round(fraction * 100)))
  const celebration = baby
    ? age.monthRemainderDays === 0
    : remaining.days === 0 || (age.weekRemainderDays === 0 && milestones.includes(age.weeks))
  const appointment = data.appointment ? parseISO(data.appointment) : null
  return {
    lmp,
    start,
    age,
    baby,
    due,
    target,
    stages,
    nextStage,
    trimester,
    upcoming,
    remaining,
    percent,
    celebration,
    appointment,
    today,
    left: elapsed(remaining.days < 0 ? target : today, remaining.days < 0 ? today : target),
  }
}
export type Timeline = ReturnType<typeof timeline>
