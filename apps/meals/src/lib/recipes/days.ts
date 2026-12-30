import type { DayKey } from '@emilio/culinary'

export const DAYS: ReadonlyArray<{ key: DayKey; short: string; name: string }> = [
  { key: 'mon', short: 'Mon', name: 'Monday' },
  { key: 'tue', short: 'Tue', name: 'Tuesday' },
  { key: 'wed', short: 'Wed', name: 'Wednesday' },
  { key: 'thu', short: 'Thu', name: 'Thursday' },
  { key: 'fri', short: 'Fri', name: 'Friday' },
  { key: 'sat', short: 'Sat', name: 'Saturday' },
  { key: 'sun', short: 'Sun', name: 'Sunday' },
]
