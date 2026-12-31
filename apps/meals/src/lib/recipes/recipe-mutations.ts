import {
  aboutRecipe,
  buildRecipeIndexEntry,
  classifyAisle,
  formatQuantity,
  formatStepMarkup,
  normalizeProtein,
  normalizeUnit,
  parseIngredientLine,
  parseStepMarkup,
  unitLabel,
  withMeasuredIngredients,
  type CookingLayout,
  type CookingStep,
  type IngredientGroupLayout,
  type IngredientGroupRange,
  type IngredientItem,
  type RecipeDoc,
  type StepGroupRange,
  type StepPhase,
} from '@emilio/culinary'
import {
  getMealsBackend,
  isTestModeActive,
  mealsApiUrl,
  type MealsBackend,
  type RecipeDocPatch,
} from '$lib/firebase/client'
import type { ImportedRecipe } from '$lib/server/url-importer'
import { tipCheck } from './cooking-steps'
import {
  fromFormatStepInput,
  isEmptyFormatStep,
  toFormatStepInput,
  type EditedItem,
  type FormatStepInput,
} from './format-edit'
import { markStep } from './step-text'
import {
  buildLegacySourceText,
  sanitizeHttpUrl,
  sanitizeImageUrl,
  toRenderableRecipe,
} from './recipe-view-model'

export interface EditIngredientInput {
  name: string
  amount: string
  prep?: string
  note?: string
  aisle?: string
  isOptional?: boolean
  /** Kept from a recipe in the cooking format, where steps point at their ingredients. */
  saved?: Pick<IngredientItem, 'id' | 'name' | 'amount' | 'aisle' | 'weight' | 'madeIn'>
}

export interface EditIngredientGroupInput {
  label: string
  items: EditIngredientInput[]
}

export interface EditStepInput {
  leadIn: string
  markup: string
  techniqueNote?: string
  /** The same step in the cooking format. Then `leadIn` and `markup` are not used. */
  format?: FormatStepInput
}

export interface EditStepPhaseInput {
  title: string
  during?: string
  steps: EditStepInput[]
}

export interface EditImageSelection {
  imageUrl: string
  thumbUrl?: string
}

export interface RecipeEditInput {
  title: string
  sourceLabel?: string
  sourceUrl?: string
  protein?: string | null
  activeMinutes?: number | null
  totalMinutes?: number | null
  servings?: number | null
  equipment: string[]
  tags: string[]
  /** Omit to leave existing photos untouched; pass `null` to remove photos; pass URLs to replace. */
  image?: EditImageSelection | null
  ingredientGroups: EditIngredientGroupInput[]
  stepPhases: EditStepPhaseInput[]
}

function generateRecipeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `rec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

const MAX_METADATA_ITEMS = 50
const MAX_METADATA_JOINED_CHARS = 3000
const MAX_STEPS_ITEMS = 200
const MAX_STEPS_JOINED_CHARS = 100000

/**
 * Caps a list of strings to match Firestore rules (`val.size() <= maxItems` and
 * `val.join(',').size() <= maxJoinedChars`). Preserves order and stops before adding
 * an entry (plus comma separator when non-empty) that would exceed `maxJoinedChars`.
 * If the very first item alone exceeds `maxJoinedChars`, it is truncated to fit.
 */
export function capStringList(
  values: readonly string[],
  maxItems: number,
  maxJoinedChars: number,
): string[] {
  const out: string[] = []
  let joinedLength = 0
  for (const raw of values) {
    if (out.length >= maxItems) break
    const value = typeof raw === 'string' ? raw : String(raw ?? '')
    const addedLength = out.length === 0 ? value.length : 1 + value.length
    if (joinedLength + addedLength > maxJoinedChars) {
      if (out.length === 0 && maxJoinedChars > 0) {
        out.push(value.slice(0, maxJoinedChars))
      }
      break
    }
    out.push(value)
    joinedLength += addedLength
  }
  return out
}

function dedupeStrings(values: readonly string[] | undefined, maxItems = MAX_METADATA_ITEMS): string[] {
  if (!values?.length) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of values) {
    const trimmed = String(raw ?? '').trim()
    if (!trimmed) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(trimmed)
    if (out.length >= maxItems) break
  }
  return out
}

function clampMinutes(value: number | null | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined
  return Math.min(Math.round(value), 10080)
}

function clampServings(value: number | null | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined
  return Math.min(Math.round(value * 4) / 4, 500)
}

function normalizeIngredientInput(raw: EditIngredientInput, index: number): IngredientItem | null {
  const name = String(raw.name ?? '').trim()
  const amount = String(raw.amount ?? '').trim()
  if (!name && !amount) return null

  const prep = raw.prep?.trim() || undefined
  const note = raw.note?.trim() || undefined
  const [measured] = withMeasuredIngredients<IngredientItem>([
    {
      name: name || amount,
      amount,
      ...(prep ? { prep } : {}),
      ...(note ? { note } : {}),
    },
  ])

  const canonicalUnit = measured.unit
    ? normalizeUnit(measured.unit).id ?? measured.unit
    : typeof measured.quantity !== 'number' && amount
      ? normalizeUnit(amount).id ?? undefined
      : undefined
  const { saved } = raw
  const isSameFood = saved?.name === name
  const isSameLine = isSameFood && saved?.amount === amount
  const aisle = raw.aisle?.trim() || (isSameFood && saved?.aisle) || classifyAisle(measured.name)
  const lead = [amount, measured.name].filter(Boolean).join(' ')
  const original = [lead, prep].filter(Boolean).join(', ')

  return {
    id: saved?.id ?? `ing-${index + 1}`,
    name: saved ? name || amount : measured.name,
    amount,
    ...(typeof measured.quantity === 'number' ? { quantity: measured.quantity } : {}),
    ...(canonicalUnit ? { unit: canonicalUnit } : {}),
    ...(prep ? { prep } : {}),
    ...(measured.note ? { note: measured.note } : {}),
    aisle,
    ...(raw.isOptional ? { isOptional: true } : {}),
    ...(isSameLine && saved?.weight ? { weight: saved.weight } : {}),
    ...(isSameFood && saved?.madeIn ? { madeIn: saved.madeIn } : {}),
    original,
  }
}

const TRAILING_IMPRECISE_RE = /^(.+?)\s+(to taste|as needed|as desired)$/i

/**
 * Formats a parsed ingredient's quantity and unit into human cookbook typography
 * (`⅓ cup`, `2 cups`, `pinch`, `to taste`) without raw floating-point decimals.
 */
export function formatManualIngredientAmount(
  quantity: number | undefined,
  unit: string | undefined,
): string {
  const number = typeof quantity === 'number' && Number.isFinite(quantity) ? formatQuantity(quantity) : ''
  const label = unit ? unitLabel(unit, quantity) || (unit === 'piece' ? '' : unit) : ''
  return [number, label].filter(Boolean).join(' ')
}

/**
 * Parses newline-delimited manual ingredient text (with optional `## Group` headers)
 * into structured `EditIngredientGroupInput[]` preserving fractions and imprecise units.
 */
export function parseManualIngredientsText(raw: string): EditIngredientGroupInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) return []

  const groups: EditIngredientGroupInput[] = [{ label: 'Ingredients', items: [] }]
  for (const line of lines) {
    const headerMatch = /^##\s*(.+)$/.exec(line)
    if (headerMatch) {
      groups.push({ label: headerMatch[1].trim() || 'Ingredients', items: [] })
      continue
    }
    const cleaned = line.replace(/^[-•*]\s*/, '').trim()
    if (!cleaned) continue

    const parsed = parseIngredientLine(cleaned)
    let name = parsed.name || cleaned
    let unit = parsed.unit
    const quantity = parsed.quantity

    if (quantity === undefined && !unit && !parsed.prep) {
      const trailing = TRAILING_IMPRECISE_RE.exec(name)
      if (trailing) {
        const normalizedTrailing = normalizeUnit(trailing[2])
        if (normalizedTrailing.id) {
          name = trailing[1].trim()
          unit = normalizedTrailing.id
        }
      }
    }

    const amount = formatManualIngredientAmount(quantity, unit)
    groups[groups.length - 1].items.push({
      name,
      amount,
      ...(parsed.prep ? { prep: parsed.prep } : {}),
      ...(parsed.note ? { note: parsed.note } : {}),
    })
  }

  return groups.filter((group) => group.items.length > 0)
}

