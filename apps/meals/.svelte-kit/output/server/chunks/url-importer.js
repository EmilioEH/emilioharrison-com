import { load } from "cheerio";
import { p as parseIngredientLine, h as formatQuantity, u as unitLabel, q as classifyAisle } from "./cooking-format-core.js";
import { s as sniffImageType } from "./image-sniff.js";
const BLOCKED_HOSTNAMES = /* @__PURE__ */ new Set(["localhost", "metadata.google.internal"]);
function isPrivateOrLinkLocalIpv4(hostname) {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const octets = match.slice(1).map(Number);
  if (octets.some((n) => n > 255)) return false;
  const [a, b] = octets;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 0) return true;
  return false;
}
function expandIpv6(host) {
  const halves = host.split("::");
  if (halves.length > 2) return null;
  const parseGroups = (part) => {
    if (!part) return [];
    const tokens = part.split(":");
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (token.includes(".")) {
        if (i !== tokens.length - 1) return null;
        const octets = token.split(".").map(Number);
        if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
          return null;
        }
        out.push(octets[0] << 8 | octets[1], octets[2] << 8 | octets[3]);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
        out.push(parseInt(token, 16));
      }
    }
    return out;
  };
  const head = parseGroups(halves[0]);
  if (!head) return null;
  if (halves.length === 1) {
    return head.length === 8 ? head : null;
  }
  const tail = parseGroups(halves[1]);
  if (!tail) return null;
  const missing = 8 - head.length - tail.length;
  if (missing < 1) return null;
  return [...head, ...Array(missing).fill(0), ...tail];
}
function isPrivateOrLinkLocalIpv6(hostname) {
  const host = hostname.replace(/(^\[)|(\]$)/g, "").toLowerCase();
  const groups = expandIpv6(host);
  if (!groups) return false;
  const firstFiveZero = groups[0] === 0 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0 && groups[4] === 0;
  if (firstFiveZero && groups[5] === 0 && groups[6] === 0) {
    return groups[7] === 0 || groups[7] === 1;
  }
  if (firstFiveZero && (groups[5] === 65535 || groups[5] === 0)) {
    const ipv4 = `${groups[6] >> 8}.${groups[6] & 255}.${groups[7] >> 8}.${groups[7] & 255}`;
    return isPrivateOrLinkLocalIpv4(ipv4);
  }
  if ((groups[0] & 65472) === 65152) return true;
  if ((groups[0] & 65024) === 64512) return true;
  return false;
}
function assertSafeExternalUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("This URL cannot be fetched");
  }
  const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new Error("This URL cannot be fetched");
  }
  if (isPrivateOrLinkLocalIpv4(hostname) || isPrivateOrLinkLocalIpv6(hostname)) {
    throw new Error("This URL cannot be fetched");
  }
}
const MAX_HTML_REDIRECTS = 5;
const MAX_IMAGE_REDIRECTS = 3;
const HTML_TIMEOUT_MS = 1e4;
const IMAGE_TIMEOUT_MS = 5e3;
const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_HTML_CONTENT_TYPE_RE = /^(text\/html|application\/xhtml\+xml|text\/xml|application\/xml)$/i;
function isAllowedHtmlContentType(rawHeader) {
  if (!rawHeader) return true;
  const mime = rawHeader.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!mime) return true;
  return ALLOWED_HTML_CONTENT_TYPE_RE.test(mime);
}
async function readBodyWithLimit(response, maxBytes) {
  const rawLength = response.headers.get("content-length");
  if (rawLength) {
    const declared = Number(rawLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      void response.body?.cancel().catch(() => {
      });
      throw new Error(`Response body too large (max ${maxBytes} bytes)`);
    }
  }
  if (!response.body) {
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > maxBytes) {
      throw new Error(`Response body too large (max ${maxBytes} bytes)`);
    }
    return new Uint8Array(buffer);
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {
        });
        throw new Error(`Response body too large (max ${maxBytes} bytes)`);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}
