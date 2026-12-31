import { i as isId, d as readInlinePhoto } from "../../../../../chunks/run.js";
import { g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../../chunks/firebase-rest.js";
const refuse = (status) => new Response(null, { status });
const GET = async ({ locals, platform, url }) => {
  if (!locals.session) return refuse(401);
  const id = url.searchParams.get("id");
  if (!isId(id)) return refuse(400);
  try {
    const db = getFirebaseDb(platform);
    const familyId = await resolveUserFamilyId(db, locals.session.uid, platform);
    if (!familyId) return refuse(403);
    const photo = await readInlinePhoto({ db, familyId, uid: locals.session.uid }, id, Number(url.searchParams.get("page")));
    if (!photo) return refuse(404);
    return new Response(photo.bytes, {
      headers: {
        "content-type": photo.mimeType,
        "x-content-type-options": "nosniff",
        "cache-control": "private, max-age=3600"
      }
    });
  } catch (err) {
    console.error("Amount photo error:", err);
    return refuse(500);
  }
};
export {
  GET
};