/**
 * Parses newline-delimited manual step text (with optional `## Phase` headers and
 * optional `Lead-in: body` prefix) into structured `EditStepPhaseInput[]`.
 */
export function parseManualStepsText(raw: string): EditStepPhaseInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) return []

  const phases: EditStepPhaseInput[] = [{ title: 'Method', steps: [] }]
  for (const line of lines) {
    const headerMatch = /^##\s*(.+)$/.exec(line)
    if (headerMatch) {
      phases.push({ title: headerMatch[1].trim() || 'Method', steps: [] })
      continue
    }
    const cleaned = line.replace(/^\d+[.)]\s*/, '').trim()
    if (!cleaned) continue
    const colonIdx = cleaned.indexOf(':')
    const hasShortLead = colonIdx > 0 && colonIdx <= 40
    const leadIn = hasShortLead ? cleaned.slice(0, colonIdx).trim() : ''
    const markup = hasShortLead ? cleaned.slice(colonIdx + 1).trim() : cleaned
    phases[phases.length - 1].steps.push({ leadIn, markup: markStep(markup) })
  }

  return phases.filter((phase) => phase.steps.length > 0)
}

function stepToPlainText(step: CookingStep): string {
  const body = step.segments.map((segment) => segment.value).join('').trim()
  const leadIn = step.leadIn.trim()
  if (!leadIn) return body
  if (!body) return leadIn
  if (body.toLowerCase().startsWith(leadIn.toLowerCase())) return body
  return `${leadIn}: ${body}`
}

function toCookingStep(raw: EditStepInput, items: readonly EditedItem[]): CookingStep | null {
  if (raw.format) {
    if (isEmptyFormatStep(raw.format)) return null
    const { sentence, ...step } = fromFormatStepInput(raw.format, items)
    return { leadIn: step.action, segments: parseStepMarkup(sentence), ...step }
  }
  const leadIn = String(raw.leadIn ?? '').trim()
  const markup = String(raw.markup ?? '').trim()
  if (!leadIn && !markup) return null
  const techniqueNote = raw.techniqueNote?.trim() || undefined
  return {
    leadIn,
    segments: parseStepMarkup(markup || leadIn),
    ...(techniqueNote ? { techniqueNote } : {}),
  }
}

/**
 * What the cooking format knew about the whole recipe. A total that was worked out stays marked as
 * such until someone fills in their own, and a gap is gone once the steps have changed.
 */
function keepAbout(input: RecipeEditInput, existing: CookingLayout | undefined, steps: readonly string[]) {
  const { makesOf, isTotalWorkedOut, gaps, notes, version } = aboutRecipe(existing)
  const stepsBefore = (existing?.stepPhases ?? []).flatMap((phase) => phase.steps.map(stepToPlainText))
  const isTotalKept = Boolean(isTotalWorkedOut && existing?.totalMinutes && !input.totalMinutes)
  const about = {
    ...(makesOf && input.servings ? { makesOf } : {}),
    ...(isTotalKept ? { isTotalWorkedOut: true } : {}),
    ...(gaps?.length && stepsBefore.join('\n') === steps.join('\n') ? { gaps } : {}),
    ...(notes?.length ? { notes } : {}),
    ...(version ? { version } : {}),
  }
  return {
    about: Object.keys(about).length > 0 ? about : undefined,
    totalMinutes: isTotalKept ? existing?.totalMinutes : undefined,
  }
}

interface StructuredEditPayload {
  cookingLayout?: CookingLayout
  ingredients: IngredientItem[]
  ingredientGroups: IngredientGroupRange[]
  steps: string[]
  stepGroups: StepGroupRange[]
  prepTime?: number
  cookTime?: number
  servings?: number
  equipment: string[]
  tags: string[]
}

