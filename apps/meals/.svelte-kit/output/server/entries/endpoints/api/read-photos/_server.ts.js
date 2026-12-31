import { json } from "@sveltejs/kit";
import { g as getEnv } from "../../../../chunks/env.js";
import { r as resolveUserFamilyId, g as getFirebaseDb } from "../../../../chunks/firebase-rest.js";
import { d as createGeminiClient, t as readRecipePhotosCore } from "../../../../chunks/cooking-format-core.js";
import { M as MAX_RECIPE_PHOTOS, p as photoProblemText } from "../../../../chunks/photo-pages.js";
import { s as sniffImageType } from "../../../../chunks/image-sniff.js";
const READ_TIMEOUT_MS = 6e4;
const MAX_PHOTO_BYTES = 6 * 1024 * 1024;
const READABLE_TYPES = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary);
}
async function readUploadedPhotos(params) {
  const { files } = params;
  const fail = (status, error) => ({ status, body: { error } });
  if (files.length === 0) return fail(400, "Add a photo of the recipe first.");
  if (files.length > MAX_RECIPE_PHOTOS) {
    return fail(400, `Add up to ${MAX_RECIPE_PHOTOS} photos for one recipe.`);
  }
  if (files.some((file) => file.size > MAX_PHOTO_BYTES)) {
    return fail(413, "One of the photos is too big. Take it again, or choose another one.");
  }
  const photos = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImageType(bytes.subarray(0, 16));
    if (!kind || !READABLE_TYPES.has(kind.mime)) {
      return fail(415, "One of the files isn't a photo that can be read. Choose a JPG or PNG.");
    }
    photos.push({ mimeType: kind.mime, data: toBase64(bytes) });
  }
  const apiKey = params.geminiApiKey?.trim();
  if (!apiKey) return fail(503, "Reading photos isn't set up on the server yet.");
  try {
    const gemini = await (params.createGemini ?? createGeminiClient)(apiKey);
    const found = await readRecipePhotosCore(gemini, photos, {
      timeoutMs: READ_TIMEOUT_MS,
      externalSignal: params.signal
    });
    if (!found.text) {
      const [first] = found.problems;
      return fail(
        422,
        photos.length === 1 ? photoProblemText("This photo", first.problem) : "None of these photos could be read. Take them again in good light, with the page flat."
      );
    }
    return { status: 200, body: found };
  } catch (err) {
    console.error("[read-photos] Could not read the photos:", err);
    const message = err instanceof Error ? `${err.name} ${err.message}` : "";
    if (/timed?\s*out|abort/i.test(message)) {
      return fail(504, "Reading the photos took too long. Please try again.");
    }
    return fail(502, "The photos couldn't be read right now. Please try again.");
  }
}
const POST = async ({ request, locals, platform }) => {
  const session = locals.session;
  if (!session) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const familyId = await resolveUserFamilyId(getFirebaseDb(platform), session.uid, platform);
    if (!familyId) {
      return json({ error: "User does not belong to a household" }, { status: 403 });
    }
    const form = await request.formData().catch(() => null);
    const files = (form?.getAll("photo") ?? []).filter((entry) => entry instanceof File);
    const result = await readUploadedPhotos({
      files,
      geminiApiKey: getEnv(platform, "GEMINI_API_KEY"),
      signal: request.signal
    });
    return json(result.body, { status: result.status });
  } catch (err) {
    console.error("Read photos endpoint error:", err);
    return json({ error: "The photos couldn't be read right now. Please try again." }, { status: 500 });
  }
};
export {
  POST
};
