import { getMondayIso } from '$lib/stores/weekly-plan.svelte'

/** "this week", "next week", or "the week of Jan 4" for any other one. */
export function weekLabel(weekStartDate: string, today = new Date()): string {
  if (weekStartDate === getMondayIso(today)) return 'this week'
  const inAWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7)
  if (weekStartDate === getMondayIso(inAWeek)) return 'next week'
  const [year, month, day] = weekStartDate.split('-').map(Number)
  const label = new Date(year, month - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
  return `the week of ${label}`
}