function buildStructuredPayload(
  input: RecipeEditInput,
  existing?: CookingLayout,
): StructuredEditPayload {
  const activeMinutes = clampMinutes(input.activeMinutes)
  const enteredTotal = clampMinutes(input.totalMinutes)
  // A new hands-on time longer than the old total would read "30 min hands-on, 20 min total".
  const totalMinutes =
    enteredTotal === undefined ? undefined : Math.max(enteredTotal, activeMinutes ?? 0)
  const servings = clampServings(input.servings)
  const equipment = capStringList(
    dedupeStrings(input.equipment, MAX_METADATA_ITEMS),
    MAX_METADATA_ITEMS,
    MAX_METADATA_JOINED_CHARS,
  )
  const tags = capStringList(
    dedupeStrings(input.tags, MAX_METADATA_ITEMS),
    MAX_METADATA_ITEMS,
    MAX_METADATA_JOINED_CHARS,
  )
  const allergens = capStringList(
    dedupeStrings(existing?.allergens, MAX_METADATA_ITEMS),
    MAX_METADATA_ITEMS,
    MAX_METADATA_JOINED_CHARS,
  )

  const layoutIngredientGroups: IngredientGroupLayout[] = []
  const flatIngredients: IngredientItem[] = []
  const editedItems: EditedItem[] = []
  const ingredientGroupRanges: IngredientGroupRange[] = []

  for (const rawGroup of input.ingredientGroups.slice(0, 30)) {
    const startIndex = flatIngredients.length
    const groupItems: IngredientItem[] = []
    for (const rawItem of rawGroup.items) {
      if (flatIngredients.length >= 200) break
      const normalized = normalizeIngredientInput(rawItem, flatIngredients.length)
      if (!normalized) continue
      groupItems.push(normalized)
      flatIngredients.push(normalized)
      editedItems.push({
        id: normalized.id!,
        name: normalized.name,
        amount: normalized.amount,
        ...(rawItem.saved ? { before: { name: rawItem.saved.name, amount: rawItem.saved.amount } } : {}),
      })
    }
    if (groupItems.length > 0) {
      const label = rawGroup.label?.trim() || 'Ingredients'
      layoutIngredientGroups.push({ label, items: groupItems })
      ingredientGroupRanges.push({
        header: label,
        startIndex,
        endIndex: flatIngredients.length - 1,
      })
    }
  }

  const layoutStepPhases: StepPhase[] = []
  const flatSteps: string[] = []
  const stepGroupRanges: StepGroupRange[] = []
  let flatStepsJoinedLength = 0
  let stepsLimitReached = false

  for (const rawPhase of input.stepPhases.slice(0, 30)) {
    if (stepsLimitReached) break
    const startIndex = flatSteps.length
    const phaseSteps: CookingStep[] = []
    for (const rawStep of rawPhase.steps) {
      if (flatSteps.length >= MAX_STEPS_ITEMS) {
        stepsLimitReached = true
        break
      }
      const cookingStep = toCookingStep(rawStep, editedItems)
      if (!cookingStep) continue
      const plainText = stepToPlainText(cookingStep)
      const addedLength = flatSteps.length === 0 ? plainText.length : 1 + plainText.length
      if (flatStepsJoinedLength + addedLength > MAX_STEPS_JOINED_CHARS) {
        if (flatSteps.length === 0) {
          throw new Error('Recipe steps exceed the maximum allowed length (100,000 characters).')
        }
        stepsLimitReached = true
        break
      }
      phaseSteps.push(cookingStep)
      flatSteps.push(plainText)
      flatStepsJoinedLength += addedLength
    }
    if (phaseSteps.length > 0) {
      const title = rawPhase.title?.trim() || 'Method'
      layoutStepPhases.push({
        title,
        ...(rawPhase.during ? { during: rawPhase.during } : {}),
        steps: phaseSteps,
      })
      stepGroupRanges.push({
        header: title,
        startIndex,
        endIndex: flatSteps.length - 1,
      })
    }
  }

  const hasLayout = layoutIngredientGroups.length > 0 && layoutStepPhases.length > 0
  const kept = keepAbout(input, existing, flatSteps)
  if (hasLayout && kept.about) layoutIngredientGroups[0].about = kept.about
  const shownTotal = totalMinutes ?? kept.totalMinutes
  const cookingLayout: CookingLayout | undefined = hasLayout
    ? {
        ...(activeMinutes !== undefined ? { activeMinutes } : {}),
        ...(shownTotal !== undefined ? { totalMinutes: shownTotal } : {}),
        ...(servings !== undefined ? { servings } : {}),
        equipment,
        tags,
        allergens,
        ingredientGroups: layoutIngredientGroups,
        stepPhases: layoutStepPhases,
      }
    : undefined

  const prepTime = activeMinutes
  const cookTime =
    totalMinutes !== undefined && activeMinutes !== undefined
      ? Math.max(0, totalMinutes - activeMinutes)
      : totalMinutes

  return {
    cookingLayout,
    ingredients: flatIngredients,
    ingredientGroups: ingredientGroupRanges,
    steps: flatSteps,
    stepGroups: stepGroupRanges,
    prepTime,
    cookTime,
    servings,
    equipment,
    tags,
  }
}

