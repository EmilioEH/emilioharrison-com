import { g as getFirebaseDb, a as getStorageBucketName } from "../../../../../chunks/firebase-rest.js";
import { S as SAFE_IMAGE_CONTENT_TYPES } from "../../../../../chunks/image-sniff.js";
const __vite_import_meta_env__ = {};
const isSafeStorageKey = (key) => key.length > 0 && !key.includes("..") && !key.includes("/") && !key.includes("\\") && !key.includes("\0");
const TEST_FIXTURE_PNG = new Uint8Array([
  137,
  80,
  78,
  71,
  13,
  10,
  26,
  10,
  0,
  0,
  0,
  13,
  73,
  72,
  68,
  82,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  8,
  2,
  0,
  0,
  0,
  144,
  119,
  83,
  222,
  0,
  0,
  0,
  12,
  73,
  68,
  65,
  84,
  120,
  156,
  99,
  176,
  79,
  242,
  2,
  0,
  1,
  207,
  0,
  236,
  12,
  36,
  79,
  137,
  0,
  0,
  0,
  0,
  73,
  69,
  78,
  68,
  174,
  66,
  96,
  130
]);
const GET = async ({ params, locals, platform }) => {
  if (!locals.session) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { key } = params;
  if (!key || !isSafeStorageKey(key)) {
    return new Response("Invalid key", { status: 400 });
  }
  if (__vite_import_meta_env__?.PUBLIC_TEST_MODE === "true" && key.startsWith("fixture-")) {
    return new Response(TEST_FIXTURE_PNG, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600"
      }
    });
  }
  try {
    const db = getFirebaseDb(platform);
    const bucketName = getStorageBucketName(db.projectId, platform);
    const file = await db.downloadFile(bucketName, key);
    if (!file) {
      return new Response("Not found", { status: 404 });
    }
    const metadata = await db.getFileMetadata(bucketName, key);
    const storedType = String(metadata?.contentType || "application/octet-stream");
    const isSafeInline = SAFE_IMAGE_CONTENT_TYPES.has(storedType.toLowerCase());
    const headers = {
      "Content-Type": isSafeInline ? storedType : "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=31536000"
    };
    if (metadata?.etag) {
      headers.ETag = String(metadata.etag);
    }
    if (!isSafeInline) {
      headers["Content-Disposition"] = "attachment";
    }
    return new Response(file, { status: 200, headers });
  } catch (err) {
    console.error("Download error:", err);
    return new Response("Error fetching image", { status: 500 });
  }
};
export {
  GET
};
