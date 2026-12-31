import {
  aboutRecipe,
  FORMAT_VERSION,
  formatQuantity,
  ingredientText,
  isCookingFormat,
  isLayoutWrittenByPerson,
  normalizeProtein,
  normalizeUnit,
  scaleAmount,
  scaleIngredient,
  scaleStepSegments,
  tidyTool,
  unitLabel,
  weightText,
  withMeasuredIngredients,
  type IngredientGroupRange,
  type IngredientItem,
  type NormalizationStatus,
  type RecipeDoc,
  type StepGroupRange,
  type StepSegment,
} from '@emilio/culinary'

const MAX_URL_LENGTH = 2048
const SAFE_UPLOAD_PATH_RE = /^\/protected\/(recipes|meals)\/api\/uploads\/[^\s]+$/

/**
 * Validates that an image URL is either an http(s) URL or a safe local uploads path
 * without directory traversal. Blocks `javascript:`, `data:`, `blob:`, and `..`.
 */
export function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null
  const trimmed = url.trim()
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null
  if (/[\x00-\x1f\x7f]/.test(trimmed)) return null

  if (trimmed.startsWith('/')) {
    if (!SAFE_UPLOAD_PATH_RE.test(trimmed)) return null
    if (trimmed.includes('..') || /(?:%2e|%252e)/i.test(trimmed)) return null
    return trimmed
  }

  return sanitizeHttpUrl(trimmed)
}

/** Validates that a link URL uses `http:` or `https:` protocol. */
export function sanitizeHttpUrl(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null
  const trimmed = url.trim()
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null
  if (/[\x00-\x1f\x7f]/.test(trimmed)) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null
    return parsed.href
  } catch {
    return null
  }
}

export function formatMinutesLabel(minutes: number | null | undefined): string {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) return ''
  const rounded = Math.round(minutes)
  if (rounded < 60) return `${rounded} min`
  const hours = Math.floor(rounded / 60)
  const mins = rounded % 60
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
}

export interface RenderableIngredient {
  id: string
  name: string
  amountText: string
  /** Its weight, when the amount isn't already one: "125 g". */
  weight: string | null
  /** The part of the recipe that makes it. */
  madeIn?: string
  prep?: string
  note?: string
  isOptional?: boolean
  quantity?: number
  unit?: string
}

export interface RenderableIngredientGroup {
  label: string
  items: RenderableIngredient[]
}

export interface RenderableStep {
  id: string
  number: number
  leadIn?: string
  segments: StepSegment[]
  techniqueNote?: string
}

export interface RenderableStepPhase {
  title: string
  steps: RenderableStep[]
}

export interface RenderableRecipe {
  id: string
  title: string
  subtitle?: string
  description?: string
  protein: string | null
  heroImageUrl: string | null
  galleryImages: string[]
  thumbUrl: string | null
  sourceUrl: string | null
  sourceLabel: string | null
  activeMinutes: number | null
  totalMinutes: number | null
  baseServings: number | null
  /** What `baseServings` counts, when that isn't people: "tamales". */
  makesOf: string | null
  /** How many people it is for, or null when the recipe doesn't say. */
  serves: number | null
  isTotalWorkedOut: boolean
  /** What the recipe itself leaves out. */
  gaps: string[]
  /** Making ahead, freezing and the like, in the recipe's own words. */
  notes: Array<{ label: string; text: string }>
  scaledServings: number | null
  multiplier: number
  equipment: string[]
  tags: string[]
  allergens: string[]
  ingredientNames: string[]
  ingredientGroups: RenderableIngredientGroup[]
  stepPhases: RenderableStepPhase[]
  isNormalized: boolean
  /** In the household's cooking format, with short steps and bold amounts. */
  isCookingFormat: boolean
  /** The format got better since the AI made this one, and nobody has changed it by hand. */
  hasBetterFormat: boolean
  normalizationStatus: NormalizationStatus
  normalizationError?: string
  originalTextDisplay: string
}

function dedupeStrings(values: readonly string[] | undefined): string[] {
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
  }
  return out
}

const SIZE_ONLY = /^[~\s\d./¼½¾⅓⅔⅛⅜⅝⅞]+(small|medium|large|extra[- ]large|jumbo)$/i
const RANGE = /^~?\s*[\d./¼½¾⅓⅔⅛⅜⅝⅞\s]+(?:-|–|to)\s*[\d¼½¾⅓⅔⅛⅜⅝⅞]/i

/**
 * The number alone would lose what the recipe says about it: "1 large" jalapeño, or "35–40" husks.
 * A range is only kept for the recipe's own number of people.
 */