/** Converts any `RecipeDoc` (normalized or legacy) into editable form state. */
export function recipeDocToEditInput(doc: RecipeDoc): RecipeEditInput {
  const renderable = toRenderableRecipe(doc, 1)
  const isTipShown = tipCheck(doc)
  const layout = renderable.isCookingFormat ? doc.cookingLayout : undefined

  const ingredientGroups: EditIngredientGroupInput[] =
    renderable.ingredientGroups.length > 0
      ? renderable.ingredientGroups.map((group, groupIndex) => ({
          label: group.label,
          items: group.items.map((item, itemIndex) => ({
            name: item.name,
            amount: item.amountText,
            prep: item.prep ?? '',
            note: item.note ?? '',
            isOptional: item.isOptional ?? false,
            ...(layout ? { saved: layout.ingredientGroups[groupIndex].items[itemIndex] } : {}),
          })),
        }))
      : [{ label: 'Ingredients', items: [{ name: '', amount: '', prep: '' }] }]

  const stepPhases: EditStepPhaseInput[] = layout
    ? layout.stepPhases.map((phase) => ({
        title: phase.title,
        ...(phase.during ? { during: phase.during } : {}),
        steps: phase.steps.map((step) => ({ leadIn: '', markup: '', format: toFormatStepInput(step) })),
      }))
    : renderable.stepPhases.length > 0
      ? renderable.stepPhases.map((phase) => ({
          title: phase.title,
          steps: phase.steps.map((step) => ({
            leadIn: step.leadIn ?? '',
            markup: formatStepMarkup(step.segments),
            // Saving an edit makes every tip the family's own, so a made-up one stops here.
            techniqueNote: isTipShown(step.techniqueNote) ? step.techniqueNote : '',
          })),
        }))
      : [{ title: 'Method', steps: [{ leadIn: '', markup: '', techniqueNote: '' }] }]

  return {
    title: renderable.title,
    sourceLabel: doc.sourceLabel ?? renderable.sourceLabel ?? '',
    sourceUrl: renderable.sourceUrl ?? '',
    protein: renderable.protein,
    activeMinutes: renderable.activeMinutes,
    // Left empty when it was only worked out, so saving never turns it into the recipe's own.
    totalMinutes: renderable.isTotalWorkedOut ? null : renderable.totalMinutes,
    servings: renderable.baseServings,
    equipment: [...renderable.equipment],
    tags: [...renderable.tags],
    ingredientGroups,
    stepPhases,
  }
}

