import { json } from "@sveltejs/kit";
import { n as normalizeUnit, w as withMeasuredIngredients, l as listStepIngredients, d as parseStepMarkup, e as formatQuantity, u as unitLabel, i as ingredientKey, p as parseIngredientLine, c as convert, g as ingredientFromLine } from "../../../../chunks/grocery-coverage.js";
import { i as isLayoutWrittenByPerson, u as updateIndexEntryNonFatal } from "../../../../chunks/normalize-recipe.js";
import { C as CHECK_AT_ONCE } from "../../../../chunks/types2.js";
import { F as FirestoreVersionConflictError, g as getFirebaseDb, r as resolveUserFamilyId } from "../../../../chunks/firebase-rest.js";
import { i as importRecipeFromUrl } from "../../../../chunks/url-importer.js";
import { g as gramsForIngredient, s as sanitizeHttpUrl, a as sanitizeImageUrl } from "../../../../chunks/recipe-view-model.js";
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
    if (index === suspect.index || !isSameFood(row.name, suspect.row.name)) return false;
    const measure = measureOf(row);
    return Boolean(measure && isSameAmount(measure, suspect.was));
  });
}
function fromLines(suspect, lines, rows) {
  const exact = lines.flatMap((line) => {
    if (same(line, suspect.saved)) return [{ says: "now", line }];
    return same(line, suspect.before) || same(asCleanedUp(line), suspect.saved) ? [{ says: "was", line }] : [];
  });
  if (exact.length > 0) return agreed(exact);
  if (isTakenByAnother(suspect, rows)) return null;
  return agreed(
    lines.flatMap((line) => {
      const { name, quantity, unit } = parseIngredientLine(line);
      if (quantity === void 0 || !isSameFood(name, suspect.row.name)) return [];
      const says = sideOf(suspect, { quantity, ...unit ? { unit } : {} });
      return says ? [{ says, line }] : [];
    })
  );
}
function fromShopping(suspect, recipe, rows) {
  const all = shoppingRows(recipe);
  const byLine = all.filter(
    ({ original }) => original && [suspect.saved, suspect.before].some((line) => same(line, original) || same(line, asCleanedUp(original)))
  );
  const isByLine = byLine.length > 0;
  if (!isByLine && isTakenByAnother(suspect, rows)) return null;
  const found = (isByLine ? byLine : all.filter(({ name }) => isSameFood(name, suspect.row.name))).flatMap(
    ({ original, measure }) => {
      const says = sideOf(suspect, measure) ?? (same(original, suspect.before) ? "was" : same(original, suspect.saved) ? "now" : null);
      return says ? [{ says }] : [];
    }
  );
  return agreed(found)?.says ?? null;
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
  return isTelling && !habit.alwaysSingular ? { from: "wording", says: "now", isProof: false, text: `It is written as “${number} ${word}”.` } : null;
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
      const grams = gramsForIngredient(suspect.row.name, measure.quantity, measure.unit);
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
      isProof: true,
      text: `The recipe’s own line says ${quote(suspect.saved)}, and the app read it as ${showAmount(suspect.now)}.`
    });
  }
  const copy = fromLines(suspect, copies, rows);
  if (copy) {
    found.push({
      from: "copy",
      says: copy.says,
      isProof: true,
      text: `An older copy of the recipe says ${quote(copy.line)}`
    });
  }
  const shopping = fromShopping(suspect, recipe, rows);
  if (shopping === "was" || shopping === "now" && suspect.row.original) {
    found.push({
      from: "shopping",
      says: shopping,
      isProof: true,
      text: `The shopping details saved with this recipe say ${showAmount(suspect[shopping])}.`
    });
  }
  const web = webLines && fromLines(suspect, webLines, rows);
  if (web) {
    found.push({ from: "web", says: web.says, isProof: true, text: `Its web page says ${quote(web.line)}` });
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
function correctLayout(layout, suspect, recipe) {
  const items = layout.ingredientGroups.flatMap((group) => group.items);
  const food = ingredientFromLine(suspect.before).name;
  const isFood = (item) => isSameFood(item.name, food) || isSameFood(item.name, suspect.row.name);
  const has = (item, measure) => {
    const own = measureOf(item);
    return Boolean(own && isSameAmount(own, measure));
  };
  const isLine = (item) => tidy(item.original).toLowerCase() === suspect.saved.toLowerCase();
  const isWrong = (item) => has(item, suspect.now) || isWholeLine(suspect) && measureOf(item)?.quantity === suspect.now.quantity;
  const wrong = items.filter((item) => (isLine(item) || isFood(item)) && isWrong(item));
  const alreadyRight = items.some((item) => isFood(item) && has(item, suspect.was));
  if (wrong.length === 0) return alreadyRight ? layout : null;
  const twins = (recipe.ingredients ?? []).filter(
    (row, index) => index < suspect.index && isSameFood(row.name, suspect.row.name) && has(row, suspect.now)
  ).length;
  const target = wrong.find(isLine) ?? wrong[Math.min(twins, wrong.length - 1)];
  const at = items.indexOf(target);
  let position = 0;
  const ingredientGroups = layout.ingredientGroups.map((group) => ({
    ...group,
    items: group.items.map((item) => position++ === at ? correctItem(item, suspect) : item)
  }));
  return { ...layout, ingredientGroups, stepPhases: correctSteps(layout, suspect, items, at, recipe) };
}
function correctSteps(layout, suspect, items, at, recipe) {
  if (suspect.kind !== "fraction" && suspect.kind !== "joined") return layout.stepPhases;
  const isInOwnSteps = parseStepMarkup(markStep((recipe.steps ?? []).join(" "))).some(
    (part) => part.type === "amount" && typeof part.quantity === "number" && isSameAmount({ quantity: part.quantity, unit: part.unit }, suspect.now)
  );
  if (isInOwnSteps) return layout.stepPhases;
  const steps = layout.stepPhases.flatMap((phase) => phase.steps);
  const uses = listStepIngredients(items, steps.map((step) => step.segments ?? []));
  let index = 0;
  return layout.stepPhases.map((phase) => ({
    ...phase,
    steps: phase.steps.map((step) => {
      const isUsed = uses[index++].uses.some(({ ingredient, mode }) => ingredient === at && mode === "all");
      const same2 = (step.segments ?? []).filter(
        (part) => part.type === "amount" && typeof part.quantity === "number" && isSameAmount({ quantity: part.quantity, unit: part.unit }, suspect.now)
      );
      if (!isUsed || same2.length !== 1) return step;
      return {
        ...step,
        segments: step.segments.map(
          (part) => part === same2[0] && part.type === "amount" ? { ...part, value: showAmount(suspect.was), quantity: suspect.was.quantity, unit: suspect.was.unit } : part
        )
      };
    })
  }));
}
function correctShopping(rows, suspect) {
  let isDone = false;
  return rows.map((row) => {
    const isLine = tidy(row.original).toLowerCase() === suspect.saved.toLowerCase();
    if (isDone || !isLine && !isSameFood(row.name, suspect.row.name)) return row;
    const measure = { quantity: Number(row.amount), unit: normalizeUnit(row.unit).id ?? void 0 };
    if (!(measure.quantity > 0) || !isSameAmount(measure, suspect.now)) return row;
    isDone = true;
    const amount = isWholeLine(suspect) ? suspect.was.quantity : Math.round(measure.quantity * suspect.was.quantity * 1e3 / suspect.now.quantity) / 1e3;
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
    const food = ingredientFromLine(suspect.before).name;
    next.ingredients = (next.ingredients ?? []).map(
      (row, index) => index === suspect.index ? correctItem(row, suspect) : row
    );
    if (next.cookingLayout?.ingredientGroups?.length) {
      const layout = correctLayout(next.cookingLayout, suspect, recipe);
      if (layout) next.cookingLayout = layout;
      else notInFormatted.push(food);
    }
    if (next.structuredIngredients) {
      next.structuredIngredients = correctShopping(next.structuredIngredients, suspect);
    }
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
const SIZE = /^(\d+)(?:\.\d+)?(\s*-\s*|\s+)(?:ounces?|oz|pounds?|lbs?|grams?|g|kg|ml|liters?|litres?|l|quarts?|inch(?:es)?)\b\.?\s*(.*)$/i;
const CONTAINER = /\b(cans?|jars?|packages?|packets?|pkgs?|bags?|box(?:es)?|bottles?|tins?|cartons?|containers?|tubes?|tubs?|blocks?|loa(?:f|ves)|bunch(?:es)?|envelopes?)\b/i;
const REWRITTEN = /^ing-\d+$/;
const savedLine = (row) => tidy(row.original) || writtenLine(row);
function measureIn(line) {
  const { quantity, unit } = parseIngredientLine(line);
  return quantity === void 0 ? null : { quantity, ...unit ? { unit } : {} };
}
function findSuspect(row, index, isOld) {
  const saved = savedLine(row);
  const now = measureOf(row);
  const read = measureIn(saved);
  if (!now || !read) return null;
  const base = { index, row, saved, now };
  if (JOINED.test(saved) && !Number.isInteger(read.quantity) && now.quantity === Math.floor(read.quantity)) {
    return { ...base, kind: "joined", before: saved, was: read, missing: 0 };
  }
  if (!isOld || !near(now.quantity, read.quantity)) return null;
  const [, top, bottom] = FRACTION.exec(saved) ?? [];
  const glyph = REWRITTEN.test(row.id ?? "") ? TOP[saved[0]] : void 0;
  const isFraction = top !== void 0 && Number(top) > 0 && Number(top) < Number(bottom);
  const size = SIZE.exec(saved);
  const missing = isFraction ? Number(top) : glyph ?? (size ? Number(saved[0]) : 0);
  if (!missing) return null;
  const before = `${missing} ${saved}`;
  const was = measureIn(before);
  if (!was || !glyph && asCleanedUp(before) !== saved) return null;
  if (isFraction || glyph) return { ...base, kind: "fraction", before, was, missing };
  return missing === 1 && now.quantity === 1 ? null : { ...base, kind: "size", before, was, missing };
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
      return { index, row, kind: "part", saved, before, now, was, missing: 0 };
    }
  }
  return null;
}
function sizeWithoutCount({ kind, saved, missing }) {
  if (kind !== "size") return null;
  const [, number, gap, rest] = SIZE.exec(saved);
  const container = CONTAINER.exec(rest.split(/[,(]/)[0])?.[1];
  if (!container && !gap.includes("-")) return null;
  const thing = container ?? rest.split(/[,(]/)[0].trim().split(" ").pop() ?? "";
  const isPlural = /[^s]s$/i.test(thing);
  if (missing === 1 ? number === "1" || !container || isPlural : !isPlural) return null;
  return {
    from: "size",
    says: "was",
    isProof: false,
    text: `${number} is the size. The number of ${container ? thing.toLowerCase().replace(/s?$/, "s") : "pieces"} in front of it is gone.`
  };
}
function judge(evidence) {
  const has = (says, isProof) => evidence.filter((entry) => entry.says === says && entry.isProof === isProof).length;
  const hintsFromSteps = evidence.some((entry) => entry.from === "step" && entry.says === "was");
  if (has("now", true)) return has("was", true) || hintsFromSteps ? "unclear" : "right";
  if (has("was", true)) return has("now", false) ? "likely" : "sure";
  if (has("was", false)) return has("now", false) ? "unclear" : has("was", false) > 1 ? "sure" : "likely";
  return has("now", false) ? "right" : "unclear";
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
  const photoUrl = sanitizeImageUrl(recipe.sourceImage);
  const view = {
    id: recipe.id,
    title: tidy(recipe.title) || "Untitled recipe",
    version,
    findings: [],
    right: 0,
    rare: 0,
    isNewer,
    ...sourceUrl ? { sourceUrl } : {},
    ...photoUrl ? { photoUrl } : {}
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
    const level = judge(entries);
    if (level === "right") return void view.right++;
    if (entries.length === 0 && suspect.kind === "size") return;
    if (entries.length === 0 && suspect.missing > 1) return void view.rare++;
    const isWholeLine2 = suspect.kind === "size" || suspect.kind === "part";
    const key = `${recipe.id}_${suspect.index}_${shortHash(suspect.saved)}`;
    suspects.set(key, suspect);
    const finding = {
      key,
      recipeId: recipe.id,
      food: parseIngredientLine(suspect.before).name || tidy(suspect.row.name),
      now: isWholeLine2 ? suspect.saved : showAmount(suspect.now),
      was: isWholeLine2 ? suspect.before : showAmount(suspect.was),
      level,
      reasons: entries.map(({ text }) => text),
      askWeb: level !== "sure" && Boolean(sourceUrl) && !webLines
    };
    view.findings.push(finding);
  });
  return { view, suspects };
}
const ANSWERS = "amount_answers";
const FIXES = "amount_fixes";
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
  const [byFamily, byMember, byNobody, answers, fixes] = await Promise.all([
    db.runQuery("recipes", { field: "familyId", op: "EQUAL", value: familyId }, select),
    db.runQuery("recipes", { field: "createdBy", op: "IN", value: members.slice(0, 30) }, select),
    db.runQuery("recipes", { field: "createdBy", op: "EQUAL", value: null }, select),
    db.getDocument(ANSWERS, familyId),
    db.runQuery(FIXES, { field: "familyId", op: "EQUAL", value: familyId })
  ]);
  const recipes = new Map(
    [...byFamily, ...byMember, ...byNobody].filter((recipe) => isOurs(recipe, familyId, members)).map((recipe) => [recipe.id, { id: recipe.id, title: recipe.title?.trim() || "Untitled recipe" }])
  );
  return ok({
    recipes: [...recipes.values()].sort((a, b) => a.title.localeCompare(b.title)),
    answers: answers?.answers ?? {},
    fixes: fixes.filter((fix) => !fix.undoneAt).map(viewFix).sort((a, b) => b.fixedAt.localeCompare(a.fixedAt))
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
async function saveAnswer({ db, familyId }, keys, choice) {
  await db.setDocument(
    ANSWERS,
    familyId,
    { answers: Object.fromEntries(keys.map((key) => [key, choice])) },
    true,
    { fieldPaths: keys.map((key) => `answers.\`${key}\``) }
  );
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
async function forFamily({ locals, platform }, work) {
  const session = locals.session;
  if (!session) return json({ error: "Unauthorized" }, { status: 401 });
  try {
    const db = getFirebaseDb(platform);
    const familyId = await resolveUserFamilyId(db, session.uid, platform);
    if (!familyId) return json({ error: "User does not belong to a household" }, { status: 403 });
    const { status, body } = await work({ db, familyId, uid: session.uid });
    return json(body, { status, headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("Amount check endpoint error:", err);
    return json({ error: "That did not work. Please try again." }, { status: 500 });
  }
}
const isKeys = (value) => Array.isArray(value) && value.length > 0 && value.length <= 500 && value.every(isKey);
const isKey = (value) => typeof value === "string" && /^[\w-]{1,160}$/.test(value);
const GET = (event) => forFamily(event, viewOverview);
const POST = (event) => forFamily(event, async (context) => {
  const body = await event.request.json().catch(() => null) ?? {};
  const { action, id, ids, keys, choice, version } = body;
  if (action === "check" && Array.isArray(ids) && ids.every(isId)) return checkRecipes(context, ids);
  if (action === "web" && isId(id)) return checkWithWebPage(context, id);
  if (action === "answer" && isKeys(keys) && isChoice(choice)) return saveAnswer(context, keys, choice);
  if (action === "fix" && isId(id) && isKeys(keys) && typeof version === "string") {
    return fixRecipe(context, { id, version, keys });
  }
  if (action === "undo" && isId(id)) return undoFix(context, id);
  return { status: 400, body: { error: "That request was not complete." } };
});
export {
  GET,
  POST
};
