import { names, type FormatPhase, type FormatStep, type FormatUse } from './cooking-format'
import { tidyTime } from './format-text'
import { findTimeWords, plainNumbers, readTimes } from './recipe-fidelity'

/**
 * A cook glances at one job at a time. A step that packs several jobs into one paragraph is sent
 * back to the AI once. When it comes back packed, it is taken apart here, in its own words.
 */

const VERBS = `add arrange assemble bake baste beat blend boil book-fold braise break bring broil brown brush build carefully
  chill chop coat combine continue cook cool cover crimp cut dip discard divide dot drain dredge drizzle drop dust
  fill flatten flip fold form freeze fry garnish grate grease grill heat knead ladle lay layer leave let lift line
  lower marinate mash measure melt mince mix nestle pack pat peel pinch place poke pour preheat press puree push put
  reduce refrigerate remove rest return rinse roast roll rub scatter scoop scrape seal sear season separate set shake
  shape shred sift simmer skim slice slide soak spoon spread sprinkle squeeze stand steam steep stir strain stuff
  submerge swirl take tear tent toast top toss transfer trim tuck turn unwrap warm wash weigh whip whisk wipe work wrap`
  .split(/\s+/)
  .join('|')
const OPENERS = String.raw`(?:(?:then|next|now|finally|meanwhile|gently|gradually|carefully|slowly|immediately|lightly|quickly),?\s+)*`
export const IS_JOB = new RegExp(`^${OPENERS}(?:${VERBS})\\b`, 'i')
/** A line without any of these has nothing for the cook to do. */
export const HAS_JOB = new RegExp(`\\b(?:${VERBS})\\b`, 'i')
/** Goes with the job before it: "Check one after 90 minutes", "Turn them once". */
const BELONGS_BEFORE = /^(?:then )?(?:check|test|repeat|continue|adjust|taste|keep|flip|turn|don['’]t|do not)\b|^(?:then )?(?:transfer (?:to|it|them)|move (?:it|them)|set (?:it |them )?aside)\b[^.]{0,40}\.?$/i

const sentences = (text: string) => text.split(/(?<=[.!?])\s+(?=[A-Z(])/).map((part) => part.trim()).filter(Boolean)
const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length

/** The separate jobs in a paragraph, each with the sentences that belong to it. */
export function jobsIn(detail = ''): string[] {
  return sentences(detail).reduce<string[]>((jobs, sentence) => {
    const isOwnJob = IS_JOB.test(sentence) && !BELONGS_BEFORE.test(sentence) && countWords(sentence) > 3
    if (jobs.length === 0 || (isOwnJob && IS_JOB.test(jobs.at(-1)!))) return [...jobs, sentence]
    return [...jobs.slice(0, -1), `${jobs.at(-1)} ${sentence}`]
  }, [])
}

const MOST_JOBS = 2
export const isPacked = (step: FormatStep): boolean =>
  !step.ownWords && step.from.length > 0 && jobsIn(step.detail).length > MOST_JOBS

const NEXT_JOB = new RegExp(`,?\\s+(?:and then|then|and)\\s+(?=(?:${VERBS})\\b)|,\\s+(?=then\\b|(?!(?:during|nothing|baking (?:powder|soda))\\b)[a-z]+ing\\b|(?:${VERBS})\\s)|,?\\s+(?=until\\b|so (?:that |you |it |they |every ))`, 'i')
const PLACE = /\s(?=(?:in|into|onto|on|across|over|with|from|down)\s)/i
/** "Fill the pot with water" is no command without the water. */
const NEEDS_WITH = /^(?:fill|cover|top|season|brush|coat|grease|line)\b/i
const PLACE_AFTER_WITH = /\s(?=(?:to|until|just|in|into|on|over|from)\s)/i
const MOST_WORDS = 9

const capital = (text: string) => text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())

/** "Spread the masa across the husk, leaving the top bare." is "Spread the masa", then the rest. */
export function headline(sentence: string): { action: string; rest: string } {
  const text = sentence.replace(/^(?:then|next|now|finally),?\s+/i, '').replace(/[.!]$/, '')
  const cut = (at: RegExp, from: string): [string, string] => {
    const found = at.exec(from)
    return found && countWords(from.slice(0, found.index)) >= 2
      ? [from.slice(0, found.index), from.slice(found.index + found[0].length)]
      : [from, '']
  }
  let [action, rest] = cut(NEXT_JOB, text)
  if (countWords(action) > MOST_WORDS) {
    const [short, place] = cut(NEEDS_WITH.test(action) ? PLACE_AFTER_WITH : PLACE, action)
    // Another job gets its own sentence: "In a skillet over high heat. Sear the pork."
    const link = IS_JOB.test(rest) ? '. ' : /^(?:until|so)\b/i.test(rest) ? ' ' : ', '
    if (place) [action, rest] = [short, [place, link === '. ' ? capital(rest) : rest].filter(Boolean).join(link)]
  }
  rest = rest.replace(/^(?:and |then )+/i, '').trim()
  return { action: capital(action.trim()), rest: rest ? `${capital(rest)}.` : '' }
}

const secondsIn = (text = '') => readTimes(plainNumbers(text)).flatMap(({ values }) => values)
const WAITS = /\b(?:let|until|simmer|bake|roast|steep|soak|steam|braise|rest|chill|cook|boil)\b/i

/** "Let cool 10 minutes before unwrapping" is "Let cool before unwrapping", with the time beside it. */
function takeTime(job: string): { job: string; time?: string } {
  const found = findTimeWords(job)
  if (found.length !== 1) return { job }
  const [{ start, end }] = found
  // "Every 5 minutes" and "up to 2 hours" are not how long the job takes.
  if (/\b(?:every|up to|at least|last|first|after|within)\s*$/i.test(job.slice(0, start))) return { job }
  const before = job.slice(0, start).replace(/\s*\b(?:for|about|for about)\s*$/i, '')
  return { job: `${before.trimEnd()} ${job.slice(end).trimStart()}`.replace(/\s+([.,;])/g, '$1').trim(), time: tidyTime(job.slice(start, end)) }
}

function takeApart(step: FormatStep): FormatStep[] {
  const jobs = jobsIn(step.detail)
  const wanted = secondsIn(step.time)
  const timed = step.time
    ? [
        jobs.findIndex((job) => secondsIn(job).some((seconds) => wanted.includes(seconds))),
        jobs.findLastIndex((job) => WAITS.test(job)),
      ].find((index) => index >= 0) ?? -1
    : -1
  const uses: FormatUse[][] = jobs.map(() => [])
  for (const use of step.uses) uses[Math.max(0, jobs.findIndex((job) => names(job, use)))].push(use)

  const steps = jobs.map((text, index): FormatStep => {
    const { job, time } = index === timed ? { job: text, time: step.time } : takeTime(text)
    const [first, ...more] = sentences(job)
    const { action, rest } = headline(first)
    const detail = [rest, ...more].filter(Boolean).join(' ')
    return {
      action,
      uses: uses[index],
      ...(index === 0 && step.when ? { when: step.when } : {}),
      ...(time ? { time } : {}),
      ...(detail ? { detail } : {}),
      from: step.from,
    }
  })
  // No job says it waits, as in "Rest the fish" with "Cover it with foil": the wait comes last.
  return step.time && timed < 0 ? [...steps, { action: step.action, uses: [], time: step.time, from: step.from }] : steps
}

export const splitPackedSteps = (phases: readonly FormatPhase[]): FormatPhase[] =>
  phases.map((phase) => ({ ...phase, steps: phase.steps.flatMap((step) => (isPacked(step) ? takeApart(step) : [step])) }))
