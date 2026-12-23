import { describe, expect, it, vi } from 'vitest'
import { upsertUser } from './auth-login'
import type { FirebaseRestService } from './firebase-rest'

function makeDb(existingUser: Record<string, unknown> | null) {
  return {
    getDocument: vi.fn(async () => existingUser),
    updateDocument: vi.fn(async () => ({})),
    setDocument: vi.fn(async () => ({})),
  } as unknown as FirebaseRestService
}

describe('upsertUser', () => {
  it('persists approved status when a pending user is re-whitelisted with no familyIdToJoin', async () => {
    const db = makeDb({ email: 'u@example.com', familyId: 'fam-1', status: 'pending' })
    const result = await upsertUser(db, 'u1', 'u@example.com', 'Chef', 'approved', null)

    expect(result).toEqual({ familyId: 'fam-1' })
    expect(db.updateDocument).toHaveBeenCalledWith('users', 'u1', {
      email: 'u@example.com',
      displayName: 'Chef',
      status: 'approved',
    })
  })

  it('persists approved status when a rejected user is re-whitelisted with no familyIdToJoin', async () => {
    const db = makeDb({ email: 'u@example.com', familyId: null, status: 'rejected' })
    const result = await upsertUser(db, 'u1', 'u@example.com', 'Chef', 'approved', null)

    expect(result).toEqual({ familyId: null })
    expect(db.updateDocument).toHaveBeenCalledWith('users', 'u1', {
      email: 'u@example.com',
      displayName: 'Chef',
      status: 'approved',
    })
  })

  it('leaves status untouched when existing user has status: null', async () => {
    const db = makeDb({ email: 'owner@example.com', familyId: 'fam-home', status: null })
    const result = await upsertUser(db, 'owner', 'owner@example.com', 'Owner', 'approved', null)

    expect(result).toEqual({ familyId: 'fam-home' })
    expect(db.updateDocument).toHaveBeenCalledWith('users', 'owner', {
      email: 'owner@example.com',
      displayName: 'Owner',
    })
  })

  it('does not redundantly rewrite status when existing user is already approved', async () => {
    const db = makeDb({ email: 'u@example.com', familyId: 'fam-1', status: 'approved' })
    await upsertUser(db, 'u1', 'u@example.com', 'Chef', 'approved', null)

    expect(db.updateDocument).toHaveBeenCalledWith('users', 'u1', {
      email: 'u@example.com',
      displayName: 'Chef',
    })
  })

  it('sets both familyId and approved status when joining via invite', async () => {
    const db = makeDb({ email: 'u@example.com', familyId: null, status: 'pending' })
    const result = await upsertUser(db, 'u1', 'u@example.com', 'Chef', 'approved', 'fam-invite')

    expect(result).toEqual({ familyId: 'fam-invite' })
    expect(db.updateDocument).toHaveBeenCalledWith('users', 'u1', {
      email: 'u@example.com',
      displayName: 'Chef',
      familyId: 'fam-invite',
      status: 'approved',
    })
  })
})