function deriveTitleFromText(sourceText: string): string {
  const firstLine = sourceText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[#*\-\s]+/, '').trim())
    .find(Boolean)
  if (!firstLine) return 'Untitled Recipe'
  return firstLine.slice(0, 120)
}

export async function createRecipeFromUrl(params: {
  url: string
  familyId: string
  createdBy: string
  backend?: MealsBackend
  fetchImpl?: typeof fetch
}): Promise<RecipeDoc> {
  const trimmedUrl = params.url.trim()
  if (!trimmedUrl) {
    throw new Error('Please enter a recipe URL.')
  }

  const fetchImpl = params.fetchImpl ?? fetch
  const response = await fetchImpl(mealsApiUrl('/api/import-url'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ url: trimmedUrl }),
  })

  const payload = (await response.json().catch(() => null)) as
    | (ImportedRecipe & { error?: string })
    | null

  if (!response.ok || !payload) {
    throw new Error(payload?.error || `Could not import recipe URL (${response.status}).`)
  }

  const backend = params.backend ?? getMealsBackend()
  const recipeId = generateRecipeId()
  const safeImageUrl = sanitizeImageUrl(payload.imageUrl)
  const safeThumbUrl = sanitizeImageUrl(payload.thumbUrl)
  const safeSourceUrl = sanitizeHttpUrl(payload.sourceUrl) ?? sanitizeHttpUrl(trimmedUrl)

  const docPatch: Partial<RecipeDoc> = {
    title: (payload.title?.trim() || 'Untitled Recipe').slice(0, 300),
    ...(safeSourceUrl ? { sourceUrl: safeSourceUrl } : {}),
    ...(payload.sourceLabel?.trim()
      ? { sourceLabel: payload.sourceLabel.trim().slice(0, 200) }
      : {}),
    sourceText: (payload.sourceText?.trim() || payload.title || trimmedUrl).slice(0, 100000),
    ...(payload.prepTime !== undefined ? { prepTime: clampMinutes(payload.prepTime) } : {}),
    ...(payload.cookTime !== undefined ? { cookTime: clampMinutes(payload.cookTime) } : {}),
    ...(payload.servings !== undefined ? { servings: clampServings(payload.servings) } : {}),
    ingredients: (payload.ingredients ?? []).slice(0, 200),
    steps: capStringList(payload.steps ?? [], MAX_STEPS_ITEMS, MAX_STEPS_JOINED_CHARS),
    equipment: [],
    tags: [],
    ...(safeImageUrl ? { images: [safeImageUrl], finishedImage: safeImageUrl } : { images: [] }),
    ...(safeThumbUrl ? { thumbUrl: safeThumbUrl } : {}),
    normalizationStatus: 'pending',
  }

  const saved = await backend.saveRecipeDoc(recipeId, docPatch, {
    isCreate: true,
    familyId: params.familyId,
    createdBy: params.createdBy,
  })
  await backend.upsertIndexEntry(params.familyId, buildRecipeIndexEntry(saved))
  return saved
}

export async function createRecipeFromText(params: {
  title?: string
  sourceText: string
  sourceLabel?: string
  /** Photos the text was read from, in page order. They stay with the recipe as its original. */
  pagePhotos?: { urls: string[]; thumbUrl?: string }
  familyId: string
  createdBy: string
  backend?: MealsBackend
}): Promise<RecipeDoc> {
  const sourceText = params.sourceText.trim()
  if (!sourceText) {
    throw new Error('Please paste recipe text before saving.')
  }

  const backend = params.backend ?? getMealsBackend()
  const recipeId = generateRecipeId()
  const title = (params.title?.trim() || deriveTitleFromText(sourceText)).slice(0, 300)
  const sourceLabel = params.sourceLabel?.trim().slice(0, 200)
  const images = (params.pagePhotos?.urls ?? [])
    .map((url) => sanitizeImageUrl(url))
    .filter((url) => url !== null)
  const thumbUrl = sanitizeImageUrl(params.pagePhotos?.thumbUrl)

  const saved = await backend.saveRecipeDoc(
    recipeId,
    {
      title,
      sourceText: sourceText.slice(0, 100000),
      ...(sourceLabel ? { sourceLabel } : {}),
      ...(images.length > 0 ? { images, sourceImage: images[0] } : {}),
      ...(thumbUrl ? { thumbUrl } : {}),
      ingredients: [],
      steps: [],
      equipment: [],
      tags: [],
      normalizationStatus: 'pending',
    },
    {
      isCreate: true,
      familyId: params.familyId,
      createdBy: params.createdBy,
    },
  )

  await backend.upsertIndexEntry(params.familyId, buildRecipeIndexEntry(saved))
  return saved
}

