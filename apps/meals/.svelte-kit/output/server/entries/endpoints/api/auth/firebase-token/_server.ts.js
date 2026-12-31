import { json } from "@sveltejs/kit";
import { g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../../chunks/firebase-rest.js";
const GET = async ({ locals, platform }) => {
  const session = locals.session;
  if (!session) {
    return json({ error: "Not authenticated" }, { status: 401 });
  }
  try {
    const db = getFirebaseDb(platform);
    const familyId = await resolveUserFamilyId(db, session.uid, platform);
    const token = await db.createCustomToken(session.uid, familyId ? { familyId } : void 0);
    return json(
      { token, uid: session.uid, familyId },
      {
        headers: {
          "Cache-Control": "private, max-age=3300"
        }
      }
    );
  } catch (err) {
    console.error("Failed to create custom token:", err);
    return json({ error: "Failed to issue database token" }, { status: 500 });
  }
};
export {
  GET
};
