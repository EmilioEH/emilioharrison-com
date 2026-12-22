import { Type as SchemaType } from '@google/genai'
import { amountMeasure } from './ingredient-parse'
import { roundQuantity } from './servings-scale'
import { bestDisplayUnit, formatQuantity, normalizeUnit, unitLabel } from './units'
import type { StepSegment } from './types'

function appendText(segments: StepSegment[], text: string): void {
  if (!text) return
  const prev = segments[segments.length - 1]
  if (prev && prev.type === 'text') {
    prev.value += text
  } else {
    segments.push({ type: 'text', value: text })
  }
}

function parseAmountSegment(rawInner: string): StepSegment {
  const value = rawInner.trim()
  if (!value) return { type: 'text', value: '{{}}' }

  const measure = amountMeasure(value)
  if (measure.quantity !== undefined && Number.isFinite(measure.quantity)) {
    const normalized = measure.unit ? normalizeUnit(measure.unit) : normalizeUnit('piece')
    const unit = normalized.id ?? measure.unit
    const family = normalized.family ?? undefined
    return {
      type: 'amount',
      value,
      quantity: measure.quantity,
      ...(unit ? { unit } : {}),
      ...(family ? { family } : {}),
    }
  }

  const maybeUnit = normalizeUnit(value)
  if (maybeUnit.id && maybeUnit.family) {
    return {
      type: 'amount',
      value,
      unit: maybeUnit.id,
      family: maybeUnit.family,
    }
  }

  return { type: 'amount', value }
}

/**
 * Parses inline editorial step markup into typed `StepSegment[]`.
 *
 * - `{{2 lbs}}` -> `{ type: 'amount', value: '2 lbs', quantity: 2, unit: 'lb', family: 'weight' }`
 * - `*golden brown*` -> `{ type: 'cue', value: 'golden brown' }`
 *
 * Never throws on malformed or unclosed markup; unmatched delimiters stay literal text.
 */
export function parseStepMarkup(markup: string): StepSegment[] {
  const text = String(markup ?? '')
  if (!text) return []

  const segments: StepSegment[] = []
  let i = 0

  while (i < text.length) {
    if (text[i] === '{' && text[i + 1] === '{') {
      const close = text.indexOf('}}', i + 2)
      if (close === -1) {
        appendText(segments, text.slice(i))
        break
      }
      const inner = text.slice(i + 2, close)
      segments.push(parseAmountSegment(inner))
      i = close + 2
      continue
    }

    if (text[i] === '*') {
      const close = text.indexOf('*', i + 1)
      const candidate = close === -1 ? '' : text.slice(i + 1, close)
      if (close === -1 || !candidate.trim() || candidate.includes('\n')) {
        appendText(segments, '*')
        i += 1
        continue
      }
      segments.push({ type: 'cue', value: candidate })
      i = close + 1
      continue
    }

    appendText(segments, text[i])
    i += 1
  }

  return segments
}

/** Serializes typed `StepSegment[]` back into inline `{{amount}}` / `*cue*` markup. */
export function formatStepMarkup(segments: readonly StepSegment[]): string {
  return segments
    .map((segment) => {
      if (segment.type === 'amount') return `{{${segment.value}}}`
      if (segment.type === 'cue') return `*${segment.value}*`
      return segment.value
    })
    .join('')
}

/**
 * Formats an inline amount segment using canonical unit abbreviations and pluralization.
 */
export function formatAmountSegmentValue(quantity: number, unit?: string): string {
  const rounded = roundQuantity(quantity)
  const qtyText = formatQuantity(rounded)
  if (!unit) return qtyText
  const label = unitLabel(unit, rounded) || (unit === 'piece' ? '' : unit)
  return label ? `${qtyText} ${label}` : qtyText
}

/**
 * Scales numeric `amount` segments inside a cooking step by `factor`, promoting US/metric
 * volume and weight units when appropriate (e.g. `48 tsp` -> `1 cup`).
 */
export function scaleStepSegments(
  segments: readonly StepSegment[],
  factor: number,
): StepSegment[] {
  if (!Number.isFinite(factor) || factor <= 0) return segments.map((s) => ({ ...s }))

  return segments.map((segment) => {
    if (segment.type !== 'amount' || typeof segment.quantity !== 'number') {
      return { ...segment }
    }

    const rawScaled = Math.round(segment.quantity * factor * 10000) / 10000
    let unit = segment.unit
    let amount = rawScaled

    if (unit && (segment.family === 'volume' || segment.family === 'weight')) {
      const promoted = bestDisplayUnit(rawScaled, unit)
      amount = promoted.amount
      unit = promoted.unit
    }

    const rounded = roundQuantity(amount)
    const value = formatAmountSegmentValue(rounded, unit)

    return {
      type: 'amount',
      value,
      quantity: rounded,
      ...(unit ? { unit } : {}),
      ...(segment.family ? { family: segment.family } : {}),
    }
  })
}

/**
 * Structured Gemini JSON schema matching `CookingLayout`.
 *
 * Uses `markup` strings on steps (`{{qty unit}}` amounts, `*sensory cues*`), which
 * `normalizeRecipeCore` deterministically parses into `StepSegment[]` via `parseStepMarkup`.
 */
export const COOKING_LAYOUT_SCHEMA = {
  type: SchemaType.OBJECT,
  properties: {
    suggestedTitle: { type: SchemaType.STRING },
    activeMinutes: { type: SchemaType.NUMBER },
    totalMinutes: { type: SchemaType.NUMBER },
    servings: { type: SchemaType.NUMBER },
    equipment: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    tags: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    allergens: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
    ingredientGroups: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          label: { type: SchemaType.STRING },
          items: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                name: { type: SchemaType.STRING },
                amount: { type: SchemaType.STRING },
                quantity: { type: SchemaType.NUMBER },
                unit: { type: SchemaType.STRING },
                prep: { type: SchemaType.STRING },
                note: { type: SchemaType.STRING },
                aisle: { type: SchemaType.STRING },
                isOptional: { type: SchemaType.BOOLEAN },
              },
              required: ['name', 'amount'],
            },
          },
        },
        required: ['label', 'items'],
      },
    },
    stepPhases: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          title: { type: SchemaType.STRING },
          steps: {
            type: SchemaType.ARRAY,
            items: {
              type: SchemaType.OBJECT,
              properties: {
                leadIn: { type: SchemaType.STRING },
                markup: { type: SchemaType.STRING },
                techniqueNote: { type: SchemaType.STRING },
              },
              required: ['leadIn', 'markup'],
            },
          },
        },
        required: ['title', 'steps'],
      },
    },
  },
  required: ['equipment', 'tags', 'allergens', 'ingredientGroups', 'stepPhases'],
}
