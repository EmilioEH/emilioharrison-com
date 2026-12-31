import { findTimeWords, scaleAmount, tidyTime, weightText, type RecipeDoc } from '@emilio/culinary'

/** A recipe's steps in the cooking format, ready for the page. Nothing here is saved. */

export interface TextPart {
  text: string
  /** How long something takes: shown in bold. */
  isTime: boolean
}

export interface FormatUseView {
  amount: string
  weight: string
  name: string
  prep?: string
}

export interface FormatStepView {
  id: string
  number: number
  action: string
  time?: string
  when?: string
  uses: FormatUseView[]
  detail: TextPart[]
  /** The recipe's own sentences, where the AI's version could not be trusted. */
  ownWords: TextPart[]
}

export interface FormatPhaseView {
  title: string
  during?: string
  steps: FormatStepView[]
}

/** "Cook for 2 minutes, then flip": the time in bold, so it is never missed in the small text. */
export function boldTimes(text = ''): TextPart[] {
  const parts: TextPart[] = []
  let at = 0
  for (const { start, end } of findTimeWords(text)) {
    parts.push({ text: text.slice(at, start), isTime: false }, { text: text.slice(start, end), isTime: true })
    at = end
  }
  parts.push({ text: text.slice(at), isTime: false })
  return parts.filter((part) => part.text)
}

export function buildFormatPhases(recipe: RecipeDoc, multiplier: number): FormatPhaseView[] {
  const items = new Map(
    (recipe.cookingLayout?.ingredientGroups ?? []).flatMap((group) => group.items.map((item) => [item.id, item])),
  )
  let number = 1
  return (recipe.cookingLayout?.stepPhases ?? []).map((phase, phaseIndex) => ({
    title: phase.title,
    ...(phase.during ? { during: tidyTime(phase.during) } : {}),
    steps: phase.steps.map((step, index) => ({
      id: `p${phaseIndex}-s${index}`,
      number: number++,
      // A step she typed before the recipe had this format has only its sentence.
      action: step.action || step.leadIn || step.segments.map((segment) => segment.value).join(''),
      ...(step.time ? { time: tidyTime(step.time) } : {}),
      ...(step.when ? { when: step.when } : {}),
      uses: (step.uses ?? []).map((use) => {
        const amount = scaleAmount(use.amount ?? '', multiplier)
        const item = use.item ? items.get(use.item) : undefined
        const isAll = item !== undefined && use.amount === item.amount
        return {
          amount,
          weight: (isAll && item.weight ? scaleAmount(item.weight, multiplier) : weightText(use.name, amount, item?.prep ?? use.prep)) ?? '',
          name: use.name,
          ...(use.prep ? { prep: use.prep } : {}),
        }
      }),
      detail: boldTimes(step.detail),
      ownWords: boldTimes(step.ownWords),
    })),
  }))
}
