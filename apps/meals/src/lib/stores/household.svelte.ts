import { DEFAULT_AISLE_ORDER, DEFAULT_PANTRY_STAPLES, type HouseholdDoc } from '@emilio/culinary'
import {
  getMealsBackend,
  type HouseholdMember,
  type HouseholdSettingsPatch,
  type Unsubscribe,
} from '$lib/firebase/client'

let activeFamilyId = $state<string | null>(null)
let family = $state.raw<HouseholdDoc | null>(null)
let members = $state.raw<HouseholdMember[]>([])
let loading = $state<boolean>(false)
let error = $state<string | null>(null)

const dietaryExclusions = $derived<string[]>(family?.dietaryExclusions ?? [])
const aisleOrder = $derived<string[]>(
  family?.aisleOrder && family.aisleOrder.length > 0
    ? family.aisleOrder
    : [...DEFAULT_AISLE_ORDER],
)
const pantryStaples = $derived<string[]>(
  family?.pantryStaples !== undefined ? family.pantryStaples : [...DEFAULT_PANTRY_STAPLES],
)

let unsubFamily: Unsubscribe | null = null
let unsubMembers: Unsubscribe | null = null

function clearListeners() {
  unsubFamily?.()
  unsubFamily = null
  unsubMembers?.()
  unsubMembers = null
}

function reset() {
  clearListeners()
  activeFamilyId = null
  family = null
  members = []
  loading = false
  error = null
}

function bind(familyId: string | null) {
  if (familyId === activeFamilyId && (familyId === null || unsubFamily !== null)) return
  clearListeners()
  activeFamilyId = familyId
  error = null

  if (!familyId) {
    family = null
    members = []
    loading = false
    return
  }

  loading = true
  const backend = getMealsBackend()

  unsubFamily = backend.subscribeHousehold(
    familyId,
    (doc) => {
      family = doc
      loading = false
    },
    (err) => {
      error = err.message
      loading = false
    },
  )

  unsubMembers = backend.subscribeMembers(
    familyId,
    (list) => {
      members = list
    },
    (err) => {
      error = err.message
    },
  )
}

async function updateSettings(patch: HouseholdSettingsPatch): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot update household settings without an active household.')
  }
  error = null
  try {
    await getMealsBackend().updateHouseholdSettings(activeFamilyId, patch)
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to save household settings.'
    throw err
  }
}

export const householdStore = {
  get family() {
    return family
  },
  get members() {
    return members
  },
  get loading() {
    return loading
  },
  get error() {
    return error
  },
  get dietaryExclusions() {
    return dietaryExclusions
  },
  get aisleOrder() {
    return aisleOrder
  },
  get pantryStaples() {
    return pantryStaples
  },
  bind,
  reset,
  updateSettings,
}