export async function createManualRecipe(
  params: RecipeEditInput & {
    familyId: string
    createdBy: string
    backend?: MealsBackend
  },
): Promise<RecipeDoc> {
  const title = params.title.trim().slice(0, 300)
  if (!title) {
    throw new Error('Please enter a recipe title.')
  }

  const backend = params.backend ?? getMealsBackend()
  const recipeId = generateRecipeId()
  const structured = buildStructuredPayload(params)
  const protein = normalizeProtein(params.protein)
  const safeSourceUrl = sanitizeHttpUrl(params.sourceUrl)
  const safeImageUrl = params.image ? sanitizeImageUrl(params.image.imageUrl) : null
  const safeThumbUrl = params.image ? sanitizeImageUrl(params.image.thumbUrl) : null

  const draftDocForSource: RecipeDoc = {
    id: recipeId,
    title,
    prepTime: structured.prepTime,
    cookTime: structured.cookTime,
    servings: structured.servings,
    ingredients: structured.ingredients,
    ingredientGroups: structured.ingredientGroups,
    steps: structured.steps,
    stepGroups: structured.stepGroups,
  }

  const saved = await backend.saveRecipeDoc(
    recipeId,
    {
      title,
      ...(params.sourceLabel?.trim()
        ? { sourceLabel: params.sourceLabel.trim().slice(0, 200) }
        : {}),
      ...(safeSourceUrl ? { sourceUrl: safeSourceUrl } : {}),
      ...(protein ? { protein } : {}),
      sourceText: buildLegacySourceText(draftDocForSource).slice(0, 100000),
      ...(structured.prepTime !== undefined ? { prepTime: structured.prepTime } : {}),
      ...(structured.cookTime !== undefined ? { cookTime: structured.cookTime } : {}),
      ...(structured.servings !== undefined ? { servings: structured.servings } : {}),
      equipment: structured.equipment,
      tags: structured.tags,
      ingredients: structured.ingredients,
      ingredientGroups: structured.ingredientGroups,
      steps: structured.steps,
      stepGroups: structured.stepGroups,
      ...(structured.cookingLayout ? { cookingLayout: structured.cookingLayout } : {}),
      ...(safeImageUrl ? { images: [safeImageUrl], finishedImage: safeImageUrl } : { images: [] }),
      ...(safeThumbUrl ? { thumbUrl: safeThumbUrl } : {}),
      normalizationStatus: 'idle',
    },
    {
      isCreate: true,
      familyId: params.familyId,
      createdBy: params.createdBy,
    },
  )

  await backend.upsertIndexEntry(params.familyId, buildRecipeIndexEntry(saved))
  return saved
}

export async function saveRecipeEdits(params: {
  existing: RecipeDoc
  edits: RecipeEditInput
  familyId: string
  backend?: MealsBackend
}): Promise<RecipeDoc> {
  const { existing, edits, familyId } = params
  const title = edits.title.trim().slice(0, 300)
  if (!title) {
    throw new Error('Recipe title cannot be empty.')
  }

  const backend = params.backend ?? getMealsBackend()
  const structured = buildStructuredPayload(edits, existing.cookingLayout)

  const hasExistingSourceText =
    typeof existing.sourceText === 'string' && existing.sourceText.length > 0

  const patch: RecipeDocPatch = {
    title,
    ...(edits.sourceLabel !== undefined
      ? { sourceLabel: edits.sourceLabel.trim().slice(0, 200) }
      : {}),
    ...(edits.protein !== undefined ? { protein: normalizeProtein(edits.protein) } : {}),
    prepTime: structured.prepTime ?? null,
    cookTime: structured.cookTime ?? null,
    servings: structured.servings ?? null,
    equipment: structured.equipment,
    tags: structured.tags,
    ingredients: structured.ingredients,
    ingredientGroups: structured.ingredientGroups,
    steps: structured.steps,
    stepGroups: structured.stepGroups,
    cookingLayout: structured.cookingLayout ?? null,
  }

  // Snapshot legacy recipes' original ingredients/steps into sourceText ONCE before first edit.
  // Never touch sourceText if it already holds verbatim captured text.
  if (!hasExistingSourceText) {
    patch.sourceText = buildLegacySourceText(existing).slice(0, 100000)
  }

  if (edits.image === null) {
    patch.images = []
    patch.thumbUrl = ''
    patch.finishedImage = ''
    patch.sourceImage = ''
  } else if (edits.image !== undefined) {
    const safeImageUrl = sanitizeImageUrl(edits.image.imageUrl)
    const safeThumbUrl = sanitizeImageUrl(edits.image.thumbUrl)
    if (safeImageUrl) {
      patch.images = [safeImageUrl]
      patch.finishedImage = safeImageUrl
      patch.thumbUrl = safeThumbUrl ?? safeImageUrl
    }
  }

  // A complete recipe written by a person has nothing left to format, so take it out of the queue.
  // The database refuses this if formatting has just started. The server then sees the edit itself.
  const leaveQueue =
    structured.cookingLayout !== undefined &&
    (existing.normalizationStatus === 'pending' || existing.normalizationStatus === 'error')

  const save = (fields: RecipeDocPatch) =>
    backend.saveRecipeDoc(existing.id, fields, { isCreate: false })
  const saved = leaveQueue
    ? await save({ ...patch, normalizationStatus: 'idle' }).catch((err) => {
        if ((err as { code?: unknown } | null)?.code !== 'permission-denied') throw err
        return save(patch)
      })
    : await save(patch)
  await backend.upsertIndexEntry(familyId, buildRecipeIndexEntry(saved))
  return saved
}

