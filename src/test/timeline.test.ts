import { addDays, addWeeks } from 'date-fns'
import { describe, expect, it } from 'vitest'
import { iso, timeline } from '../lib/timeline'
import { weekly } from '../lib/weekly'

const data = { code: '170226' }
const first = new Date(2026, 1, 17)

describe('pregnancy timeline', () => {
  it('starts at zero and shows the next milestone', () => {
    const t = timeline(data, first)
    expect(t.age.days).toBe(0)
    expect(t.percent).toBe(0)
    expect(t.upcoming[0]).toEqual({ title: 'Week 4', date: addWeeks(first, 4) })
    expect(t.nextStage?.date).toEqual(addWeeks(first, 14))
  })
  it.each([
    [97, 0],
    [98, 1],
    [195, 1],
    [196, 2],
  ])('assigns day %i to trimester index %i', (day, trimester) => {
    const t = timeline(data, addDays(first, day))
    expect(t.trimester).toBe(trimester)
    expect(t.celebration).toBe(day === 98 || day === 196)
    expect(t.nextStage?.title).toBe(t.stages[trimester + 1]?.title)
  })
  it('uses the calendar estimate until a clinician supplies a date', () => {
    const today = new Date(2026, 4, 1)
    const original = { code: '011225' }
    expect(iso(timeline(original, today).due)).toBe('2026-09-08')
    const adjusted = timeline({ ...original, due: '2026-09-18' }, today)
    expect(iso(adjusted.lmp)).toBe('2025-12-01')
    expect(iso(adjusted.start)).toBe('2025-12-12')
    expect(adjusted.remaining.days + adjusted.age.days).toBe(280)
    expect(adjusted.upcoming.at(-1)?.date).toEqual(adjusted.due)
    expect(adjusted.stages[1].date).toEqual(addWeeks(adjusted.start, 14))
  })
  it('shows the due date once and never finishes early or overshoots', () => {
    const before = timeline(data, addDays(first, 279))
    expect(before.percent).toBe(99)
    expect(before.upcoming.map((x) => x.title)).toEqual(['Due date'])
    const today = timeline(data, addDays(first, 280))
    expect(today).toMatchObject({ percent: 100, celebration: true, upcoming: [] })
    const past = timeline(data, addDays(first, 283))
    expect(past.remaining.days).toBe(-3)
    expect(past.left.days).toBe(3)
    expect(past.percent).toBe(100)
  })
  it('covers each week with an insight and stops fruit comparisons after 40 weeks', () => {
    for (let i = 0; i <= 40; i++) {
      expect(weekly(i).note).toBeTruthy()
      expect(Boolean(weekly(i).size)).toBe(i >= 4)
    }
    expect(weekly(41).size).toBe('')
  })
})

describe('baby timeline', () => {
  const baby = { code: '010525', birth: '2026-01-31', appointment: '2026-02-28' }
  it('changes over to monthly milestones without leaking pregnancy stages', () => {
    const today = new Date(2026, 1, 28)
    const t = timeline(baby, today)
    expect(t.baby).toBe(true)
    expect(t.age.months).toBe(1)
    expect(t.percent).toBe(0)
    expect(t.nextStage).toBeUndefined()
    expect(t.appointment).toEqual(today)
    expect(iso(t.target)).toBe('2026-03-31')
    expect(t.celebration).toBe(true)
  })
  it('does not advance a full month on the penultimate day of February', () => {
    const t = timeline(baby, new Date(2026, 1, 27))
    expect(t.age.months).toBe(0)
    expect(t.remaining.days).toBe(1)
    expect(t.celebration).toBe(false)
  })
})