function formatScaledAmountText(
  item: IngredientItem,
  scaled: IngredientItem,
  isScaled: boolean,
): string {
  const printed = String(item.amount ?? '').trim()
  if (!isScaled && RANGE.test(printed)) return printed
  const size = SIZE_ONLY.exec(printed)?.[1].toLowerCase()
  if (typeof scaled.quantity === 'number' && Number.isFinite(scaled.quantity)) {
    const qtyText = formatQuantity(scaled.quantity)
    const normalized = scaled.unit ? normalizeUnit(scaled.unit) : null
    const label = normalized?.id
      ? unitLabel(normalized.id, scaled.quantity)
      : scaled.unit && scaled.unit !== 'piece'
        ? scaled.unit
        : ''
    return [qtyText, label || size].filter(Boolean).join(' ')
  }
  return printed
}

function toRenderableIngredient(
  item: IngredientItem,
  multiplier: number,
  fallbackId: string,
  isInFormat = false,
): RenderableIngredient {
  const [measured] = withMeasuredIngredients([item])
  const isScaled = Math.abs(multiplier - 1) >= 1e-9
  const scaled = isScaled ? scaleIngredient(measured, multiplier) : measured
  const normalizedUnit = scaled.unit ? normalizeUnit(scaled.unit) : null
  const canonicalUnitId = normalizedUnit?.id ?? scaled.unit
  const amountText = isInFormat
    ? scaleAmount(item.amount ?? '', multiplier)
    : formatScaledAmountText(item, scaled, isScaled)
  const weight = item.weight ? scaleAmount(item.weight, multiplier) : weightText(scaled.name, amountText, scaled.prep)

  return {
    id: item.id || fallbackId,
    name: scaled.name.trim(),
    amountText,
    weight: weight ?? null,
    ...(item.madeIn ? { madeIn: item.madeIn } : {}),
    ...(scaled.prep ? { prep: scaled.prep } : {}),
    ...(scaled.note ? { note: scaled.note } : {}),
    ...(scaled.isOptional ? { isOptional: true } : {}),
    ...(typeof scaled.quantity === 'number' ? { quantity: scaled.quantity } : {}),
    ...(canonicalUnitId ? { unit: canonicalUnitId } : {}),
  }
}

function groupByInclusiveRanges<T>(
  items: readonly T[],
  ranges: readonly { header: string; startIndex: number; endIndex: number }[] | undefined,
  defaultLabel: string,
  remainderLabel: string,
): Array<{ label: string; items: T[] }> {
  if (items.length === 0) return []
  if (!ranges || ranges.length === 0) {
    return [{ label: defaultLabel, items: [...items] }]
  }

  const used = new Set<number>()
  const groups: Array<{ label: string; items: T[] }> = []

  for (const range of ranges) {
    const start = Math.max(0, Math.floor(range.startIndex))
    const end = Math.min(items.length - 1, Math.floor(range.endIndex))
    if (start > end) continue

    const slice: T[] = []
    for (let i = start; i <= end; i++) {
      if (used.has(i)) continue
      used.add(i)
      slice.push(items[i])
    }

    if (slice.length > 0) {
      groups.push({
        label: range.header?.trim() || defaultLabel,
        items: slice,
      })
    }
  }

  const remaining: T[] = []
  for (let i = 0; i < items.length; i++) {
    if (!used.has(i)) remaining.push(items[i])
  }
  if (remaining.length > 0) {
    groups.push({
      label: groups.length > 0 ? remainderLabel : defaultLabel,
      items: remaining,
    })
  }

  return groups
}

function buildLegacyIngredientGroupsRaw(
  ingredients: readonly IngredientItem[],
  ranges: readonly IngredientGroupRange[] | undefined,
): Array<{ label: string; items: IngredientItem[] }> {
  if (ingredients.length === 0) return []
  if (ranges && ranges.length > 0) {
    return groupByInclusiveRanges(ingredients, ranges, 'Ingredients', 'Other Ingredients')
  }

  const hasItemGroups = ingredients.some((item) => Boolean(item.group?.trim()))
  if (hasItemGroups) {
    const groups: Array<{ label: string; items: IngredientItem[] }> = []
    for (const item of ingredients) {
      const label = item.group?.trim() || 'Ingredients'
      const last = groups[groups.length - 1]
      if (last && last.label.toLowerCase() === label.toLowerCase()) {
        last.items.push(item)
      } else {
        groups.push({ label, items: [item] })
      }
    }
    return groups
  }

  return [{ label: 'Ingredients', items: [...ingredients] }]
}

function buildLegacyStepGroupsRaw(
  steps: readonly string[],
  ranges: readonly StepGroupRange[] | undefined,
): Array<{ label: string; items: string[] }> {
  const cleaned = steps.map((s) => String(s ?? '').trim()).filter(Boolean)
  if (cleaned.length === 0) return []
  return groupByInclusiveRanges(cleaned, ranges, 'Method', 'Additional Steps')
}

