import { n as normalizeUnit, G as GRAMS_PER_CUP, i as ingredientKey, c as convert, B as normalizeProtein, C as scaleStepSegments, w as withMeasuredIngredients, E as scaleIngredient, h as formatQuantity, u as unitLabel } from "./cooking-format-core.js";
const MINIMUM_USEFUL_GRAMS = 5;
function gramsForIngredient(name, quantity, unitId) {
  if (typeof quantity !== "number" || !Number.isFinite(quantity) || quantity <= 0) return null;
  if (!unitId) return null;
  if (normalizeUnit(unitId).family !== "volume") return null;
  const gramsPerCup = GRAMS_PER_CUP[ingredientKey(name)];
  if (!gramsPerCup) return null;
  const cups = convert(quantity, unitId, "cup");
  if (cups === null) return null;
  const grams = cups * gramsPerCup;
  if (grams < MINIMUM_USEFUL_GRAMS) return null;
  return grams < 100 ? Math.round(grams) : Math.round(grams / 5) * 5;
}
const MAX_URL_LENGTH = 2048;
const SAFE_UPLOAD_PATH_RE = /^\/protected\/(recipes|meals)\/api\/uploads\/[^\s]+$/;
function sanitizeImageUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;
  if (/[\x00-\x1f\x7f]/.test(trimmed)) return null;
  if (trimmed.startsWith("/")) {
    if (!SAFE_UPLOAD_PATH_RE.test(trimmed)) return null;
    if (trimmed.includes("..") || /(?:%2e|%252e)/i.test(trimmed)) return null;
    return trimmed;
  }
  return sanitizeHttpUrl(trimmed);
}
function sanitizeHttpUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null;
  if (/[\x00-\x1f\x7f]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
}
function formatMinutesLabel(minutes) {
  if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes <= 0) return "";
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} min`;
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}
function dedupeStrings(values) {
  if (!values?.length) return [];
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const raw of values) {
    const trimmed = String(raw ?? "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}
const SIZE_ONLY = /^[~\s\d./¼½¾⅓⅔⅛⅜⅝⅞]+(small|medium|large|extra[- ]large|jumbo)$/i;
const RANGE = /^~?\s*[\d./¼½¾⅓⅔⅛⅜⅝⅞\s]+(?:-|–|to)\s*[\d¼½¾⅓⅔⅛⅜⅝⅞]/i;
function formatScaledAmountText(item, scaled, isScaled) {
  const printed = String(item.amount ?? "").trim();
  if (!isScaled && RANGE.test(printed)) return printed;
  const size = SIZE_ONLY.exec(printed)?.[1].toLowerCase();
  if (typeof scaled.quantity === "number" && Number.isFinite(scaled.quantity)) {
    const qtyText = formatQuantity(scaled.quantity);
    const normalized = scaled.unit ? normalizeUnit(scaled.unit) : null;
    const label = normalized?.id ? unitLabel(normalized.id, scaled.quantity) : scaled.unit && scaled.unit !== "piece" ? scaled.unit : "";
    return [qtyText, label || size].filter(Boolean).join(" ");
  }
  return printed;
}
function toRenderableIngredient(item, multiplier, fallbackId) {
  const [measured] = withMeasuredIngredients([item]);
  const isScaled = Math.abs(multiplier - 1) >= 1e-9;
  const scaled = isScaled ? scaleIngredient(measured, multiplier) : measured;
  const normalizedUnit = scaled.unit ? normalizeUnit(scaled.unit) : null;
  const canonicalUnitId = normalizedUnit?.id ?? scaled.unit;
  const amountText = formatScaledAmountText(item, scaled, isScaled);
  const grams = gramsForIngredient(scaled.name, scaled.quantity, canonicalUnitId);
  const gramHint = grams !== null ? `(${grams}g)` : null;
  return {
    id: item.id || fallbackId,
    name: scaled.name.trim(),
    amountText,
    grams,
    gramHint,
    ...scaled.prep ? { prep: scaled.prep } : {},
    ...scaled.note ? { note: scaled.note } : {},
    ...scaled.isOptional ? { isOptional: true } : {},
    ...typeof scaled.quantity === "number" ? { quantity: scaled.quantity } : {},
    ...canonicalUnitId ? { unit: canonicalUnitId } : {}
  };
}
function groupByInclusiveRanges(items, ranges, defaultLabel, remainderLabel) {
  if (items.length === 0) return [];
  if (!ranges || ranges.length === 0) {
    return [{ label: defaultLabel, items: [...items] }];
  }
  const used = /* @__PURE__ */ new Set();
  const groups = [];
  for (const range of ranges) {
    const start = Math.max(0, Math.floor(range.startIndex));
    const end = Math.min(items.length - 1, Math.floor(range.endIndex));
    if (start > end) continue;
    const slice = [];
    for (let i = start; i <= end; i++) {
      if (used.has(i)) continue;
      used.add(i);
      slice.push(items[i]);
    }
    if (slice.length > 0) {
      groups.push({
        label: range.header?.trim() || defaultLabel,
        items: slice
      });
    }
  }
  const remaining = [];
  for (let i = 0; i < items.length; i++) {
    if (!used.has(i)) remaining.push(items[i]);
  }
  if (remaining.length > 0) {
    groups.push({
      label: groups.length > 0 ? remainderLabel : defaultLabel,
      items: remaining
    });
  }
  return groups;
}
function buildLegacyIngredientGroupsRaw(ingredients, ranges) {
  if (ingredients.length === 0) return [];
  if (ranges && ranges.length > 0) {
    return groupByInclusiveRanges(ingredients, ranges, "Ingredients", "Other Ingredients");
  }
  const hasItemGroups = ingredients.some((item) => Boolean(item.group?.trim()));
  if (hasItemGroups) {
    const groups = [];
    for (const item of ingredients) {
      const label = item.group?.trim() || "Ingredients";
      const last = groups[groups.length - 1];
      if (last && last.label.toLowerCase() === label.toLowerCase()) {
        last.items.push(item);
      } else {
        groups.push({ label, items: [item] });
      }
    }
    return groups;
  }
  return [{ label: "Ingredients", items: [...ingredients] }];
}
function buildLegacyStepGroupsRaw(steps, ranges) {
  const cleaned = steps.map((s) => String(s ?? "").trim()).filter(Boolean);
  if (cleaned.length === 0) return [];
  return groupByInclusiveRanges(cleaned, ranges, "Method", "Additional Steps");
}
function formatLegacyIngredientLine(item) {
  if (item.original?.trim()) return item.original.trim();
  const lead = [item.amount?.trim(), item.name?.trim()].filter(Boolean).join(" ");
  const parts = [lead];
  if (item.prep?.trim()) parts.push(item.prep.trim());
  return parts.filter(Boolean).join(", ");
}
function buildLegacySourceText(doc) {
  const lines = [doc.title?.trim() || "Untitled Recipe"];
  if (doc.description?.trim()) {
    lines.push("", doc.description.trim());
  }
  const meta = [];
  if (typeof doc.servings === "number" && doc.servings > 0) meta.push(`Serves ${doc.servings}`);
  if (typeof doc.prepTime === "number" && doc.prepTime > 0) meta.push(`Prep ${doc.prepTime} min`);
  if (typeof doc.cookTime === "number" && doc.cookTime > 0) meta.push(`Cook ${doc.cookTime} min`);
  if (meta.length > 0) {
    lines.push("", meta.join(" | "));
  }
  const ingGroups = buildLegacyIngredientGroupsRaw(doc.ingredients ?? [], doc.ingredientGroups);
  if (ingGroups.length > 0) {
    lines.push("", "Ingredients:");
    const showHeaders = ingGroups.length > 1 || ingGroups[0].label !== "Ingredients";
    for (const group of ingGroups) {
      if (showHeaders) lines.push(`${group.label}:`);
      for (const item of group.items) {
        const line = formatLegacyIngredientLine(item);
        if (line) lines.push(`- ${line}`);
      }
    }
  }
  const stepGroups = buildLegacyStepGroupsRaw(doc.steps ?? [], doc.stepGroups);
  if (stepGroups.length > 0) {
    lines.push("", "Directions:");
    const showHeaders = stepGroups.length > 1 || stepGroups[0].label !== "Method";
    let stepNum = 1;
    for (const group of stepGroups) {
      if (showHeaders) lines.push(`${group.label}:`);
      for (const step of group.items) {
        lines.push(`${stepNum}. ${step}`);
        stepNum += 1;
      }
    }
  }
  return lines.join("\n").trim();
}
function deriveSourceLabel(sourceLabel, sourceUrl) {
  const trimmed = sourceLabel?.trim();
  if (trimmed) return trimmed;
  if (!sourceUrl) return null;
  try {
    return new URL(sourceUrl).hostname.replace(/^www\./i, "");
  } catch {
    return null;
  }
}
function roundScaledServings(value) {
  const rounded = Math.round(value * 4) / 4;
  return rounded > 0 ? rounded : value;
}
function toRenderableRecipe(doc, multiplier = 1) {
  const safeMultiplier = Number.isFinite(multiplier) && multiplier > 0 ? Math.min(multiplier, 100) : 1;
  const layout = doc.cookingLayout;
  const isNormalized = Boolean(
    layout && layout.ingredientGroups.length > 0 && layout.stepPhases.length > 0
  );
  const safeThumb = sanitizeImageUrl(doc.thumbUrl);
  const seenImages = /* @__PURE__ */ new Set();
  const galleryImages = [];
  const rawGalleryCandidates = [
    ...Array.isArray(doc.images) ? doc.images : [],
    doc.finishedImage,
    doc.sourceImage
  ];
  for (const candidate of rawGalleryCandidates) {
    const safeUrl = sanitizeImageUrl(candidate);
    if (safeUrl && !seenImages.has(safeUrl)) {
      seenImages.add(safeUrl);
      galleryImages.push(safeUrl);
    }
  }
  if (galleryImages.length === 0 && safeThumb) {
    galleryImages.push(safeThumb);
  }
  const protein = normalizeProtein(doc.protein);
  const heroImageUrl = galleryImages[0] ?? null;
  const thumbUrl = safeThumb ?? heroImageUrl;
  const sourceUrl = sanitizeHttpUrl(doc.sourceUrl);
  const sourceLabel = deriveSourceLabel(doc.sourceLabel, sourceUrl);
  const activeMinutes = typeof layout?.activeMinutes === "number" && Number.isFinite(layout.activeMinutes) ? layout.activeMinutes : typeof doc.prepTime === "number" && Number.isFinite(doc.prepTime) ? doc.prepTime : null;
  const fallbackTotal = (typeof doc.prepTime === "number" && Number.isFinite(doc.prepTime) ? doc.prepTime : 0) + (typeof doc.cookTime === "number" && Number.isFinite(doc.cookTime) ? doc.cookTime : 0);
  const hasTopLevelTimes = typeof doc.prepTime === "number" && Number.isFinite(doc.prepTime) || typeof doc.cookTime === "number" && Number.isFinite(doc.cookTime);
  const totalMinutes = typeof layout?.totalMinutes === "number" && Number.isFinite(layout.totalMinutes) ? layout.totalMinutes : hasTopLevelTimes && fallbackTotal > 0 ? fallbackTotal : null;
  const baseServings = typeof layout?.servings === "number" && Number.isFinite(layout.servings) && layout.servings > 0 ? layout.servings : typeof doc.servings === "number" && Number.isFinite(doc.servings) && doc.servings > 0 ? doc.servings : null;
  const scaledServings = baseServings !== null ? roundScaledServings(baseServings * safeMultiplier) : null;
  const equipment = dedupeStrings(layout?.equipment?.length ? layout.equipment : doc.equipment);
  const tags = dedupeStrings(layout?.tags?.length ? layout.tags : doc.tags);
  const allergens = dedupeStrings(layout?.allergens);
  const ingredientGroups = isNormalized ? layout.ingredientGroups.map((group, gIdx) => ({
    label: group.label?.trim() || "Ingredients",
    items: group.items.map(
      (item, iIdx) => toRenderableIngredient(item, safeMultiplier, `g${gIdx}-i${iIdx}`)
    )
  })) : buildLegacyIngredientGroupsRaw(doc.ingredients ?? [], doc.ingredientGroups).map(
    (group, gIdx) => ({
      label: group.label,
      items: group.items.map(
        (item, iIdx) => toRenderableIngredient(item, safeMultiplier, `lg${gIdx}-i${iIdx}`)
      )
    })
  );
  let stepCounter = 1;
  const stepPhases = isNormalized ? layout.stepPhases.map((phase, pIdx) => ({
    title: phase.title?.trim() || "Method",
    steps: phase.steps.map((step, sIdx) => ({
      id: `p${pIdx}-s${sIdx}`,
      number: stepCounter++,
      ...step.leadIn?.trim() ? { leadIn: step.leadIn.trim() } : {},
      segments: Math.abs(safeMultiplier - 1) < 1e-9 ? (step.segments ?? []).map((s) => ({ ...s })) : scaleStepSegments(step.segments ?? [], safeMultiplier),
      ...step.techniqueNote?.trim() ? { techniqueNote: step.techniqueNote.trim() } : {}
    }))
  })) : buildLegacyStepGroupsRaw(doc.steps ?? [], doc.stepGroups).map((group, pIdx) => ({
    title: group.label,
    steps: group.items.map((text, sIdx) => ({
      id: `lp${pIdx}-s${sIdx}`,
      number: stepCounter++,
      segments: [{ type: "text", value: text }]
    }))
  }));
  const ingredientNames = dedupeStrings(
    ingredientGroups.flatMap((group) => group.items.map((item) => item.name.toLowerCase()))
  );
  const normalizationStatus = doc.normalizationStatus ?? (isNormalized ? "complete" : "idle");
  const originalTextDisplay = doc.sourceText?.trim() ? doc.sourceText.trim() : buildLegacySourceText(doc);
  return {
    id: doc.id,
    title: doc.title?.trim() || "Untitled Recipe",
    ...doc.subtitle?.trim() ? { subtitle: doc.subtitle.trim() } : {},
    ...doc.description?.trim() ? { description: doc.description.trim() } : {},
    protein,
    heroImageUrl,
    galleryImages,
    thumbUrl,
    sourceUrl,
    sourceLabel,
    activeMinutes,
    totalMinutes,
    baseServings,
    scaledServings,
    multiplier: safeMultiplier,
    equipment,
    tags,
    allergens,
    ingredientNames,
    ingredientGroups,
    stepPhases,
    isNormalized,
    normalizationStatus,
    ...doc.normalizationError ? { normalizationError: doc.normalizationError } : {},
    originalTextDisplay
  };
}
export {
  sanitizeImageUrl as a,
  buildLegacySourceText as b,
  formatMinutesLabel as f,
  gramsForIngredient as g,
  sanitizeHttpUrl as s,
  toRenderableRecipe as t
};