const STALE_CLAIM_MS = 90_000

function isFreshProcessingClaim(claimedAt: string | undefined): boolean {
  if (!claimedAt) return false
  const parsed = Date.parse(claimedAt)
  return Number.isFinite(parsed) && Date.now() - parsed < STALE_CLAIM_MS
}

export async function requestServerNormalization(params: {
  recipeId: string
  force?: boolean
  fetchImpl?: typeof fetch
}): Promise<{ status: 'complete' | 'processing'; recipe?: RecipeDoc }> {
  const fetchImpl = params.fetchImpl ?? fetch
  const response = await fetchImpl(
    mealsApiUrl(`/api/recipes/${encodeURIComponent(params.recipeId)}/normalize`),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params.force ? { force: true } : {}),
    },
  )

  const payload = (await response.json().catch(() => null)) as {
    status?: 'complete' | 'processing'
    recipe?: RecipeDoc
    error?: string
  } | null

  if (!response.ok) {
    throw new Error(payload?.error || `Could not format recipe (${response.status}).`)
  }

  return {
    status: payload?.status === 'processing' ? 'processing' : 'complete',
    ...(payload?.recipe ? { recipe: payload.recipe } : {}),
  }
}

export async function triggerNormalization(params: {
  recipe: RecipeDoc
  familyId: string
  /** Format it again, although it already has a format. */
  force?: boolean
  backend?: MealsBackend
  fetchImpl?: typeof fetch
}): Promise<RecipeDoc> {
  const { recipe, familyId } = params
  const useMockBackend = Boolean(params.backend) || (isTestModeActive() && !params.fetchImpl)

  if (!useMockBackend) {
    const result = await requestServerNormalization({
      recipeId: recipe.id,
      force: params.force,
      fetchImpl: params.fetchImpl,
    })
    return result.recipe ?? { ...recipe, normalizationStatus: result.status }
  }

  if (
    recipe.normalizationStatus === 'processing' &&
    isFreshProcessingClaim(recipe.normalizationClaimedAt)
  ) {
    throw new Error('This recipe is already being formatted.')
  }

  const backend = params.backend ?? getMealsBackend()
  const hasExistingSourceText =
    typeof recipe.sourceText === 'string' && recipe.sourceText.length > 0

  const patch: Partial<RecipeDoc> = {
    normalizationStatus: 'pending',
    ...(!hasExistingSourceText ? { sourceText: buildLegacySourceText(recipe).slice(0, 100000) } : {}),
  }

  const saved = await backend.saveRecipeDoc(recipe.id, patch, { isCreate: false })
  await backend.upsertIndexEntry(familyId, buildRecipeIndexEntry(saved))
  return saved
}

export async function savePinnedNote(params: {
  familyId: string
  recipeId: string
  pinnedNote: string | null
  backend?: MealsBackend
}): Promise<void> {
  const backend = params.backend ?? getMealsBackend()
  const trimmed = typeof params.pinnedNote === 'string' ? params.pinnedNote.trim() : ''
  const normalized = trimmed.length > 0 ? trimmed.slice(0, 2000) : null
  await backend.saveRecipeData(params.familyId, params.recipeId, { pinnedNote: normalized })
}
