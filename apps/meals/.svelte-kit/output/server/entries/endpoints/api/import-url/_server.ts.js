import { json } from "@sveltejs/kit";
import { g as getFirebaseDb, a as getStorageBucketName } from "../../../../chunks/firebase-rest.js";
import { i as importRecipeFromUrl } from "../../../../chunks/url-importer.js";
const POST = async ({ request, locals, platform }) => {
  const session = locals.session;
  if (!session) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
  if (!rawUrl) {
    return json({ error: "Missing recipe URL" }, { status: 400 });
  }
  try {
    const imported = await importRecipeFromUrl({
      url: rawUrl,
      uploadImage: async (bytes, sniffed) => {
        const db = getFirebaseDb(platform);
        const bucketName = getStorageBucketName(db.projectId, platform);
        const key = `${session.uid}-${Date.now()}-${crypto.randomUUID()}.${sniffed.ext}`;
        await db.uploadFile(bucketName, key, bytes, sniffed.mime);
        return { url: `/protected/meals/api/uploads/${key}` };
      }
    });
    return json(imported);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to import recipe URL";
    const isClientUrlError = message === "Invalid URL" || message === "This URL cannot be fetched" || message.includes("Too many redirects");
    return json({ error: message }, { status: isClientUrlError ? 400 : 502 });
  }
};
export {
  POST
};
