import { ingredientKey, parseIngredientLine, stepSentence, tidyAmount, type StepUse } from '@emilio/culinary'

/** A step in the cooking format, as the edit form shows it: plain text in every field. */
export interface FormatStepInput {
  action: string
  time: string
  /** One ingredient to a line: "2 tbsp olive oil". */
  goesIn: string
  detail: string
  when?: string
  ownWords?: string
  /** What was saved before, so a line nobody touched keeps its link to the ingredient list. */
  before: StepUse[]
}

/** What the step form needs to know of an ingredient, before and after the edit. */
export interface EditedItem {
  id: string
  name: string
  amount: string
  before?: { name: string; amount: string }
}

const useToLine = (use: StepUse) => {
  const line = [use.amount, use.name].filter(Boolean).join(' ')
  return use.prep ? `${line}: ${use.prep}` : line
}

export const emptyFormatStep = (): FormatStepInput => ({ action: '', time: '', goesIn: '', detail: '', before: [] })

export function toFormatStepInput(step: {
  action?: string
  uses?: StepUse[]
  when?: string
  time?: string
  detail?: string
  ownWords?: string
}): FormatStepInput {
  const before = step.uses ?? []
  return {
    action: step.action ?? '',
    time: step.time ?? '',
    goesIn: before.map(useToLine).join('\n'),
    detail: step.detail ?? '',
    ...(step.when ? { when: step.when } : {}),
    ...(step.ownWords ? { ownWords: step.ownWords } : {}),
    before,
  }
}

function lineToUse(line: string, items: readonly EditedItem[]): StepUse {
  const [, food, prep] = /^(.*?)(?::\s*(.*))?$/.exec(line)!
  const { name } = parseIngredientLine(food)
  const at = food.toLowerCase().indexOf(name.toLowerCase())
  const amount = at > 0 ? tidyAmount(food.slice(0, at).trim()) : ''
  const item = items.find((other) => ingredientKey(other.name) === ingredientKey(name))
  return {
    ...(item ? { item: item.id } : {}),
    name,
    ...(amount ? { amount } : {}),
    ...(prep ? { prep } : {}),
  }
}

/** Back to what is saved. An amount or name changed in the ingredient list changes here too. */
export function fromFormatStepInput(input: FormatStepInput, items: readonly EditedItem[]) {
  const uses = input.goesIn
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line): StepUse => {
      const same = input.before.find((use) => useToLine(use) === line)
      if (!same) return lineToUse(line, items)
      const item = items.find((other) => other.id === same.item)
      if (!item?.before) return same
      const { amount: _amount, ...rest } = same
      const amount = same.amount === item.before.amount ? item.amount : same.amount
      return {
        ...rest,
        name: same.name === item.before.name ? item.name : same.name,
        ...(amount ? { amount } : {}),
      }
    })
  const text = (value = '') => value.trim()
  const [when, time, detail, ownWords] = [input.when, input.time, input.detail, input.ownWords].map(text)
  const step = {
    action: text(input.action).replace(/\s+/g, ' ') || detail.split(/(?<=[.!?])\s/)[0] || 'Next',
    uses,
    ...(when ? { when } : {}),
    ...(time ? { time } : {}),
    ...(detail ? { detail } : {}),
    ...(ownWords ? { ownWords } : {}),
  }
  return { ...step, sentence: stepSentence(step) }
}

export const isEmptyFormatStep = (input: FormatStepInput): boolean =>
  ![input.action, input.time, input.goesIn, input.detail, input.ownWords ?? ''].some((value) => value.trim())
