import { formatQuantity } from '@emilio/culinary'

const MAX_PEOPLE = 100
const MAX_MULTIPLIER = 100

/**
 * The plan stores a multiplier (2 = twice the recipe). On screen it's a number of people, or the
 * multiplier itself when the recipe doesn't say how many it serves.
 */
export function peopleFor(multiplier: number, serves: number | null): number | null {
  return serves === null ? null : serves * multiplier
}

export function peopleText(multiplier: number, serves: number | null): string {
  const people = peopleFor(multiplier, serves)
  return people === null ? `${formatQuantity(multiplier)}×` : formatQuantity(Math.round(people * 4) / 4)
}

export function canStepPeople(
  multiplier: number,
  serves: number | null,
  change: 1 | -1,
): boolean {
  const people = peopleFor(multiplier, serves)
  if (people === null) return change > 0 ? multiplier < MAX_MULTIPLIER : multiplier > 0.5
  return change > 0 ? people < MAX_PEOPLE : people > 1
}

/** "35" tamales, or "52½" for half as many again. */
export function yieldText(multiplier: number, makes: number): string {
  const total = makes * multiplier
  return formatQuantity(total >= 10 ? Math.round(total) : Math.round(total * 4) / 4)
}

/** The multiplier after one tap on + or −. From 4½ people, + goes to 5 and − to 4. */
export function stepPeople(multiplier: number, serves: number | null, change: 1 | -1): number {
  if (serves === null) return Math.min(Math.max(multiplier + change * 0.5, 0.5), MAX_MULTIPLIER)
  const people = serves * multiplier
  const next = change > 0 ? Math.floor(people + 1e-6) + 1 : Math.ceil(people - 1e-6) - 1
  return Math.min(Math.max(next, 1), MAX_PEOPLE) / serves
}
