import type { APIRoute } from 'astro'
import { db } from '../../../lib/firebase-server'
import { getGroceryScopeId, unauthorizedResponse } from '../../../lib/api-helpers'
import { setRequestContext } from '../../../lib/request-context'
import { applyCheckChange, parseCheckChange } from '../../../lib/grocery-checks'
import type { GroceryList } from '../../../lib/types'

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/**
 * POST: tick or untick rows on this week's grocery list (shared by everyone in the family).
 *
 * Body: `{ weekStartDate, action: 'set', keys, checked }` or `{ weekStartDate, action: 'clear' }`.
 * The ticks live on the same `grocery_lists` document the client already subscribes to, so the
 * other phone sees them within a second, and each week has its own.
 */
export const POST: APIRoute = async (context) => {
  setRequestContext(context)
  try {
    const scope = await getGroceryScopeId(context.cookies)
    if (!scope) return unauthorizedResponse()

    const body = (await context.request.json()) as Record<string, unknown>
    const weekStartDate = typeof body.weekStartDate === 'string' ? body.weekStartDate : ''
    const change = parseCheckChange(body)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStartDate) || !change) {
      return json({ error: 'Missing or invalid fields' }, 400)
    }

    const listId = `${scope.scopeId}_${weekStartDate}`
    const existing = await db.getDocument<GroceryList>('grocery_lists', listId)
    const now = new Date().toISOString()
    const checkedKeys = applyCheckChange(existing?.checkedKeys, change)

    if (existing) {
      // `updatedAt` is left alone: it times a running generation (the stuck detector reads it),
      // and a tick isn't progress on that.
      await db.updateDocument('grocery_lists', listId, { checkedKeys })
    } else {
      // Ticking off the Raw list before any Smart list exists. Created the same way adding a
      // manual item creates it; no `sourceRecipeIds`, so a Smart list is still generated for it.
      await db.setDocument('grocery_lists', listId, {
        id: listId,
        userId: scope.userId,
        ...(scope.familyId ? { familyId: scope.familyId } : {}),
        weekStartDate,
        ingredients: [],
        status: 'complete',
        checkedKeys,
        createdAt: now,
        updatedAt: now,
      } satisfies GroceryList)
    }

    return json({ success: true, checkedKeys }, 200)
  } catch (error) {
    console.error('Grocery checks error:', error)
    return json({ error: 'Failed to save ticks' }, 500)
  }
}
