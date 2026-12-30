import { getMondayIso } from '$lib/stores/weekly-plan.svelte'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function dayOf(weekStartDate: string, plusDays = 0): Date {
  const [year, month, day] = weekStartDate.split('-').map(Number)
  return new Date(year, month - 1, day + plusDays)
}

const short = (date: Date) => `${MONTHS[date.getMonth()]} ${date.getDate()}`

/** "this week", "next week", or "the week of Jan 4" for any other one. */
export function weekLabel(weekStartDate: string, today = new Date()): string {
  if (weekStartDate === getMondayIso(today)) return 'this week'
  const inAWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7)
  if (weekStartDate === getMondayIso(inAWeek)) return 'next week'
  return `the week of ${short(dayOf(weekStartDate))}`
}

/** "This week", "Next week" or "Week of Jan 4", to start a line or fit on a button. */
export function weekTitle(weekStartDate: string, today = new Date()): string {
  const label = weekLabel(weekStartDate, today).replace(/^the /, '')
  return label[0].toUpperCase() + label.slice(1)
}

/** "Jan 4 to 10", or "Dec 28 to Jan 3" when the week ends in another month. */
export function weekDates(weekStartDate: string): string {
  const first = dayOf(weekStartDate)
  const last = dayOf(weekStartDate, 6)
  return `${short(first)} to ${first.getMonth() === last.getMonth() ? last.getDate() : short(last)}`
}
