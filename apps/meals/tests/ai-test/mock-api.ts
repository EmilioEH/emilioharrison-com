import type { Page } from '@playwright/test'
import { braisedBeef, handPies } from './good-answers'

/**
 * Stands in for the AI test's server in browser tests. The recipes and every result here are made
 * up; no Gemini model has written any of it.
 */
type Raw = ReturnType<typeof handPies> | ReturnType<typeof braisedBeef>
const slots = ['a', 'b', 'c'] as const

const toLayout = (raw: Raw) => ({
  ...raw,
  stepPhases: raw.stepPhases.map((phase) => ({
    title: phase.title,
    steps: phase.steps.map((step) => ({
      leadIn: step.leadIn,
      segments: [{ type: 'text', value: step.markup.replace(/[{}*]/g, '') }],
    })),
  })),
})

function layoutFor(key: string, slot: string) {
  const layout = toLayout(key === 'r2' || key === 'r4' ? braisedBeef() : handPies())
  if (slot === 'b') layout.stepPhases[0].title = 'First, the dough'
  if (slot === 'c') layout.ingredientGroups = [{ label: 'All', items: layout.ingredientGroups.flatMap((g) => g.items) }] as never
  return layout
}
const rows = [
  { aisle: 'Produce', name: 'yellow onions', amount: '3' },
  { aisle: 'Produce', name: 'garlic', amount: '1 head' },
  { aisle: 'Meat & Seafood', name: 'beef chuck', amount: '3 lb' },
  { aisle: 'Pantry', name: 'all-purpose flour', amount: '1 bag' },
]

const TITLES = ['Chicken and Corn Hand Pies', 'Braised Beef with Polenta', 'Everyday Hand Pies', 'Sunday Beef', 'Corn Pies']
const WHY = ['Long, with several parts', 'Short and simple', 'Lots of times and temperatures', 'An everyday length', 'One more from your list']
const ORDERS = [['next', 'today', 'strong'], ['today', 'strong', 'next'], ['strong', 'next', 'today']]

export async function mockAiTest(page: Page, opts: { failFirst?: boolean } = {}) {
  const picks = TITLES.map((title, i) => ({ id: `pick-${i}`, title, why: WHY[i] }))
  const items = [
    ...picks.map((pick, i) => ({ key: `r${i + 1}`, kind: 'recipe', title: pick.title, why: pick.why })),
    { key: 'list', kind: 'list', title: 'Shopping list', why: `For ${TITLES.slice(0, 3).join(', ')}` },
    { key: 'k1', kind: 'known', title: 'Known 1', why: 'Made up for this test' },
    { key: 'k2', kind: 'known', title: 'Known 2', why: 'Made up for this test' },
  ]
  let isStarted = false
  const done = new Map<string, unknown>()
  const votes = new Map<string, unknown>()
  const requests: Array<Record<string, unknown>> = []

  const results = () => ({
    headline: 'Gemini 3.5 Flash-Lite is good enough to switch to',
    explanation: 'It passed every mark. Gemini Helium costs more and did not win by enough to be worth it.',
    spentCents: 38.4,
    models: [
      ['today', 'Gemini 3.1 Flash-Lite', 1, 6.1, 0.5, true],
      ['next', 'Gemini 3.5 Flash-Lite', 3, 7.4, 0.8, true],
      ['strong', 'Gemini Helium', 2, 15.2, 3.4, false],
    ].map(([role, name, picked, wait, cost, passed]) => ({
      role, name, picked, turnedDown: role === 'today' ? 1 : 0, answers: 6, medianSeconds: wait,
      slowestSeconds: Number(wait) * 1.6, centsPerRecipe: cost, seriousProblems: 1, smallProblems: 2,
      passed, incomplete: false,
      marks: [
        { label: 'Comes out in time', passed: true, detail: 'every time' },
        { label: 'Matches the answer key', passed: true, detail: '0 mistakes' },
        { label: 'Your own recipes', passed: true, detail: '1 possible mistake, today’s AI has 1' },
        { label: 'Turned down', passed: true, detail: '0 times, today’s AI 1' },
        { label: 'Cost per recipe', passed, detail: `${Number(cost).toFixed(1)} cents` },
      ],
    })),
    items: items.map((item, i) => ({
      key: item.key,
      slots: Object.fromEntries(
        slots.map((slot, s) => [
          slot,
          {
            role: ORDERS[i % 3][s], seconds: 6 + s, cents: 0.5 + s,
            ...(opts.failFirst && i === 0 && slot === 'c' ? { failure: 'answer' } : {}),
            problems: i === 0 && slot === 'b' ? [{ kind: 'amount', text: '"1 cup butter" became "2 cups butter"' }] : [],
          },
        ]),
      ),
    })),
  })
  const view = () => ({
    phase: isStarted ? 'started' : 'setup',
    picks: isStarted ? [] : picks,
    limitCents: 100,
    expectedCents: 40,
    passMark: ['Every recipe comes out, and within 25 seconds.', 'It costs 2 cents or less per recipe.'],
    items: isStarted
      ? items.map((item) => ({
          ...item,
          original: 'The recipe as it was printed.',
          slots: Object.fromEntries(slots.map((slot) => [slot, done.get(`${item.key}${slot}`) ?? { status: 'waiting' }])),
          ...(votes.has(item.key) ? { vote: votes.get(item.key) } : {}),
        }))
      : [],
    ...(votes.size === 6 && done.size === items.length * 3 ? { results: results() } : {}),
  })

  await page.route('**/api/ai-test', async (route) => {
    const request = route.request()
    if (request.method() === 'GET') return route.fulfill({ json: view() })
    const body = request.postDataJSON() as Record<string, string>
    requests.push(body)
    if (body.action === 'start') {
      isStarted = true
      return route.fulfill({ json: { started: true } })
    }
    if (body.action === 'vote') {
      votes.set(body.item, body.vote)
      return route.fulfill({ json: { saved: true } })
    }
    const kind = items.find((item) => item.key === body.item)?.kind
    const slot =
      opts.failFirst && body.item === 'r1' && body.slot === 'c'
        ? { status: 'failed' }
        : kind === 'list'
          ? { status: 'done', rows }
          : { status: 'done', ...(kind === 'recipe' ? { layout: layoutFor(body.item, body.slot) } : {}) }
    done.set(`${body.item}${body.slot}`, slot)
    return route.fulfill({ json: { slot } })
  })
  return { requests }
}