/**
 * Constructs a readable plain-text snapshot from a legacy recipe's top-level
 * fields (`title`, times, `ingredients[]`, `steps[]`, and optional group ranges)
 * when verbatim `sourceText` was never recorded.
 */
export function buildLegacySourceText(doc: RecipeDoc): string {
  const lines: string[] = [doc.title?.trim() || 'Untitled Recipe']

  if (doc.description?.trim()) {
    lines.push('', doc.description.trim())
  }

  const meta: string[] = []
  if (typeof doc.servings === 'number' && doc.servings > 0) meta.push(`Serves ${doc.servings}`)
  if (typeof doc.prepTime === 'number' && doc.prepTime > 0) meta.push(`Prep ${doc.prepTime} min`)
  if (typeof doc.cookTime === 'number' && doc.cookTime > 0) meta.push(`Cook ${doc.cookTime} min`)
  if (meta.length > 0) {
    lines.push('', meta.join(' | '))
  }

  const ingGroups = buildLegacyIngredientGroupsRaw(doc.ingredients ?? [], doc.ingredientGroups)
  if (ingGroups.length > 0) {
    lines.push('', 'Ingredients:')
    const showHeaders = ingGroups.length > 1 || ingGroups[0].label !== 'Ingredients'
    for (const group of ingGroups) {
      if (showHeaders) lines.push(`${group.label}:`)
      for (const item of group.items) {
        const line = ingredientText(item)
        if (line) lines.push(`- ${line}`)
      }
    }
  }

  const stepGroups = buildLegacyStepGroupsRaw(doc.steps ?? [], doc.stepGroups)
  if (stepGroups.length > 0) {
    lines.push('', 'Directions:')
    const showHeaders = stepGroups.length > 1 || stepGroups[0].label !== 'Method'
    let stepNum = 1
    for (const group of stepGroups) {
      if (showHeaders) lines.push(`${group.label}:`)
      for (const step of group.items) {
        lines.push(`${stepNum}. ${step}`)
        stepNum += 1
      }
    }
  }

  return lines.join('\n').trim()
}

function deriveSourceLabel(sourceLabel: string | undefined, sourceUrl: string | null): string | null {
  const trimmed = sourceLabel?.trim()
  if (trimmed) return trimmed
  if (!sourceUrl) return null
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./i, '')
  } catch {
    return null
  }
}

function roundScaledServings(value: number): number {
  const rounded = Math.round(value * 4) / 4
  return rounded > 0 ? rounded : value
}

/**
 * Unifies normalized (`cookingLayout`) and legacy un-normalized `RecipeDoc` documents
 * into a single scaled, safe-to-render cooking view model.
 */
