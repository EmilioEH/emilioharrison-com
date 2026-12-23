import { describe, expect, it } from 'vitest'
import {
  COOKING_LAYOUT_SCHEMA,
  formatStepMarkup,
  parseStepMarkup,
  scaleStepSegments,
} from './cooking-layout'

describe('cooking-layout', () => {
  it('parses inline amount and sensory cue markup into typed segments', () => {
    const segments = parseStepMarkup('Sear {{2 lbs}} chicken until *golden brown*.')
    expect(segments).toEqual([
      { type: 'text', value: 'Sear ' },
      { type: 'amount', value: '2 lbs', quantity: 2, unit: 'lb', family: 'weight' },
      { type: 'text', value: ' chicken until ' },
      { type: 'cue', value: 'golden brown' },
      { type: 'text', value: '.' },
    ])
  })

  it('round-trips formatted step markup cleanly', () => {
    const input = 'Whisk {{1/2 tsp}} salt with {{2 tbsp}} oil until *glossy and emulsified*.'
    expect(formatStepMarkup(parseStepMarkup(input))).toBe(input)
  })

  it('scales inline fractions, plurals, and promotes units via bestDisplayUnit', () => {
    const halfTsp = parseStepMarkup('Add {{1/2 tsp}} cayenne.')
    expect(scaleStepSegments(halfTsp, 0.5)).toEqual([
      { type: 'text', value: 'Add ' },
      { type: 'amount', value: '¼ tsp', quantity: 0.25, unit: 'tsp', family: 'volume' },
      { type: 'text', value: ' cayenne.' },
    ])

    const oneLb = parseStepMarkup('Brown {{1 lb}} pork.')
    expect(scaleStepSegments(oneLb, 2)).toEqual([
      { type: 'text', value: 'Brown ' },
      { type: 'amount', value: '2 lbs', quantity: 2, unit: 'lb', family: 'weight' },
      { type: 'text', value: ' pork.' },
    ])

    const promoted = parseStepMarkup('Pour in {{24 tsp}} stock.')
    expect(scaleStepSegments(promoted, 2)).toEqual([
      { type: 'text', value: 'Pour in ' },
      { type: 'amount', value: '1 cup', quantity: 1, unit: 'cup', family: 'volume' },
      { type: 'text', value: ' stock.' },
    ])

    const bareCount = parseStepMarkup('Crack {{2}} eggs.')
    expect(scaleStepSegments(bareCount, 2)).toEqual([
      { type: 'text', value: 'Crack ' },
      { type: 'amount', value: '4', quantity: 4, unit: 'piece', family: 'count' },
      { type: 'text', value: ' eggs.' },
    ])
  })

  it('handles malformed unclosed markup without throwing or dropping prose', () => {
    const segments = parseStepMarkup('Add {{2 cups stock and simmer')
    expect(segments).toEqual([{ type: 'text', value: 'Add {{2 cups stock and simmer' }])

    const unclosedCue = parseStepMarkup('Cook until *deep golden brown')
    expect(unclosedCue).toEqual([{ type: 'text', value: 'Cook until *deep golden brown' }])
  })

  it('exports a structured Gemini response schema for CookingLayout', () => {
    expect(COOKING_LAYOUT_SCHEMA).toBeDefined()
    expect(COOKING_LAYOUT_SCHEMA.properties).toHaveProperty('ingredientGroups')
    expect(COOKING_LAYOUT_SCHEMA.properties).toHaveProperty('stepPhases')
    expect(COOKING_LAYOUT_SCHEMA.properties).toHaveProperty('allergens')
  })
})
