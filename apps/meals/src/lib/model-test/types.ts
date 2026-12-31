import type { CookingLayout } from '@emilio/culinary'

/**
 * What the AI test page and its server say to each other. The page never learns which model made a
 * version until the person has answered every question.
 */

export const SLOTS = ['a', 'b', 'c'] as const
export type Slot = (typeof SLOTS)[number]

/** `recipe` and `list` are judged by people. `known` has an answer key and is only checked. */
export type TestItemKind = 'recipe' | 'list' | 'known'

/**
 * `answer`: the AI's answer was unusable, so the app would have shown an error.
 * `slow`: no answer within the test's own limit.
 * `service`: Google refused or could not be reached, which says nothing about the model.
 */
export type FailureKind = 'answer' | 'slow' | 'service'

export interface ShoppingRow {
  aisle: string
  name: string
  amount: string
}

export interface SlotView {
  status: 'waiting' | 'running' | 'done' | 'failed'
  layout?: CookingLayout
  rows?: ShoppingRow[]
}

export interface Vote {
  best: Slot | 'same'
  /** Versions this person would not cook (or shop) from. */
  no: Slot[]
}

export interface TestItemView {
  key: string
  kind: TestItemKind
  title: string
  /** Why this recipe is in the test. */
  why: string
  /** The recipe as it was before any AI touched it. */
  original?: string
  slots: Record<Slot, SlotView>
  vote?: Vote
}

export interface RecipePick {
  id: string
  title: string
  why: string
}

export type ModelRole = 'today' | 'next' | 'strong'

export type ProblemKind =
  | 'missing'
  | 'amount'
  | 'added'
  | 'time-lost'
  | 'time-added'
  | 'step-lost'
  | 'step-order'
  | 'step-added'
  | 'list-lost'
  | 'step-long'
  | 'tip-added'

export interface Problem {
  kind: ProblemKind
  text: string
}

export interface MarkLine {
  label: string
  passed: boolean
  detail: string
}

export interface ModelReport {
  role: ModelRole
  name: string
  picked: number
  turnedDown: number
  answers: number
  medianSeconds: number | null
  slowestSeconds: number | null
  centsPerRecipe: number | null
  seriousProblems: number
  smallProblems: number
  marks: MarkLine[]
  passed: boolean
  /** Google could not be reached for part of this model's test, so it has no fair result. */
  incomplete: boolean
}

export interface RevealedItem {
  key: string
  slots: Record<
    Slot,
    { role: ModelRole; seconds: number | null; cents: number | null; failure?: FailureKind; problems: Problem[] }
  >
}

export interface TestResults {
  headline: string
  explanation: string
  models: ModelReport[]
  items: RevealedItem[]
  spentCents: number
}

export interface TestView {
  phase: 'setup' | 'started'
  /** In setup: the recipes the page suggests. */
  picks: RecipePick[]
  items: TestItemView[]
  limitCents: number
  expectedCents: number
  passMark: string[]
  /** Only once this person has answered everything and every version is in. */
  results?: TestResults
}