function isRedirectStatus(status) {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
}
async function fetchSafeWithRedirects(rawUrl, options) {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= options.maxRedirects; hop++) {
    assertSafeExternalUrl(currentUrl);
    const rawFetch = options.fetchImpl;
    const response = await rawFetch(currentUrl, {
      method: "GET",
      redirect: "manual",
      headers: options.headers,
      signal: AbortSignal.timeout(options.timeoutMs)
    });
    if (isRedirectStatus(response.status)) {
      void response.body?.cancel().catch(() => {
      });
      const location = response.headers.get("location");
      if (!location || hop === options.maxRedirects) {
        throw new Error("Too many redirects or missing redirect target");
      }
      currentUrl = new URL(location, currentUrl).href;
      continue;
    }
    if (response.url) {
      try {
        assertSafeExternalUrl(response.url);
      } catch (err) {
        void response.body?.cancel().catch(() => {
        });
        throw err;
      }
    }
    return { response, finalUrl: response.url || currentUrl };
  }
  throw new Error("Too many redirects");
}
function cleanText(raw) {
  const text = load(`<div>${raw}</div>`).text();
  return text.replace(/\s+/g, " ").trim();
}
function getSourceLabel(url, candidate) {
  const cleaned = candidate?.trim();
  if (cleaned) return cleaned;
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
}
function parseIsoDurationMinutes(value) {
  if (typeof value !== "string") return void 0;
  const match = value.trim().toUpperCase().match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!match) return void 0;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);
  const total = days * 24 * 60 + hours * 60 + minutes + (seconds >= 30 ? 1 : 0);
  return total > 0 ? total : void 0;
}
function parseServings(value) {
  const candidates = Array.isArray(value) ? value : [value];
  for (const item of candidates) {
    if (typeof item === "number" && Number.isFinite(item) && item > 0) {
      return Math.round(item);
    }
    if (typeof item === "string") {
      const match = item.match(/(\d+(?:\.\d+)?)/);
      if (match) {
        const parsed = Number(match[1]);
        if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed);
      }
    }
  }
  return void 0;
}
function isRecipeNode(node) {
  if (!node || typeof node !== "object" || !("@type" in node)) return false;
  const rawType = node["@type"];
  const types = Array.isArray(rawType) ? rawType : [rawType];
  return types.some(
    (entry) => typeof entry === "string" && (entry === "Recipe" || entry.endsWith("/Recipe") || entry.toLowerCase() === "recipe")
  );
}
function findRecipeJsonLd($) {
  const queue = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).html();
    if (!raw) return;
    try {
      queue.push(JSON.parse(raw));
    } catch {
    }
  });
  while (queue.length > 0) {
    const item = queue.shift();
    if (Array.isArray(item)) {
      queue.push(...item);
      continue;
    }
    if (!item || typeof item !== "object") continue;
    if (isRecipeNode(item)) return item;
    const graph = item["@graph"];
    if (Array.isArray(graph)) {
      queue.push(...graph);
    }
  }
  return null;
}
function extractImageUrlFromJsonLd(imageData, baseUrl) {
  const normalize = (candidate) => {
    try {
      return new URL(candidate.trim(), baseUrl).href;
    } catch {
      return void 0;
    }
  };
  if (typeof imageData === "string") return normalize(imageData);
  if (Array.isArray(imageData)) {
    for (const entry of imageData) {
      const found = extractImageUrlFromJsonLd(entry, baseUrl);
      if (found) return found;
    }
    return void 0;
  }
  if (imageData && typeof imageData === "object" && "url" in imageData) {
    const rawUrl = imageData.url;
    if (typeof rawUrl === "string") return normalize(rawUrl);
  }
  return void 0;
}
function extractMetaImage($, baseUrl) {
  const raw = $('meta[property="og:image"]').attr("content") || $('meta[name="twitter:image"]').attr("content");
  if (!raw?.trim()) return void 0;
  try {
    return new URL(raw.trim(), baseUrl).href;
  } catch {
    return void 0;
  }
}
function flattenInstructions(raw) {
  const steps = [];
  const sourceLines = [];
  const visit = (node) => {
    if (!node) return;
    if (typeof node === "string") {
      const text = cleanText(node);
      if (text) {
        steps.push(text);
        sourceLines.push(`${steps.length}. ${text}`);
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const entry of node) visit(entry);
      return;
    }
    if (typeof node !== "object") return;
    const obj = node;
    const typeVal = obj["@type"];
    const isSection = typeVal === "HowToSection" || Array.isArray(typeVal) && typeVal.includes("HowToSection");
    if (isSection) {
      const sectionName = typeof obj.name === "string" ? cleanText(obj.name) : "";
      if (sectionName) {
        sourceLines.push(sectionName);
      }
      visit(obj.itemListElement);
      return;
    }
    const stepTextRaw = typeof obj.text === "string" ? obj.text : typeof obj.name === "string" ? obj.name : "";
    const stepText = cleanText(stepTextRaw);
    if (stepText) {
      steps.push(stepText);
      sourceLines.push(`${steps.length}. ${stepText}`);
    }
  };
  visit(raw);
  return { steps, sourceLines };
}
function buildSourceTextFromJsonLd(parts) {
  const lines = [parts.title];
  if (parts.description) {
    lines.push("", parts.description);
  }
  const meta = [];
  if (parts.prepTime) meta.push(`Prep: ${parts.prepTime} min`);
  if (parts.cookTime) meta.push(`Cook: ${parts.cookTime} min`);
  if (parts.servings) meta.push(`Servings: ${parts.servings}`);
  if (meta.length > 0) {
    lines.push("", meta.join(" | "));
  }
  if (parts.rawIngredients.length > 0) {
    lines.push("", "Ingredients:");
    for (const ing of parts.rawIngredients) {
      lines.push(`- ${ing}`);
    }
  }
  if (parts.instructionLines.length > 0) {
    lines.push("", "Instructions:");
    for (const line of parts.instructionLines) {
      lines.push(line);
    }
  }
  return lines.join("\n").trim();
}
function extractReadableFallback($, finalUrl) {
  const imageCandidateUrl = extractMetaImage($, finalUrl);
  const ogSiteName = $('meta[property="og:site_name"]').attr("content");
  const titleCandidate = $('meta[property="og:title"]').attr("content")?.trim() || $("h1").first().text().trim() || $("title").text().trim() || "Untitled Recipe";
  $('script, style, noscript, iframe, svg, nav, footer, header, aside, form, [aria-hidden="true"]').remove();
  const root = $("article").first().length ? $("article").first() : $("main").first().length ? $("main").first() : $("body");
  const blocks = [];
  root.find("h1, h2, h3, h4, p, li").each((_, el) => {
    const text = $(el).text().replace(/\s+/g, " ").trim();
    if (text) blocks.push(text);
  });
  const sourceText = (blocks.length > 0 ? blocks.join("\n") : root.text().replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n\n").trim()).trim();
  return {
    title: titleCandidate,
    sourceUrl: finalUrl,
    sourceLabel: getSourceLabel(finalUrl, ogSiteName),
    sourceText,
    ingredients: [],
    steps: [],
    imageCandidateUrl
  };
}
async function fetchSafeImage(url, fetchImpl = (...args) => fetch(...args)) {
  try {
    const { response } = await fetchSafeWithRedirects(url, {
      fetchImpl,
      maxRedirects: MAX_IMAGE_REDIRECTS,
      timeoutMs: IMAGE_TIMEOUT_MS,
      headers: { Accept: "image/*,*/*;q=0.8" }
    });
    if (response.ok) return await readBodyWithLimit(response, MAX_IMAGE_BYTES);
    void response.body?.cancel().catch(() => {
    });
  } catch {
  }
  return null;
}
async function tryRehostImage(candidateUrl, fetchImpl, uploadImage) {
  if (!candidateUrl || !uploadImage) return {};
  try {
    const { response } = await fetchSafeWithRedirects(candidateUrl, {
      fetchImpl,
      maxRedirects: MAX_IMAGE_REDIRECTS,
      timeoutMs: IMAGE_TIMEOUT_MS,
      headers: {
        Accept: "image/*,*/*;q=0.8"
      }
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {
      });
      return {};
    }
    const bytes = await readBodyWithLimit(response, MAX_IMAGE_BYTES);
    if (bytes.byteLength === 0) return {};
    const sniffed = sniffImageType(bytes.subarray(0, 16));
    if (!sniffed) return {};
    const uploaded = await uploadImage(bytes, sniffed);
    return {
      imageUrl: uploaded.url,
      ...uploaded.thumbUrl ? { thumbUrl: uploaded.thumbUrl } : {}
    };
  } catch {
    return {};
  }
}
async function importRecipeFromUrl(options) {
  const rawFetch = options.fetchImpl ?? fetch;
  const fetchImpl = (input, init) => rawFetch(input, init);
  const trimmedUrl = options.url.trim();
  assertSafeExternalUrl(trimmedUrl);
  const { response, finalUrl } = await fetchSafeWithRedirects(trimmedUrl, {
    fetchImpl,
    maxRedirects: MAX_HTML_REDIRECTS,
    timeoutMs: HTML_TIMEOUT_MS,
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; FamilyMealsBot/1.0; +https://emilioharrison.com/protected/meals)",
      Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8"
    }
  });
  if (!response.ok) {
    void response.body?.cancel().catch(() => {
    });
    throw new Error(`Failed to fetch recipe URL (HTTP ${response.status})`);
  }
  const contentType = response.headers.get("content-type");
  if (!isAllowedHtmlContentType(contentType)) {
    void response.body?.cancel().catch(() => {
    });
    throw new Error(`Unsupported content type (${contentType})`);
  }
  const htmlBytes = await readBodyWithLimit(response, MAX_HTML_BYTES);
  const html = new TextDecoder("utf-8", { fatal: false }).decode(htmlBytes);
  const $ = load(html);
  const recipeNode = findRecipeJsonLd($);
  if (!recipeNode) {
    const fallback = extractReadableFallback($, finalUrl);
    const rehosted2 = await tryRehostImage(fallback.imageCandidateUrl, fetchImpl, options.uploadImage);
    return {
      title: fallback.title,
      sourceUrl: fallback.sourceUrl,
      sourceLabel: fallback.sourceLabel,
      sourceText: fallback.sourceText,
      ingredients: [],
      steps: [],
      imageUrl: rehosted2.imageUrl,
      thumbUrl: rehosted2.thumbUrl
    };
  }
  const title = typeof recipeNode.name === "string" && recipeNode.name.trim() ? cleanText(recipeNode.name) : $('meta[property="og:title"]').attr("content")?.trim() || "Untitled Recipe";
  const description = typeof recipeNode.description === "string" && recipeNode.description.trim() ? cleanText(recipeNode.description) : void 0;
  const prepTime = parseIsoDurationMinutes(recipeNode.prepTime);
  let cookTime = parseIsoDurationMinutes(recipeNode.cookTime);
  const totalTime = parseIsoDurationMinutes(recipeNode.totalTime);
  if (cookTime === void 0 && totalTime !== void 0 && prepTime !== void 0 && totalTime > prepTime) {
    cookTime = totalTime - prepTime;
  }
  const servings = parseServings(recipeNode.recipeYield);
  const publisher = recipeNode.publisher;
  const publisherName = publisher && typeof publisher === "object" && "name" in publisher && typeof publisher.name === "string" ? cleanText(publisher.name) : $('meta[property="og:site_name"]').attr("content");
  const rawIngredients = Array.isArray(recipeNode.recipeIngredient) ? recipeNode.recipeIngredient.filter((entry) => typeof entry === "string").map(cleanText).filter(Boolean) : [];
  const ingredients = rawIngredients.map((line) => {
    const parsed = parseIngredientLine(line);
    const amount = parsed.quantity !== void 0 ? [formatQuantity(parsed.quantity), parsed.unit ? unitLabel(parsed.unit, parsed.quantity) : ""].filter(Boolean).join(" ") : "";
    return {
      ...parsed,
      amount,
      original: line,
      aisle: classifyAisle(parsed.name || line)
    };
  });
  const { steps, sourceLines: instructionLines } = flattenInstructions(recipeNode.recipeInstructions);
  const sourceText = buildSourceTextFromJsonLd({
    title,
    description,
    prepTime,
    cookTime,
    servings,
    rawIngredients,
    instructionLines
  });
  const imageCandidateUrl = extractImageUrlFromJsonLd(recipeNode.image, finalUrl) ?? extractMetaImage($, finalUrl);
  const rehosted = await tryRehostImage(imageCandidateUrl, fetchImpl, options.uploadImage);
  return {
    title,
    sourceUrl: finalUrl,
    sourceLabel: getSourceLabel(finalUrl, publisherName),
    sourceText,
    ...prepTime !== void 0 ? { prepTime } : {},
    ...cookTime !== void 0 ? { cookTime } : {},
    ...servings !== void 0 ? { servings } : {},
    ingredients,
    steps,
    imageUrl: rehosted.imageUrl,
    thumbUrl: rehosted.thumbUrl
  };
}
export {
  fetchSafeImage as f,
  importRecipeFromUrl as i
};