export function toRenderableRecipe(doc: RecipeDoc, multiplier = 1): RenderableRecipe {
  const safeMultiplier =
    Number.isFinite(multiplier) && multiplier > 0 ? Math.min(multiplier, 100) : 1

  const layout = doc.cookingLayout
  const isNormalized = Boolean(
    layout && layout.ingredientGroups.length > 0 && layout.stepPhases.length > 0,
  )

  const isInFormat = isNormalized && isCookingFormat(layout)
  const { makesOf = null, isTotalWorkedOut = false, gaps = [], notes = [], version = 1 } = aboutRecipe(layout)

  const safeThumb = sanitizeImageUrl(doc.thumbUrl)
  const seenImages = new Set<string>()
  const galleryImages: string[] = []
  const rawGalleryCandidates = [
    ...(Array.isArray(doc.images) ? doc.images : []),
    doc.finishedImage,
    doc.sourceImage,
  ]
  for (const candidate of rawGalleryCandidates) {
    const safeUrl = sanitizeImageUrl(candidate)
    if (safeUrl && !seenImages.has(safeUrl)) {
      seenImages.add(safeUrl)
      galleryImages.push(safeUrl)
    }
  }
  if (galleryImages.length === 0 && safeThumb) {
    galleryImages.push(safeThumb)
  }

  const protein = normalizeProtein(doc.protein)
  const heroImageUrl = galleryImages[0] ?? null
  const thumbUrl = safeThumb ?? heroImageUrl
  const sourceUrl = sanitizeHttpUrl(doc.sourceUrl)
  const sourceLabel = deriveSourceLabel(doc.sourceLabel, sourceUrl)

  const activeMinutes =
    typeof layout?.activeMinutes === 'number' && Number.isFinite(layout.activeMinutes)
      ? layout.activeMinutes
      : typeof doc.prepTime === 'number' && Number.isFinite(doc.prepTime)
        ? doc.prepTime
        : null

  const fallbackTotal =
    (typeof doc.prepTime === 'number' && Number.isFinite(doc.prepTime) ? doc.prepTime : 0) +
    (typeof doc.cookTime === 'number' && Number.isFinite(doc.cookTime) ? doc.cookTime : 0)
  const hasTopLevelTimes =
    (typeof doc.prepTime === 'number' && Number.isFinite(doc.prepTime)) ||
    (typeof doc.cookTime === 'number' && Number.isFinite(doc.cookTime))
  const totalMinutes =
    typeof layout?.totalMinutes === 'number' && Number.isFinite(layout.totalMinutes)
      ? layout.totalMinutes
      : hasTopLevelTimes && fallbackTotal > 0
        ? fallbackTotal
        : null

  const baseServings =
    typeof layout?.servings === 'number' && Number.isFinite(layout.servings) && layout.servings > 0
      ? layout.servings
      : typeof doc.servings === 'number' && Number.isFinite(doc.servings) && doc.servings > 0
        ? doc.servings
        : null
  const scaledServings =
    baseServings !== null ? roundScaledServings(baseServings * safeMultiplier) : null

  const tools = layout?.equipment?.length ? layout.equipment : doc.equipment
  const equipment = dedupeStrings(isInFormat ? tools?.map(tidyTool) : tools)
  const tags = dedupeStrings(layout?.tags?.length ? layout.tags : doc.tags)
  const allergens = dedupeStrings(layout?.allergens)

  const ingredientGroups: RenderableIngredientGroup[] = isNormalized
    ? layout!.ingredientGroups.map((group, gIdx) => ({
        label: group.label?.trim() || 'Ingredients',
        items: group.items.map((item, iIdx) =>
          toRenderableIngredient(item, safeMultiplier, `g${gIdx}-i${iIdx}`, isInFormat),
        ),
      }))
    : buildLegacyIngredientGroupsRaw(doc.ingredients ?? [], doc.ingredientGroups).map(
        (group, gIdx) => ({
          label: group.label,
          items: group.items.map((item, iIdx) =>
            toRenderableIngredient(item, safeMultiplier, `lg${gIdx}-i${iIdx}`),
          ),
        }),
      )

  let stepCounter = 1
  const stepPhases: RenderableStepPhase[] = isNormalized
    ? layout!.stepPhases.map((phase, pIdx) => ({
        title: phase.title?.trim() || 'Method',
        steps: phase.steps.map((step, sIdx) => ({
          id: `p${pIdx}-s${sIdx}`,
          number: stepCounter++,
          ...(step.leadIn?.trim() ? { leadIn: step.leadIn.trim() } : {}),
          segments:
            Math.abs(safeMultiplier - 1) < 1e-9
              ? (step.segments ?? []).map((s) => ({ ...s }))
              : scaleStepSegments(step.segments ?? [], safeMultiplier),
          ...(step.techniqueNote?.trim() ? { techniqueNote: step.techniqueNote.trim() } : {}),
        })),
      }))
    : buildLegacyStepGroupsRaw(doc.steps ?? [], doc.stepGroups).map((group, pIdx) => ({
        title: group.label,
        steps: group.items.map((text, sIdx) => ({
          id: `lp${pIdx}-s${sIdx}`,
          number: stepCounter++,
          segments: [{ type: 'text', value: text }],
        })),
      }))

  const ingredientNames = dedupeStrings(
    ingredientGroups.flatMap((group) => group.items.map((item) => item.name.toLowerCase())),
  )

  const normalizationStatus: NormalizationStatus =
    doc.normalizationStatus ?? (isNormalized ? 'complete' : 'idle')

  const originalTextDisplay = doc.sourceText?.trim()
    ? doc.sourceText.trim()
    : buildLegacySourceText(doc)

  return {
    id: doc.id,
    title: doc.title?.trim() || 'Untitled Recipe',
    ...(doc.subtitle?.trim() ? { subtitle: doc.subtitle.trim() } : {}),
    ...(doc.description?.trim() ? { description: doc.description.trim() } : {}),
    protein,
    heroImageUrl,
    galleryImages,
    thumbUrl,
    sourceUrl,
    sourceLabel,
    activeMinutes,
    totalMinutes,
    baseServings,
    makesOf,
    serves: makesOf ? null : baseServings,
    isTotalWorkedOut,
    gaps,
    notes: notes.map((note) => {
      const label = /^[^.:]{3,60}:(?=\s)/.exec(note)?.[0] ?? ''
      return { label, text: note.slice(label.length) }
    }),
    scaledServings,
    multiplier: safeMultiplier,
    equipment,
    tags,
    allergens,
    ingredientNames,
    ingredientGroups,
    stepPhases,
    isNormalized,
    isCookingFormat: isInFormat,
    hasBetterFormat: isInFormat && version < FORMAT_VERSION && !isLayoutWrittenByPerson(doc),
    normalizationStatus,
    ...(doc.normalizationError ? { normalizationError: doc.normalizationError } : {}),
    originalTextDisplay,
  }
}
