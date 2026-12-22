import type { LayoutServerLoad } from './$types'
import { getEnv } from '$lib/server/env'

export const load: LayoutServerLoad = async ({ locals, platform }) => {
  return {
    session: locals.session,
    testMode: getEnv(platform, 'PUBLIC_TEST_MODE') === 'true',
  }
}
