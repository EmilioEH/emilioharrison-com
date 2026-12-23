import type { FirebaseRestService } from './firebase-rest'

export interface VerifiedFirebaseUser {
  localId: string
  email?: string
  displayName?: string
}

export async function verifyFirebaseToken(
  idToken: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<VerifiedFirebaseUser> {
  const verifyRes = await fetchImpl(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  )

  if (!verifyRes.ok) {
    const errorText = await verifyRes.text()
    throw new Error(`Firebase verification failed: ${verifyRes.status} - ${errorText}`)
  }

  const data = (await verifyRes.json()) as {
    users?: Array<{ localId: string; email?: string; displayName?: string }>
  }
  const user = data.users?.[0]
  if (!user?.localId) {
    throw new Error('Firebase verification returned no user')
  }

  return {
    localId: user.localId,
    email: user.email,
    displayName: user.displayName,
  }
}

export async function processPendingInvites(
  db: FirebaseRestService,
  email: string,
  userId: string,
): Promise<string | null> {
  const normalizedEmail = email.toLowerCase()
  const inviteId = btoa(normalizedEmail).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

  try {
    const invite = await db.getDocument<{ status?: string; familyId?: string }>(
      'pending_invites',
      inviteId,
    )

    if (invite && invite.status !== 'accepted' && invite.familyId) {
      try {
        const familyDoc = await db.getDocument<{ members?: string[] }>('families', invite.familyId)
        if (familyDoc) {
          const members = Array.isArray(familyDoc.members) ? familyDoc.members : []
          if (!members.includes(userId)) {
            await db.updateDocument('families', invite.familyId, {
              members: [...members, userId],
            })
          }
        }
      } catch (famErr) {
        console.error('Failed to add user to family members list:', famErr)
      }

      try {
        await db.updateDocument('pending_invites', inviteId, {
          status: 'accepted',
          acceptedBy: userId,
          acceptedAt: new Date().toISOString(),
        })
      } catch (inviteErr) {
        console.warn('Failed to update invite status:', inviteErr)
      }

      return invite.familyId
    }
  } catch {
    // No invite or lookup error — fall through to null
  }

  return null
}

export async function upsertUser(
  db: FirebaseRestService,
  userId: string,
  email: string | undefined,
  name: string,
  status: 'approved' | 'pending' | 'rejected',
  familyIdToJoin: string | null,
): Promise<{ familyId: string | null }> {
  const existingUser = await db.getDocument<{
    email?: string
    familyId?: string | null
    status?: string | null
  }>('users', userId)

  if (existingUser) {
    const updateData: Record<string, unknown> = {
      email: email || existingUser.email || '',
      displayName: name,
    }
    if (familyIdToJoin) {
      updateData.familyId = familyIdToJoin
      updateData.status = 'approved'
    } else if (
      status === 'approved' &&
      (existingUser.status === 'pending' || existingUser.status === 'rejected')
    ) {
      updateData.status = 'approved'
    }
    await db.updateDocument('users', userId, updateData)
    return { familyId: familyIdToJoin ?? existingUser.familyId ?? null }
  }

  await db.setDocument('users', userId, {
    id: userId,
    email: email || '',
    displayName: name,
    joinedAt: new Date().toISOString(),
    status,
    familyId: familyIdToJoin || null,
  })
  return { familyId: familyIdToJoin || null }
}

export async function getUserStatus(db: FirebaseRestService, userId: string): Promise<string> {
  try {
    const userDoc = await db.getDocument<{ status?: string }>('users', userId)
    return userDoc?.status || 'pending'
  } catch {
    return 'pending'
  }
}
