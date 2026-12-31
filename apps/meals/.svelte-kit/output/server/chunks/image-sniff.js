const matchesAscii = (bytes, offset, ascii) => {
  if (bytes.length < offset + ascii.length) return false;
  for (let i = 0; i < ascii.length; i++) {
    if (bytes[offset + i] !== ascii.charCodeAt(i)) return false;
  }
  return true;
};
const ISO_BMFF_BRANDS = {
  heic: { mime: "image/heic", ext: "heic" },
  heix: { mime: "image/heic", ext: "heic" },
  hevc: { mime: "image/heic", ext: "heic" },
  heif: { mime: "image/heif", ext: "heif" },
  mif1: { mime: "image/heif", ext: "heif" },
  msf1: { mime: "image/heif", ext: "heif" },
  avif: { mime: "image/avif", ext: "avif" },
  avis: { mime: "image/avif", ext: "avif" }
};
function sniffImageType(bytes) {
  if (bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (bytes.length >= 8 && bytes[0] === 137 && matchesAscii(bytes, 1, "PNG") && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10) {
    return { mime: "image/png", ext: "png" };
  }
  if (matchesAscii(bytes, 0, "GIF87a") || matchesAscii(bytes, 0, "GIF89a")) {
    return { mime: "image/gif", ext: "gif" };
  }
  if (matchesAscii(bytes, 0, "RIFF") && matchesAscii(bytes, 8, "WEBP")) {
    return { mime: "image/webp", ext: "webp" };
  }
  if (matchesAscii(bytes, 4, "ftyp") && bytes.length >= 12) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
    return ISO_BMFF_BRANDS[brand] || null;
  }
  return null;
}
const SAFE_IMAGE_CONTENT_TYPES = /* @__PURE__ */ new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/avif"
]);
export {
  SAFE_IMAGE_CONTENT_TYPES as S,
  sniffImageType as s
};
