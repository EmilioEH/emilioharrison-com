import { n as normalizeUnit, w as withMeasuredIngredients, l as listStepIngredients, g as parseStepMarkup, h as formatQuantity, u as unitLabel, p as parseIngredientLine, i as ingredientKey, c as convert, j as ingredientFromLine, d as createGeminiClient, r as readGeminiCall } from "./cooking-format-core.js";
import { i as isLayoutWrittenByPerson, u as updateIndexEntryNonFatal } from "./normalize-recipe.js";
import { L as LIMIT_USD, C as CHECK_AT_ONCE } from "./reading-cost.js";
import { F as FirestoreVersionConflictError } from "./firebase-rest.js";
import { f as fetchSafeImage, i as importRecipeFromUrl } from "./url-importer.js";
import { g as gramsForIngredient, s as sanitizeHttpUrl, a as sanitizeImageUrl } from "./recipe-view-model.js";
import { b as base } from "./server.js";
import "./url.js";
import "@sveltejs/kit/internal/server";
import "./root.js";
import { s as sniffImageType } from "./image-sniff.js";
import { Type } from "@google/genai";
const FRACTION$1 = "[¼½¾⅓⅔⅛⅜⅝⅞]";
const NUMBER = `(?:\\d+\\s?${FRACTION$1}|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?|${FRACTION$1})`;
const UNIT = "(?:teaspoons?|tsps?|tablespoons?|tbsps?|cups?|ounces?|oz|pounds?|lbs?|grams?|kilograms?|kg|g|milliliters?|ml|cloves?|sprigs?|pinch(?:es)?|cans?)";
const AMOUNT = new RegExp(`(?<![\\w./-])${NUMBER}\\s?${UNIT}\\b(?!-)`, "giu");
function markStep(text, before = []) {
  if (text.includes("{{")) return text;
  const marks = [];
  const free = (start, end) => marks.every((mark) => end <= mark.start || start >= mark.end);
  for (const part of before) {
    if (part.type === "text") continue;
    for (let start = text.indexOf(part.value); start !== -1; ) {
      const end = start + part.value.length;
      const whole = !/[\p{L}\p{N}./]/u.test((text[start - 1] ?? " ") + (text[end] ?? " ").replace(".", " "));
      if (part.value.trim() && whole && free(start, end)) {
        marks.push({ start, end, kind: part.type });
        break;
      }
      start = text.indexOf(part.value, start + 1);
    }
  }
  for (const match of text.matchAll(AMOUNT)) {
    const end = match.index + match[0].length;
    if (free(match.index, end)) marks.push({ start: match.index, end, kind: "amount" });
  }
  let out = "";
  let at = 0;
  for (const mark of marks.sort((a, b) => a.start - b.start)) {
    const words = text.slice(mark.start, mark.end);
    out += text.slice(at, mark.start) + (mark.kind === "amount" ? `{{${words}}}` : `*${words}*`);
    at = mark.end;
  }
  return out + text.slice(at);
}
const CLEANED_UP_AT = "2026-07-26T09:30:00.000Z";
const tidy = (text) => (typeof text === "string" ? text : typeof text === "number" ? String(text) : "").replace(/\s+/g, " ").trim();
function writtenLine(item) {
  const amount = tidy(item.amount);
  const name = tidy(item.name);
  if (!name || !amount) return name || amount;
  return name.toLowerCase().startsWith(amount.toLowerCase()) ? name : `${amount} ${name}`;
}
function asCleanedUp(line) {
  const hasDigit = /\d|[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/;
  for (let cut = Math.floor(line.length / 2); cut >= 2; cut--) {
    const head = line.slice(0, cut).trim();
    if (!head || !hasDigit.test(head)) continue;
    const rest = line.slice(cut).trim();
    if (rest.toLowerCase().startsWith(head.toLowerCase())) return rest;
  }
  const words = line.split(/\s+/);
  for (let take = Math.min(6, Math.floor(words.length / 2)); take >= 2; take--) {
    const head = words.slice(0, take).join(" ");
    if (!hasDigit.test(head)) continue;
    for (let at = take + 1; at <= take + 3 && at + take <= words.length; at++) {
      const again = words.slice(at, at + take).join(" ");
      if (again.toLowerCase() === head.toLowerCase()) return words.slice(at).join(" ");
    }
  }
  return line;
}
const near = (a, b, slack = 0.02) => Math.abs(a - b) <= Math.abs(b) * slack;
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const unitOf = (unit) => normalizeUnit(unit || "piece").id ?? tidy(unit).toLowerCase();
function inUnitOf(measure, other) {
  const [from, to] = [unitOf(measure.unit), unitOf(other.unit)];
  return from === to ? measure.quantity : convert(measure.quantity, from, to);
}
function isSameAmount(a, b) {
  const quantity = inUnitOf(a, b);
  return quantity !== null && near(quantity, b.quantity);
}
function showAmount({ quantity, unit }) {
  return [formatQuantity(quantity), unitLabel(unit, quantity)].filter(Boolean).join(" ");
}
function measureOf(item) {
  const [{ quantity, unit }] = withMeasuredIngredients([item]);
  return typeof quantity === "number" ? { quantity, ...unit ? { unit } : {} } : null;
}
function isSameFood(a, b) {
  const [short, long] = [ingredientKey(a).split(" "), ingredientKey(b).split(" ")].sort(
    (x, y) => x.length - y.length
  );
  if (!short[0] || !long[0]) return false;
  return short[short.length - 1] === long[long.length - 1] && short.every((word) => long.includes(word));
}
const isExactFood = (a, b) => ingredientKey(a) !== "" && ingredientKey(a) === ingredientKey(b);
function isLooseFood(name, suspect, rows) {
  return isSameFood(name, suspect.food) && !rows.some((row, index) => index !== suspect.index && isExactFood(row.name, name));
}
const list = (value) => Array.isArray(value) ? value.filter((item) => item && typeof item === "object") : [];
function snapshots(recipe) {
  return [recipe.originalVersion, recipe.previousVersion].filter(
    (copy) => typeof copy?.savedAt === "string" && copy.savedAt < CLEANED_UP_AT
  );
}
function oldLines(recipe) {
  return snapshots(recipe).flatMap((copy) => list(copy.data?.ingredients)).filter((item) => !item.original).map(writtenLine).filter(Boolean);
}
function shoppingRows(recipe) {
  return [
    ...list(recipe.structuredIngredients),
    ...snapshots(recipe).flatMap((copy) => list(copy.data?.structuredIngredients))
  ].map((item) => {
    const quantity = Number(item.amount);
    const unit = normalizeUnit(tidy(item.unit));
    return {
      original: tidy(item.original),
      name: tidy(item.name),
      measure: quantity > 0 ? { quantity, ...unit.id ? { unit: unit.id } : {} } : null
    };
  });
}
function agreed(found) {
  return found.length > 0 && found.every(({ says }) => says === found[0].says) ? found[0] : null;
}
function sideOf(suspect, measure) {
  if (!measure) return null;
  if (isSameAmount(measure, suspect.was)) return "was";
  return isSameAmount(measure, suspect.now) ? "now" : null;
}
function isTakenByAnother(suspect, rows) {
  return rows.some((row, index) => {
    if (index === suspect.index || !isSameFood(row.name, suspect.food)) return false;
    const measure = measureOf(row);
    return Boolean(measure && isSameAmount(measure, suspect.was));
  });
}
function fromLines(suspect, lines, rows) {
  const exact = lines.flatMap((line) => {
    if (same(line, suspect.saved)) return [{ says: "now", line, isProof: true }];
    return same(line, suspect.before) || same(asCleanedUp(line), suspect.saved) ? [{ says: "was", line, isProof: true }] : [];
  });
  if (exact.length > 0) return agreed(exact);
  if (isTakenByAnother(suspect, rows)) return null;
  const byName = lines.flatMap((line) => {
    const { name, quantity, unit } = parseIngredientLine(line);
    if (quantity === void 0 || !isLooseFood(name, suspect, rows)) return [];
    const says = sideOf(suspect, { quantity, ...unit ? { unit } : {} });
    return says ? [{ says, line, isProof: isExactFood(name, suspect.food) }] : [];
  });
  return agreed(byName.filter(({ isProof }) => isProof)) ?? agreed(byName);
}
function fromShopping(suspect, recipe, rows) {
  const read = (from, isProof) => agreed(
    from.flatMap(({ original, measure }) => {
      const says = sideOf(suspect, measure) ?? (same(original, suspect.before) ? "was" : same(original, suspect.saved) ? "now" : null);
      return says ? [{ says, isProof }] : [];
    })
  );
  const all = shoppingRows(recipe);
  const byLine = all.filter(
    ({ original }) => original && [suspect.saved, suspect.before].some((line) => same(line, original) || same(line, asCleanedUp(original)))
  );
  if (byLine.length > 0) return read(byLine, true);
  if (isTakenByAnother(suspect, rows)) return null;
  const byName = all.filter(({ name }) => isExactFood(name, suspect.food));
  return byName.length > 0 ? read(byName, true) : read(all.filter(({ name }) => isLooseFood(name, suspect, rows)), false);
}
const SENTENCE = /(?<=[.!?])\s+(?=[A-Z(])/;
function quote(text) {
  const words = tidy(text);
  return `“${words.length > 170 ? `${words.slice(0, 167).trimEnd()}…` : words}”`;
}
function readSteps(recipe, rows) {
  const sentences = (Array.isArray(recipe.steps) ? recipe.steps : []).flatMap((step) => tidy(step).split(SENTENCE)).filter(Boolean);
  const sources = withMeasuredIngredients([...rows]);
  const used = listStepIngredients(
    sources,
    sentences.map((sentence) => parseStepMarkup(markStep(sentence)))
  );
  return used.flatMap(
    ({ uses }, index) => uses.flatMap(
      ({ ingredient, quantity, unit }) => typeof quantity === "number" ? [{ ingredient, measure: { quantity, ...unit ? { unit } : {} }, sentence: sentences[index] }] : []
    )
  );
}
function fromSteps(suspect, uses) {
  if (suspect.kind === "size") return null;
  const mine = uses.filter(({ ingredient }) => ingredient === suspect.index).flatMap(({ measure, sentence }) => {
    const quantity = inUnitOf(measure, suspect.now);
    return quantity === null ? [] : [{ quantity, measure, sentence }];
  });
  const whole = mine.find(({ quantity }) => near(quantity, suspect.was.quantity));
  if (whole) {
    return { from: "step", says: "was", isProof: true, text: `A step says ${quote(whole.sentence)}` };
  }
  const isMore = (quantity) => quantity > suspect.now.quantity * 1.05 && quantity < suspect.was.quantity * 1.05;
  const more = mine.find(({ quantity }) => isMore(quantity));
  if (more) {
    return {
      from: "step",
      says: "was",
      isProof: false,
      text: `One step alone uses more than ${showAmount(suspect.now)}: ${quote(more.sentence)}`
    };
  }
  const total = mine.reduce((sum, { quantity }) => sum + quantity, 0);
  return mine.length > 1 && near(total, suspect.was.quantity) ? {
    from: "step",
    says: "was",
    isProof: false,
    text: `Together the steps use ${showAmount({ ...suspect.now, quantity: total })}.`
  } : null;
}
const SPELLED_OUT = {
  pounds: "pound",
  ounces: "ounce",
  cups: "cup",
  teaspoons: "teaspoon",
  tablespoons: "tablespoon",
  quarts: "quart",
  pints: "pint",
  gallons: "gallon",
  liters: "liter",
  litres: "litre",
  lbs: "lb",
  sticks: "stick",
  inches: "inch",
  kilograms: "kilogram",
  cans: "can",
  bunches: "bunch",
  heads: "head",
  packages: "package",
  bags: "bag",
  loaves: "loaf",
  jars: "jar"
};
const SINGULAR = new Set(Object.values(SPELLED_OUT).filter((word) => word !== "lb"));
const FIRST_WORDS = /^(\d+\s+\d+\/\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\s*\/\s*\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])\s+([a-z]+)/i;
const isAtMostOne = (number) => number === "1" || /^[2-9]\s*\/|^[¼½¾⅓⅔⅛⅜⅝⅞]/.test(number);
function habitsOf(suspect, rows) {
  const others = rows.flatMap((row, index) => {
    const [, number, word] = index === suspect.index ? [] : FIRST_WORDS.exec(tidy(row.original)) ?? [];
    if (!number) return [];
    const isPlural = Boolean(SPELLED_OUT[word.toLowerCase()]);
    return isPlural || SINGULAR.has(word.toLowerCase()) ? [{ number, isPlural }] : [];
  });
  const isMore = (number) => /^\d+(?:\s+\d+\/\d+|\s*[¼½¾⅓⅔⅛⅜⅝⅞])?$/.test(number) && number !== "1";
  return {
    alwaysPlural: others.some(({ number, isPlural }) => isPlural && isAtMostOne(number)),
    alwaysSingular: others.some(({ number, isPlural }) => !isPlural && isMore(number)),
    usesBoth: others.some(({ number, isPlural }) => isPlural && isMore(number))
  };
}
function fromWording(suspect, rows, isPluralHabit) {
  if (suspect.kind !== "fraction") return null;
  const [, number, word] = FIRST_WORDS.exec(suspect.saved) ?? [];
  if (!number?.includes("/")) return null;
  const habit = habitsOf(suspect, rows);
  const single = SPELLED_OUT[word.toLowerCase()];
  if (single) {
    if (isPluralHabit || habit.alwaysPlural) return null;
    return {
      from: "wording",
      says: "was",
      isProof: false,
      text: `It is saved as “${number} ${word}”. A recipe would write “${number} ${single}”, so a number in front is missing.`
    };
  }
  const isTelling = word.toLowerCase() === "cup" ? habit.usesBoth : SINGULAR.has(word.toLowerCase());
  return isTelling && !habit.alwaysSingular ? { from: "wording", says: "now", isProof: false, text: `It is written as “${number} ${word}”, and that fits.` } : null;
}
const SECOND_MEASURE = /(\d+(?:[.,]\d+)?)\s*-?\s*(kilograms?|kg|grams?|g|milliliters?|ml|liters?|l|ounces?|oz|pounds?|lbs?)\b/gi;
function fromSecondMeasure(suspect) {
  if (suspect.kind === "size") return null;
  const family = normalizeUnit(suspect.now.unit).family;
  if (family !== "weight" && family !== "volume") return null;
  const asides = [tidy(suspect.row.note), ...[...suspect.saved.matchAll(/\(([^)]*)\)/g)].map((m) => m[1])];
  for (const [shown, number, unit] of asides.join("; ").matchAll(SECOND_MEASURE)) {
    const other = normalizeUnit(unit);
    if (!other.id) continue;
    const amount = Number(number.replace(",", "."));
    const isCloser = (measure) => {
      const exact = convert(measure.quantity, unitOf(measure.unit), other.id);
      if (exact !== null) return near(amount, exact, 0.12);
      const grams = gramsForIngredient(suspect.food, measure.quantity, measure.unit);
      const given = convert(amount, other.id, "g");
      return grams !== null && given !== null && near(given, grams, 0.35);
    };
    const [isWas, isNow] = [isCloser(suspect.was), isCloser(suspect.now)];
    if (isWas === isNow) continue;
    const says = isWas ? "was" : "now";
    return {
      from: "weight",
      says,
      isProof: true,
      text: `The line also gives ${shown.trim()}, and that is ${showAmount(suspect[says])}.`
    };
  }
  return null;
}
function gatherEvidence(suspect, recipe, context) {
  const { rows, copies, uses, isPluralHabit, webLines } = context;
  const found = [];
  if (suspect.kind === "joined") {
    found.push({
      from: "line",
      says: "was",
      // "2-1/2 pound lobsters" can also be two small ones.
      isProof: !/^\S+\s*-?(?:pound|ounce|inch)\b/i.test(suspect.saved),
      text: `The recipe’s own line says ${quote(suspect.saved)}, and the app read it as ${showAmount(suspect.now)}.`
    });
  }
  const copy = fromLines(suspect, copies, rows);
  if (copy) {
    found.push({
      from: "copy",
      says: copy.says,
      isProof: copy.isProof,
      text: `An older copy of the recipe says ${quote(copy.line)}`
    });
  }
  const shopping = fromShopping(suspect, recipe, rows);
  if (shopping && (shopping.says === "was" || suspect.row.original)) {
    found.push({
      from: "shopping",
      ...shopping,
      text: `The shopping details saved with this recipe say ${showAmount(suspect[shopping.says])}.`
    });
  }
  const web = webLines && fromLines(suspect, webLines, rows);
  if (web) {
    found.push({ from: "web", says: web.says, isProof: web.isProof, text: `Its web page says ${quote(web.line)}` });
  }
  found.push(fromSecondMeasure(suspect), fromSteps(suspect, uses), fromWording(suspect, rows, isPluralHabit));
  return found.filter((entry) => entry !== null);
}
const CORRECTED_FIELDS = ["ingredients", "cookingLayout", "structuredIngredients", "sourceText"];
const isWholeLine = ({ kind }) => kind === "size" || kind === "part";
function correctItem(item, suspect) {
  const right = ingredientFromLine(suspect.before);
  const isNameBroken = isWholeLine(suspect) || /^(?:and\b|[&⁄/–—-]|\d)/i.test(tidy(item.name));
  const note = isWholeLine(suspect) ? right.note : void 0;
  const prep = isWholeLine(suspect) ? item.prep ?? right.prep : void 0;
  return {
    ...item,
    amount: right.amount,
    quantity: right.quantity,
    ...right.unit ? { unit: right.unit } : {},
    ...isNameBroken ? { name: right.name } : {},
    ...note ? { note } : {},
    ...prep ? { prep } : {},
    ...item.original ? { original: suspect.before } : {}
  };
}
function findEntry(entries, suspect, rows) {
  const has = (measure, other) => Boolean(measure && isSameAmount(measure, other));
  const isWrong = ({ measure }) => has(measure, suspect.now) || isWholeLine(suspect) && measure?.quantity === suspect.now.quantity;
  const positions = (keep) => entries.flatMap((entry, index) => keep(entry) ? [index] : []);
  const byLine = positions((entry) => entry.line.toLowerCase() === suspect.saved.toLowerCase() && isWrong(entry));
  if (byLine.length === 1) return byLine[0];
  const isExact = (name) => isExactFood(name, suspect.food);
  const twins = rows.filter((row, index) => index === suspect.index || isExact(row.name));
  const exact = positions((entry) => isExact(entry.name));
  if (exact.length > 0) {
    const right = exact.filter((index) => has(entries[index].measure, suspect.was)).length;
    const othersRight = twins.filter((row) => row !== rows[suspect.index] && has(measureOf(row), suspect.was)).length;
    if (right > othersRight) return "right";
    const wrong = exact.filter((index) => isWrong(entries[index]));
    if (wrong.length === 1 && exact.length === twins.length) return wrong[0];
    if (wrong.length === 1 && twins.length === 1) return wrong[0];
    const same2 = twins.filter((row) => has(measureOf(row), suspect.now));
    return wrong.length === same2.length ? wrong[same2.indexOf(rows[suspect.index])] ?? null : null;
  }
  const loose = positions(({ name }) => isLooseFood(name, suspect, rows));
  if (loose.length !== 1) return null;
  return has(entries[loose[0]].measure, suspect.was) ? "right" : isWrong(entries[loose[0]]) ? loose[0] : null;
}
function correctLayout(layout, suspect, rows, recipe) {
  const items = layout.ingredientGroups.flatMap((group) => group.items);
  const at = findEntry(
    items.map((item) => ({ name: tidy(item.name), line: tidy(item.original), measure: measureOf(item) })),
    suspect,
    rows
  );
  if (typeof at !== "number") return { layout, isDone: at === "right" };
  let position = 0;
  const ingredientGroups = layout.ingredientGroups.map((group) => ({
    ...group,
    items: group.items.map((item) => position++ === at ? correctItem(item, suspect) : item)
  }));
  const { stepPhases, isDone } = correctSteps(layout, suspect, items, at, recipe);
  return { layout: { ...layout, ingredientGroups, stepPhases }, isDone };
}
const MARK = 9731;
function correctSteps(layout, suspect, items, at, recipe) {
  const unchanged = { stepPhases: layout.stepPhases, isDone: true };
  const isOld = (part) => part.type === "amount" && typeof part.quantity === "number" && isSameAmount({ quantity: part.quantity, unit: part.unit }, suspect.now);
  if (suspect.kind !== "fraction" && suspect.kind !== "joined") return unchanged;
  if (parseStepMarkup(markStep((recipe.steps ?? []).join(" "))).some(isOld)) return unchanged;
  const steps = layout.stepPhases.flatMap((phase) => phase.steps);
  const uses = listStepIngredients(items, steps.map((step) => step.segments ?? []));
  let index = 0;
  let isDone = true;
  const stepPhases = layout.stepPhases.map((phase) => ({
    ...phase,
    steps: phase.steps.map((step) => {
      const usesIt = uses[index++].uses.some(({ ingredient }) => ingredient === at);
      if (!usesIt || !step.segments.some(isOld)) return step;
      let isChanged = false;
      const segments = step.segments.map((part, i) => {
        if (!isOld(part) || part.type !== "amount") return part;
        const marked = [{ ...part, quantity: MARK }, step.segments[i + 1] ?? { type: "text", value: "" }];
        const [{ uses: owner }] = listStepIngredients(items, [marked]);
        if (!owner.some(({ ingredient, quantity }) => ingredient === at && quantity === MARK)) return part;
        isChanged = true;
        return { ...part, value: showAmount(suspect.was), quantity: suspect.was.quantity, unit: suspect.was.unit };
      });
      if (!isChanged) isDone = false;
      return isChanged ? { ...step, segments } : step;
    })
  }));
  return { stepPhases, isDone };
}
function correctShopping(list2, suspect, rows) {
  const at = findEntry(
    list2.map((row) => {
      const quantity = Number(row.amount);
      const unit = normalizeUnit(tidy(row.unit)).id ?? void 0;
      return { name: tidy(row.name), line: tidy(row.original), measure: quantity > 0 ? { quantity, unit } : null };
    }),
    suspect,
    rows
  );
  if (typeof at !== "number") return list2;
  return list2.map((row, index) => {
    if (index !== at) return row;
    const amount = isWholeLine(suspect) ? suspect.was.quantity : Math.round(Number(row.amount) * suspect.was.quantity * 1e3 / suspect.now.quantity) / 1e3;
    return {
      ...row,
      amount,
      ...suspect.kind === "size" && suspect.was.unit ? { unit: suspect.was.unit } : {},
      ...row.original ? { original: suspect.before } : {}
    };
  });
}
function correctText(text, suspect) {
  const lines = text.split("\n");
  const at = lines.findIndex((line) => line.trim() === `- ${suspect.saved}`);
  if (at !== -1) lines[at] = lines[at].replace(suspect.saved, () => suspect.before);
  return lines.join("\n");
}
function correctRecipe(recipe, suspects) {
  const items = [];
  const notInFormatted = [];
  const next = {
    ingredients: recipe.ingredients,
    ...recipe.cookingLayout ? { cookingLayout: recipe.cookingLayout } : {},
    ...Array.isArray(recipe.structuredIngredients) ? { structuredIngredients: recipe.structuredIngredients } : {},
    ...typeof recipe.sourceText === "string" ? { sourceText: recipe.sourceText } : {}
  };
  for (const suspect of suspects) {
    const { food } = suspect;
    const rows = next.ingredients ?? [];
    if (next.cookingLayout?.ingredientGroups?.length) {
      const { layout, isDone } = correctLayout(next.cookingLayout, suspect, rows, recipe);
      next.cookingLayout = layout;
      if (!isDone) notInFormatted.push(food);
    }
    if (next.structuredIngredients) {
      next.structuredIngredients = correctShopping(next.structuredIngredients, suspect, rows);
    }
    next.ingredients = rows.map((row, index) => index === suspect.index ? correctItem(row, suspect) : row);
    if (next.sourceText) next.sourceText = correctText(next.sourceText, suspect);
    items.push(
      isWholeLine(suspect) ? { food, now: suspect.saved, was: suspect.before } : { food, now: showAmount(suspect.now), was: showAmount(suspect.was) }
    );
  }
  const changes = Object.fromEntries(
    CORRECTED_FIELDS.filter((field) => JSON.stringify(next[field]) !== JSON.stringify(recipe[field])).map(
      (field) => [field, next[field]]
    )
  );
  return { changes, items, notInFormatted };
}
const MAX_PHOTOS = 6;
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;
const READABLE_TYPES = /* @__PURE__ */ new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const INLINE = /^data:image\/[\w.+-]+;base64,/i;
function pagePhotos(recipe) {
  const usable = (values) => [
    ...new Set(
      values.filter(
        (value) => typeof value === "string" && (INLINE.test(value.trim()) || sanitizeImageUrl(value) !== null)
      )
    )
  ];
  const pages = usable(Array.isArray(recipe.sourcePages) ? recipe.sourcePages : []);
  if (pages.length > 0) return pages.slice(0, MAX_PHOTOS);
  if (sanitizeHttpUrl(recipe.sourceUrl)) return [];
  const source = usable([recipe.sourceImage]);
  if (source.length > 0) return source;
  const others = Array.isArray(recipe.images) ? recipe.images : [];
  return usable([...others, recipe.finishedImage]).slice(0, MAX_PHOTOS);
}
const photoAddresses = (recipe) => pagePhotos(recipe).map(
  (photo, index) => sanitizeImageUrl(photo) ?? `${base}/api/amounts/photo?id=${encodeURIComponent(recipe.id)}&page=${index}`
);
async function openPhoto(db, bucketName, photo, fetchImage = fetchSafeImage) {
  let bytes = null;
  if (INLINE.test(photo.trim())) {
    bytes = Uint8Array.from(atob(photo.trim().replace(INLINE, "")), (char) => char.charCodeAt(0));
  } else if (photo.trim().startsWith("/")) {
    const key = decodeURIComponent(photo.trim().split(/[?#]/)[0].split("/").pop() ?? "");
    if (!key || /[\\/\0]|\.\./.test(key)) return null;
    const file = await db.downloadFile(bucketName, key);
    bytes = file && new Uint8Array(file);
  } else {
    bytes = await fetchImage(photo);
  }
  if (!bytes || bytes.byteLength > MAX_PHOTO_BYTES) return null;
  const kind = sniffImageType(bytes.subarray(0, 16));
  return kind && READABLE_TYPES.has(kind.mime) ? { mimeType: kind.mime, bytes } : null;
}
const TOP = {
  "¼": 1,
  "½": 1,
  "¾": 3,
  "⅓": 1,
  "⅔": 2,
  "⅛": 1,
  "⅜": 3,
  "⅝": 5,
  "⅞": 7
};
const JOINED = /^\d+(?:\s*[-–—&]\s*|\s+and\s+)(?:\d+\s*[/⁄]\s*\d+|[¼½¾⅓⅔⅛⅜⅝⅞])|^\d+\s+\d+\s*⁄\s*\d+/i;
const FRACTION = /^(\d)\s*[/⁄]\s*(\d+)(?!\d)/;
const SIZE = /^((\d+)(?:\.\d+|\s+\d+\/\d+)?)(\s*-?\s*)(?:ounces?|oz|pounds?|lbs?|grams?|g|kg|ml|liters?|litres?|l|quarts?|inch(?:es)?)\b\.?\s*(.*)$/i;
const CONTAINER = /\b(cans?|jars?|packages?|packets?|pkgs?|bags?|box(?:es)?|bottles?|tins?|cartons?|containers?|tubes?|tubs?|blocks?|loa(?:f|ves)|bunch(?:es)?|envelopes?)\b/i;
const PORTION = /\b(?:fillets|filets|steaks|breasts|chops|thighs|burgers|patties|portions|pieces|links|loins)\b/i;
const REWRITTEN = /^ing-\d+$/;
const savedLine = (row) => tidy(row.original) || writtenLine(row);
const foodIn = (line) => parseIngredientLine(line).name;
function measureIn(line) {
  const { quantity, unit } = parseIngredientLine(line);
  return quantity === void 0 ? null : { quantity, ...unit ? { unit } : {} };
}
function findSuspect(row, index, isOld) {
  const saved = savedLine(row);
  const now = measureOf(row);
  const read = measureIn(saved);
  if (!now || !read) return null;
  const base2 = { index, row, saved, now, food: tidy(row.name) };
  if (JOINED.test(saved) && !Number.isInteger(read.quantity) && now.quantity === Math.floor(read.quantity)) {
    return { ...base2, food: foodIn(saved), kind: "joined", before: saved, was: read, missing: 0 };
  }
  if (!isOld || !near(now.quantity, read.quantity)) return null;
  const [, top, bottom] = FRACTION.exec(saved) ?? [];
  const glyph = REWRITTEN.test(row.id ?? "") ? TOP[saved[0]] : void 0;
  const isFraction = top !== void 0 && Number(top) > 0 && Number(top) < Number(bottom);
  const size = SIZE.exec(saved);
  const isSize = size && (!size[1].includes("/") || CONTAINER.test(size[4]));
  const missing = isFraction ? Number(top) : glyph ?? (isSize ? Number(saved[0]) : 0);
  if (!missing) return null;
  const before = `${missing} ${saved}`;
  const was = measureIn(before);
  if (!was || !glyph && asCleanedUp(before) !== saved) return null;
  if (isFraction || glyph) return { ...base2, kind: "fraction", before, was, missing };
  return missing === 1 && now.quantity === 1 ? null : { ...base2, food: foodIn(before), kind: "size", before, was, missing };
}
function hasUnreadFraction(row) {
  const saved = savedLine(row);
  return /^\d+\s*⁄/.test(saved) && measureOf(row)?.quantity === Number.parseInt(saved, 10);
}
function findCutLine(row, index, copies) {
  const saved = savedLine(row);
  const now = measureOf(row);
  if (!saved || !now) return null;
  for (const before of copies) {
    if (before.length <= saved.length || asCleanedUp(before).toLowerCase() !== saved.toLowerCase()) continue;
    const cut = before.slice(0, before.length - saved.length).trim();
    const was = measureIn(before);
    if (was && /^\d+$|\b(?:plus|and|or)\b|[+&,]/i.test(cut)) {
      return { index, row, food: foodIn(before), kind: "part", saved, before, now, was, missing: 0 };
    }
  }
  return null;
}
function sizeWithoutCount({ kind, saved, missing }) {
  if (kind !== "size") return null;
  const [, number, digits, gap, rest] = SIZE.exec(saved);
  const container = CONTAINER.exec(rest.split(/[,(]/)[0])?.[1];
  const isPortion = /^[2-6]\s*(?:oz|ounce|inch)\b/i.test(saved) && PORTION.test(rest.split(/[,(]/)[0]);
  if (!container && !gap.includes("-") && !isPortion) return null;
  const thing = container ?? rest.split(/[,(]/)[0].trim().split(" ").pop() ?? "";
  const isPlural = /[^s]s$/i.test(thing);
  if (missing === 1 ? digits === "1" || !container || isPlural : !isPlural) return null;
  return {
    from: "size",
    says: "was",
    isProof: false,
    text: `${number} is the size. The number of ${container ? thing.toLowerCase().replace(/s?$/, "s") : "pieces"} in front of it is gone.`
  };
}
function judge(evidence) {
  const isAgainstStep = evidence.some(({ from, says }) => from === "step" && says === "was");
  const count = (says, isProof) => evidence.filter(
    (entry) => entry.says === says && (entry.isProof && !(isAgainstStep && entry.from === "shopping" && says === "now")) === isProof
  ).length;
  if (count("now", true)) return count("was", true) || isAgainstStep ? "unclear" : "right";
  if (count("was", true)) return count("now", false) ? "likely" : "sure";
  if (count("was", false)) {
    if (count("now", false)) return isAgainstStep ? "likely" : "unclear";
    return count("was", false) > 1 ? "sure" : "likely";
  }
  return count("now", false) ? "fits" : "unclear";
}
const LOOSE_WORDS = /* @__PURE__ */ new Set([
  "ground",
  "fresh",
  "freshly",
  "large",
  "small",
  "medium",
  "white",
  "black",
  "red",
  "green",
  "whole",
  "plain",
  "dried",
  "fine",
  "for",
  "and",
  "the",
  "with",
  "plus",
  "more",
  "chopped",
  "sliced",
  "store",
  "bought",
  "leaves",
  "free",
  "pack",
  "amount",
  "topping",
  "rolling"
]);
function stepsWith(food, steps) {
  const stem = (word) => word.replace(/(?<=[^s])s$/, "");
  const wordsOf2 = (text) => text.toLowerCase().match(/[a-zà-ÿ]{3,}/g)?.map(stem) ?? [];
  const all = wordsOf2(food);
  const telling = all.filter((word) => !LOOSE_WORDS.has(word));
  const wanted = new Set(telling.length > 0 ? telling : all);
  return (Array.isArray(steps) ? steps : []).flatMap((step, index) => {
    const text = tidy(step);
    return wordsOf2(text).some((word) => wanted.has(word)) ? [`Step ${index + 1}: ${text.slice(0, 600)}`] : [];
  });
}
function shortHash(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(36);
}
function checkRecipe(recipe, version, webLines) {
  const rows = (Array.isArray(recipe.ingredients) ? recipe.ingredients : []).map(
    (item) => item && typeof item === "object" ? item : { name: tidy(item), amount: "" }
  );
  const isNewer = typeof recipe.createdAt === "string" && recipe.createdAt > CLEANED_UP_AT;
  const sourceUrl = sanitizeHttpUrl(recipe.sourceUrl);
  const view = {
    id: recipe.id,
    title: tidy(recipe.title) || "Untitled recipe",
    version,
    findings: [],
    right: 0,
    rare: 0,
    unread: isNewer ? [] : rows.filter(hasUnreadFraction).map(savedLine),
    isNewer,
    photos: photoAddresses(recipe),
    ...sourceUrl ? { sourceUrl } : {}
  };
  const copies = isNewer ? [] : oldLines(recipe);
  const longer = [...copies, ...isNewer ? [] : shoppingRows(recipe).map(({ original }) => original)];
  const found = rows.flatMap(
    (row, index) => findSuspect(row, index, !isNewer) ?? findCutLine(row, index, longer) ?? []
  );
  const suspects = /* @__PURE__ */ new Map();
  if (found.length === 0) return { view, suspects };
  const context = { rows, copies, uses: readSteps(recipe, rows), webLines };
  const gather = (isPluralHabit) => found.map((suspect) => gatherEvidence(suspect, recipe, { ...context, isPluralHabit }));
  let evidence = gather(false);
  const isHabit = evidence.some(
    (entries, i) => entries.some(({ says, isProof }) => says === "now" && isProof) && fromWording(found[i], rows, false)?.says === "was"
  );
  if (isHabit) evidence = gather(true);
  found.forEach((suspect, i) => {
    const hint = sizeWithoutCount(suspect);
    if (suspect.kind === "part") {
      evidence[i] = [
        { from: "copy", says: "was", isProof: true, text: `An older copy of this line says “${suspect.before}”` }
      ];
    } else if (hint) evidence[i].push(hint);
    const entries = evidence[i];
    const judged = judge(entries);
    const isWholeLine2 = suspect.kind === "size" || suspect.kind === "part";
    const key = `${recipe.id}_${suspect.index}_${shortHash(suspect.saved)}`;
    suspects.set(key, suspect);
    if (judged === "right") return void view.right++;
    if (suspect.kind === "size" && !entries.some(({ says }) => says === "was")) return;
    if (suspect.missing > 1 && (entries.length === 0 || judged === "fits")) return void view.rare++;
    const level = judged === "fits" ? "unclear" : judged;
    const finding = {
      key,
      recipeId: recipe.id,
      food: suspect.food,
      now: isWholeLine2 ? suspect.saved : showAmount(suspect.now),
      was: isWholeLine2 ? suspect.before : showAmount(suspect.was),
      level,
      fits: judged === "fits",
      reasons: entries.map(({ text }) => text),
      line: suspect.saved,
      steps: stepsWith(suspect.food, recipe.steps),
      askWeb: level !== "sure" && Boolean(sourceUrl) && !webLines
    };
    view.findings.push(finding);
  });
  return { view, suspects };
}
const LIST_READER = {
  price: { input: 0.3, output: 2.5 },
  settings: {
    model: "gemini-3.5-flash-lite",
    thinkingConfig: { thinkingLevel: "MINIMAL" },
    maxOutputTokens: 3e3
  }
};
const LINE_READER = {
  price: { input: 1.5, output: 7.5 },
  settings: {
    model: "gemini-helium",
    thinkingConfig: { thinkingLevel: "LOW" },
    maxOutputTokens: 3e3
  }
};
const TOKENS_PER_PHOTO = 2240;
const PROMPT_TOKENS = 1500;
const TIMEOUT_MS = 6e4;
const usd = ({ price }, input, output) => (input * price.input + output * price.output) / 1e6;
const mostItCanCost = (photos) => [LIST_READER, LINE_READER].reduce(
  (sum, reader) => sum + usd(reader, photos * TOKENS_PER_PHOTO + PROMPT_TOKENS, reader.settings.maxOutputTokens),
  0
);
function foodHint({ food, saved }) {
  const words = (text) => tidy(text).replace(/[\d¼-¾⅐-⅞⁄/%.]+/g, " ").split(/[\s-]+/).filter((word) => /[a-z]/i.test(word) && !normalizeUnit(word.replace(/[(),;]/g, "")).id && !/^(plus|and|or)$/i.test(word)).join(" ").replace(/^[\s,;)]+|[\s,;(]+$/g, "");
  return words(food) || words(saved);
}
const COPYING = [
  "Copy each line exactly as it is printed, with its amount, its unit and everything after it. Do not correct, round, convert or complete anything.",
  "Look closely at every number. Some amounts are a fraction alone, some are a whole number, and some are a whole number with a small fraction right behind it. Write what is there: 3/4, 3, or 3 3/4.",
  "Write [?] for a number you cannot make out. Never guess one."
].join("\n");
const listPrompt = (title) => [
  `The photos show the printed page of a recipe called "${title}".`,
  "Copy its list of ingredients, one entry for each line, in the order of the page. Leave out other recipes, the steps and the headings.",
  COPYING,
  "Return an empty list when the photos show no list of ingredients."
].join("\n");
const linePrompt = (title, foods) => [
  `The photos show the printed page of a recipe called "${title}".`,
  "Find each food below in its list of ingredients, and copy every line of the list that has it. Do not use the steps.",
  COPYING,
  "Return one entry for each food, with its number. Leave `lines` empty when the list does not have it.",
  "",
  ...foods.map((food, index) => `${index + 1}. ${food}`)
].join("\n");
const LINES = { type: Type.ARRAY, items: { type: Type.STRING } };
const LIST_SCHEMA = { type: Type.OBJECT, properties: { lines: LINES }, required: ["lines"] };
const FOODS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    foods: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { number: { type: Type.NUMBER }, lines: LINES },
        required: ["number", "lines"]
      }
    }
  },
  required: ["foods"]
};
function toBase64(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(binary);
}
async function ask(gemini, reader, photos, text, schema, onCall) {
  const { model, ...settings } = reader.settings;
  const send = (level) => gemini.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          ...photos.map((inlineData) => ({
            inlineData,
            mediaResolution: { level }
          })),
          { text }
        ]
      }
    ],
    config: {
      ...settings,
      responseMimeType: "application/json",
      responseSchema: schema,
      abortSignal: AbortSignal.timeout(TIMEOUT_MS)
    }
  });
  const response = await send("MEDIA_RESOLUTION_ULTRA_HIGH").catch((err) => {
    if (err?.status !== 400) throw err;
    return send("MEDIA_RESOLUTION_HIGH");
  });
  onCall(reader, readGeminiCall(response));
  return JSON.parse(response.text ?? "");
}
const asLines = (value) => (Array.isArray(value) ? value : []).filter((line) => typeof line === "string").map((line) => tidy(line).slice(0, 300)).filter(Boolean).slice(0, 80);
async function readPages(photos, title, foods, opts) {
  const gemini = await (opts.createGemini ?? createGeminiClient)(opts.apiKey);
  const pages = photos.map(({ mimeType, bytes }) => ({ mimeType, data: toBase64(bytes) }));
  const onCall = (reader, call) => opts.onCost(usd(reader, call.inputTokens, call.outputTokens));
  const [list2, found] = await Promise.allSettled([
    ask(gemini, LIST_READER, pages, listPrompt(title), LIST_SCHEMA, onCall),
    ask(gemini, LINE_READER, pages, linePrompt(title, foods), FOODS_SCHEMA, onCall)
  ]);
  if (list2.status === "rejected") throw list2.reason;
  if (found.status === "rejected") throw found.reason;
  const { foods: entries } = found.value ?? {};
  return {
    list: asLines(list2.value?.lines),
    found: foods.map(
      (_, index) => asLines((Array.isArray(entries) ? entries : []).find((entry) => entry?.number === index + 1)?.lines)
    )
  };
}
const wordsOf = (text) => text.toLowerCase().match(/[a-zà-ÿ]{3,}/g)?.map((word) => word.replace(/(?<=[^s])s$/, "")) ?? [];
function linesAbout(suspect, list2, rows) {
  const exact = list2.filter((line) => isExactFood(parseIngredientLine(line).name, suspect.food));
  if (exact.length > 0) return exact;
  const loose = list2.filter((line) => isLooseFood(parseIngredientLine(line).name, suspect, rows));
  if (loose.length > 0) return loose;
  const wanted = [...new Set(wordsOf(foodHint(suspect)))];
  const scored = list2.map((line) => {
    const words = new Set(wordsOf(line));
    return { line, score: wanted.filter((word) => words.has(word)).length / (wanted.length || 1) };
  });
  const best = Math.max(0, ...scored.map(({ score }) => score));
  return best >= 0.6 ? scored.filter(({ score }) => score === best).map(({ line }) => line) : [];
}
function whatItSays(suspect, lines, rows) {
  if (lines.some((line) => line.includes("[?]"))) return "both";
  const others = rows.filter((row, index) => index !== suspect.index && isExactFood(row.name, suspect.food)).map(measureOf);
  const said = lines.flatMap((line) => {
    const { quantity, unit } = parseIngredientLine(line);
    if (quantity === void 0) return [];
    const measure = { quantity, ...unit ? { unit } : {} };
    if (isSameAmount(measure, suspect.now)) return ["now"];
    if (others.some((other) => other && isSameAmount(measure, other))) return [];
    return [isSameAmount(measure, suspect.was) ? "was" : "other"];
  });
  if (said.length === 0) return "none";
  if (said.includes("was")) return said.includes("now") ? "both" : "was";
  return said.includes("now") ? "now" : "other";
}
const amountsIn = (lines) => lines.map((line) => parseIngredientLine(line)).filter(({ quantity }) => quantity !== void 0).map(({ quantity, unit }) => `${quantity.toFixed(2)} ${unit ?? ""}`).sort().join();
function compareReading(suspect, { list: list2, found }, rows) {
  const inList = linesAbout(suspect, list2, rows);
  const [a, b] = [whatItSays(suspect, inList, rows), whatItSays(suspect, found, rows)];
  const lines = [...found].slice(0, 4);
  if (a === "none" && b === "none") return { says: "missing", lines: [] };
  if (a === b && (a === "was" || a === "now")) return { says: a, lines };
  if (a === b && a === "other" && amountsIn(inList) === amountsIn(found)) return { says: "other", lines };
  return { says: "unsure", lines: lines.length > 0 ? lines : inList.slice(0, 4), ...lines.length > 0 ? { second: inList.slice(0, 4) } : {} };
}
const READINGS = "amount_readings";
const MAX_WRITE_TRIES = 12;
const STALE_MS = 15e4;
async function loadReadings(db, familyId) {
  const found = await db.getDocumentWithVersion(READINGS, familyId);
  const store = { spentUsd: 0, readings: {}, busy: {}, ...JSON.parse(found?.data.json ?? "{}") };
  return { store, version: found?.updateTime ?? null };
}
async function change(db, familyId, work) {
  for (let attempt = 1; ; attempt++) {
    const { store, version } = await loadReadings(db, familyId);
    const result = work(store);
    try {
      await db.updateDocumentIfUnchanged(READINGS, familyId, { json: JSON.stringify(store) }, version);
      return result;
    } catch (err) {
      if (!(err instanceof FirestoreVersionConflictError) || attempt >= MAX_WRITE_TRIES) throw err;
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 120));
    }
  }
}
async function readRecipePhotos({ db, familyId, now = () => /* @__PURE__ */ new Date() }, { data: recipe, updateTime }, keys, opts) {
  const { view, suspects } = checkRecipe(recipe, updateTime);
  const { store } = await loadReadings(db, familyId);
  const isPaidFor = (key) => key in store.readings;
  const wanted = keys.flatMap((key) => {
    const suspect = suspects.get(key);
    return suspect && !isPaidFor(key) ? [{ key, suspect }] : [];
  });
  const known = Object.fromEntries(keys.filter(isPaidFor).map((key) => [key, store.readings[key]]));
  if (wanted.length === 0) {
    const isAllKnown = keys.every(isPaidFor);
    return { status: isAllKnown ? "read" : "changed", readings: known, spentUsd: store.spentUsd };
  }
  const failed = (spentUsd2) => ({ status: "failed", readings: known, spentUsd: spentUsd2 });
  const photos = pagePhotos(recipe);
  const opened = await Promise.all(photos.map((photo) => openPhoto(db, opts.bucketName, photo).catch(() => null)));
  const pages = opened.filter((photo) => photo !== null);
  if (pages.length === 0 || pages.length < photos.length) return failed(store.spentUsd);
  const reserved = mostItCanCost(pages.length);
  const claim = await change(db, familyId, (current) => {
    if (wanted.every(({ key }) => key in current.readings)) return current.readings;
    const isBusy = now().getTime() - Date.parse(current.busy[recipe.id] ?? "") < STALE_MS;
    if (isBusy) return "busy";
    if (current.spentUsd + reserved > LIMIT_USD) return "limit";
    current.spentUsd += reserved;
    current.busy[recipe.id] = now().toISOString();
    return "mine";
  });
  if (claim === "busy") return failed(store.spentUsd);
  if (claim === "limit") return { status: "limit", readings: known, spentUsd: store.spentUsd };
  if (claim !== "mine") {
    const readings2 = Object.fromEntries(keys.filter((key) => claim[key]).map((key) => [key, claim[key]]));
    return { status: "read", readings: readings2, spentUsd: store.spentUsd };
  }
  let cost = 0;
  let readings = null;
  let isBillKnown = true;
  try {
    const read = await readPages(pages, view.title, wanted.map(({ suspect }) => foodHint(suspect)), {
      apiKey: opts.apiKey,
      createGemini: opts.createGemini,
      onCost: (usd2) => cost += usd2
    });
    const rows = recipe.ingredients ?? [];
    readings = Object.fromEntries(
      wanted.map(({ key, suspect }, index) => [
        key,
        compareReading(suspect, { list: read.list, found: read.found[index] }, rows)
      ])
    );
  } catch (err) {
    console.error("[amounts] Could not read the photos:", err);
    isBillKnown = Boolean(err && typeof err === "object" && "status" in err) || err instanceof SyntaxError;
  }
  const spentUsd = await change(db, familyId, (current) => {
    delete current.busy[recipe.id];
    if (isBillKnown) current.spentUsd = Math.max(0, current.spentUsd + cost - reserved);
    Object.assign(current.readings, readings ?? {});
    return current.spentUsd;
  });
  return readings ? { status: "read", readings: { ...known, ...readings }, spentUsd } : failed(spentUsd);
}
const ANSWERS = "amount_answers";
const FIXES = "amount_fixes";
const ANSWERS_AT_ONCE = 60;
const CHECK_FIELDS = [
  "title",
  "familyId",
  "createdBy",
  "createdAt",
  "ingredients",
  "steps",
  "structuredIngredients",
  "sourceUrl",
  "sourceImage",
  "sourcePages",
  "images",
  "finishedImage",
  "previousVersion",
  "originalVersion"
];
const ok = (body) => ({ status: 200, body });
const refuse = (status, error) => ({ status, body: { error } });
const RECIPE_ID = /^[\w-]{1,128}$/;
const isId = (value) => typeof value === "string" && RECIPE_ID.test(value);
const isChoice = (value) => value === "fix" || value === "leave" || value === "unsure";
async function membersOf({ db, familyId, uid }) {
  const family = await db.getDocument("families", familyId);
  return [.../* @__PURE__ */ new Set([uid, ...Array.isArray(family?.members) ? family.members : []])];
}
function isOurs(recipe, familyId, members) {
  if (recipe.familyId) return recipe.familyId === familyId;
  return !recipe.createdBy || members.includes(recipe.createdBy);
}
async function viewOverview(context) {
  const { db, familyId } = context;
  const members = await membersOf(context);
  const select = { select: ["title", "familyId", "createdBy"] };
  const [byFamily, byMember, byNobody, answers, fixes, { store }] = await Promise.all([
    db.runQuery("recipes", { field: "familyId", op: "EQUAL", value: familyId }, select),
    db.runQuery("recipes", { field: "createdBy", op: "IN", value: members.slice(0, 30) }, select),
    db.runQuery("recipes", { field: "createdBy", op: "EQUAL", value: null }, select),
    db.getDocument(ANSWERS, familyId),
    db.runQuery(FIXES, { field: "familyId", op: "EQUAL", value: familyId }),
    loadReadings(db, familyId)
  ]);
  const recipes = new Map(
    [...byFamily, ...byMember, ...byNobody].filter((recipe) => isOurs(recipe, familyId, members)).map((recipe) => [recipe.id, { id: recipe.id, title: recipe.title?.trim() || "Untitled recipe" }])
  );
  return ok({
    recipes: [...recipes.values()].sort((a, b) => a.title.localeCompare(b.title)),
    answers: answers?.answers ?? {},
    fixes: fixes.filter((fix) => !fix.undoneAt).map(viewFix).sort((a, b) => b.fixedAt.localeCompare(a.fixedAt)),
    readings: store.readings,
    spentUsd: store.spentUsd
  });
}
const viewFix = ({ id, recipeId, title, fixedAt, items, notInFormatted }) => ({
  id,
  recipeId,
  title,
  fixedAt,
  items,
  notInFormatted: notInFormatted ?? []
});
async function checkRecipes(context, ids) {
  if (ids.length === 0 || ids.length > CHECK_AT_ONCE) return refuse(400, "That request was not complete.");
  const [members, found] = await Promise.all([
    membersOf(context),
    context.db.getDocumentsWithVersion("recipes", ids, CHECK_FIELDS)
  ]);
  return ok({
    recipes: found.filter(({ data }) => isOurs(data, context.familyId, members)).map(({ data, updateTime }) => checkRecipe(data, updateTime).view)
  });
}
async function readOurs(context, id) {
  const [members, found] = await Promise.all([
    membersOf(context),
    context.db.getDocumentWithVersion("recipes", id)
  ]);
  return found && isOurs(found.data, context.familyId, members) ? found : null;
}
async function checkWithWebPage(context, id, readPage = importRecipeFromUrl) {
  const found = await readOurs(context, id);
  if (!found) return refuse(404, "This recipe is gone.");
  const { data, updateTime } = found;
  const url = checkRecipe(data, updateTime).view.sourceUrl;
  let lines = [];
  if (url) {
    try {
      const page = await readPage({ url });
      lines = page.ingredients.length > 0 ? page.ingredients.map((item) => item.original ?? "") : page.sourceText.split("\n").filter((line) => line.length < 200);
    } catch {
    }
  }
  return ok({ recipe: checkRecipe(data, updateTime, lines).view, isRead: lines.length > 0 });
}
async function readPhotos(context, request, opts) {
  if (!opts.apiKey) return refuse(503, "Reading photos is not set up on the server.");
  const found = await readOurs(context, request.id);
  if (!found) return refuse(404, "This recipe is gone.");
  return ok(await readRecipePhotos(context, found, request.keys, opts));
}
async function readInlinePhoto(context, id, page) {
  const found = await readOurs(context, id);
  const photo = found && pagePhotos(found.data)[page];
  return photo?.trim().startsWith("data:") ? openPhoto(context.db, "", photo) : null;
}
async function saveAnswer({ db, familyId }, keys, choice) {
  for (let from = 0; from < keys.length; from += ANSWERS_AT_ONCE) {
    const some = keys.slice(from, from + ANSWERS_AT_ONCE);
    await db.setDocument(
      ANSWERS,
      familyId,
      { answers: choice ? Object.fromEntries(some.map((key) => [key, choice])) : {} },
      true,
      { fieldPaths: some.map((key) => `answers.\`${key}\``) }
    );
  }
  return ok({ saved: true });
}
const orNull = (recipe, fields) => Object.fromEntries(fields.map((field) => [field, recipe[field] ?? null]));
async function fixRecipe(context, request) {
  const { db, familyId, uid, now = () => /* @__PURE__ */ new Date() } = context;
  const found = await readOurs(context, request.id);
  if (!found) return refuse(404, "This recipe is gone.");
  const recipe = found.data;
  if (found.updateTime !== request.version) return ok({ status: "changed" });
  if (recipe.normalizationStatus === "processing") {
    return refuse(409, `${recipe.title} is being formatted right now. Try again in a minute.`);
  }
  const { suspects } = checkRecipe(recipe, found.updateTime);
  const chosen = request.keys.map((key) => suspects.get(key));
  if (chosen.length === 0 || !chosen.every((suspect) => suspect !== void 0)) return ok({ status: "changed" });
  const wasOwnVersion = isLayoutWrittenByPerson(recipe);
  const { changes, items, notInFormatted } = correctRecipe(recipe, chosen);
  const fields = Object.keys(changes);
  const corrected = { ...recipe, ...changes };
  if (wasOwnVersion && !isLayoutWrittenByPerson(corrected)) {
    return refuse(422, `${recipe.title} could not be changed here. Change it with Edit.`);
  }
  const fixedAt = now().toISOString();
  const id = `${recipe.id.slice(0, 80)}_${Date.parse(fixedAt).toString(36)}`;
  const stored = {
    familyId,
    recipeId: recipe.id,
    title: recipe.title?.trim() || "Untitled recipe",
    fixedAt,
    fixedBy: uid,
    items,
    notInFormatted,
    before: JSON.stringify(orNull(recipe, fields)),
    after: JSON.stringify(orNull(changes, fields))
  };
  try {
    await db.updateDocumentIfUnchanged(
      "recipes",
      recipe.id,
      { ...changes, updatedAt: fixedAt },
      found.updateTime,
      [{ collection: FIXES, id, data: { ...stored } }]
    );
  } catch (err) {
    if (err instanceof FirestoreVersionConflictError) return ok({ status: "changed" });
    throw err;
  }
  if (recipe.familyId) {
    await updateIndexEntryNonFatal(db, familyId, recipe.id, { ...corrected, updatedAt: fixedAt }, fixedAt);
  }
  return ok({ status: "fixed", fix: viewFix({ ...stored, id }) });
}
async function undoFix(context, id) {
  const { db, familyId, now = () => /* @__PURE__ */ new Date() } = context;
  const fix = await db.getDocument(FIXES, id);
  if (!fix || fix.familyId !== familyId || fix.undoneAt) return refuse(404, "There is nothing to undo here.");
  const found = await readOurs(context, fix.recipeId);
  if (!found) return refuse(404, "This recipe is gone.");
  const before = JSON.parse(fix.before);
  const fields = Object.keys(before).filter((field) => CORRECTED_FIELDS.includes(field));
  const isAsWeLeftIt = isSameData(orNull(found.data, fields), JSON.parse(fix.after));
  const changedSince = `${fix.title} was changed after this, so it can’t be undone here. Change it with Edit.`;
  if (!isAsWeLeftIt) return refuse(409, changedSince);
  const undoneAt = now().toISOString();
  try {
    await db.updateDocumentIfUnchanged(
      "recipes",
      fix.recipeId,
      { ...Object.fromEntries(fields.map((field) => [field, before[field]])), updatedAt: undoneAt },
      found.updateTime,
      [{ collection: FIXES, id, data: { ...withoutId(fix), undoneAt } }]
    );
  } catch (err) {
    if (err instanceof FirestoreVersionConflictError) return refuse(409, changedSince);
    throw err;
  }
  if (found.data.familyId) {
    const restored = { ...found.data, ...before, updatedAt: undoneAt };
    await updateIndexEntryNonFatal(db, familyId, fix.recipeId, restored, undoneAt);
  }
  return ok({ undone: true });
}
function withoutId(fix) {
  const copy = { ...fix };
  delete copy.id;
  return copy;
}
function isSameData(a, b) {
  const sorted = (value) => {
    if (Array.isArray(value)) return value.map(sorted);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.entries(value).filter(([, entry]) => entry !== void 0).sort(([x], [y]) => x < y ? -1 : 1).map(([key, entry]) => [key, sorted(entry)])
    );
  };
  return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
}
export {
  checkWithWebPage as a,
  isChoice as b,
  checkRecipes as c,
  readInlinePhoto as d,
  fixRecipe as f,
  isId as i,
  readPhotos as r,
  saveAnswer as s,
  undoFix as u,
  viewOverview as v
};
