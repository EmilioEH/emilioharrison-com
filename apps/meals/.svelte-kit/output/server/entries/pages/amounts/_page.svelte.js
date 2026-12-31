import { l as ssr_context, d as derived, e as escape_html, i as attr_class, a as attr, c as stringify, g as ensure_array_like, m as attr_style, h as head, k as clsx } from "../../../chunks/root.js";
import { b as base } from "../../../chunks/server.js";
import "../../../chunks/url.js";
import "@sveltejs/kit/internal/server";
import { S as SvelteSet } from "../../../chunks/index-server.js";
import { C as CHECK_AT_ONCE, e as expectedCost, i as inCents } from "../../../chunks/reading-cost.js";
import { S as Segmented } from "../../../chunks/Segmented.js";
import { D as Dialog } from "../../../chunks/Dialog.js";
import { T as TopBar } from "../../../chunks/TopBar.js";
function onDestroy(fn) {
  /** @type {SSRContext} */
  ssr_context.r.on_destroy(fn);
}
const URL$1 = `${base}/api/amounts`;
const AT_ONCE = 3;
const TRIES = 3;
const message = (err) => err instanceof Error && err.message ? err.message : "That did not work. Please try again.";
async function call(body) {
  const response = await fetch(URL$1, body ? {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  } : void 0);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? "");
  return data;
}
async function each(items, work) {
  const queue = [...items];
  const worker = async () => {
    for (let next = queue.shift(); next !== void 0; next = queue.shift()) await work(next);
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}
const isAgainst = (choice, photo) => choice === "leave" && (photo?.says === "was" || photo?.says === "other") || choice === "fix" && (photo?.says === "now" || photo?.says === "other");
function createAmountCheck(pauseMs = 1500) {
  let phase = "opening";
  let error = null;
  let titles = [];
  let answers = {};
  let fixes = [];
  let checked = {};
  let looked = 0;
  let web = { done: 0, total: 0, unread: 0 };
  let fixing = null;
  let notes = [];
  let lastFixed = [];
  let isSkipping = false;
  let isStopped = false;
  const readFromWeb = new SvelteSet();
  const closedWebPages = new SvelteSet();
  let readings = {};
  let spentUsd = 0;
  let reading = null;
  let readingProblem = null;
  const recipes = derived(() => Object.values(checked));
  const rows = derived(() => [...recipes()].sort((a, b) => a.title.localeCompare(b.title)).flatMap((recipe) => recipe.findings.map((finding) => {
    const [choice, photo] = [answers[finding.key], readings[finding.key]];
    return {
      ...finding,
      recipe,
      choice,
      photo,
      isAgainstPhoto: isAgainst(choice, photo),
      hasNoSource: recipe.photos.length === 0 && (!recipe.sourceUrl || closedWebPages.has(recipe.id))
    };
  })));
  const missing = derived(() => titles.length - recipes().length);
  const counts = derived(() => ({
    all: titles.length,
    checked: recipes().length,
    newer: recipes().filter((recipe) => recipe.isNewer).length,
    right: recipes().reduce((sum, recipe) => sum + recipe.right, 0),
    rare: recipes().reduce((sum, recipe) => sum + recipe.rare, 0),
    unread: recipes().flatMap(({ id, title, unread }) => unread.map((line) => ({ id, title, line })))
  }));
  const readable = derived(() => recipes().filter(({ photos }) => photos.length > 0).map(({ id, photos, findings }) => ({
    id,
    photos: photos.length,
    keys: findings.map(({ key }) => key).filter((key) => !readings[key])
  })).filter(({ keys }) => keys.length > 0));
  const toRead = derived(() => ({
    amounts: readable().reduce((sum, { keys }) => sum + keys.length, 0),
    photos: readable().reduce((sum, { photos }) => sum + photos, 0),
    usd: expectedCost(readable().length, readable().reduce((sum, { photos }) => sum + photos, 0))
  }));
  const take = (recipe) => void (checked[recipe.id] = recipe);
  async function checkChunk(ids) {
    for (let attempt = 1; attempt <= TRIES && !isStopped; attempt++) {
      try {
        const found = await call({ action: "check", ids });
        found.recipes.forEach(take);
        const gone = ids.filter((id) => !found.recipes.some((recipe) => recipe.id === id));
        if (gone.length > 0) titles = titles.filter(({ id }) => !gone.includes(id));
        break;
      } catch {
        if (attempt < TRIES) await new Promise((resolve) => setTimeout(resolve, pauseMs * attempt));
      }
    }
    looked += ids.length;
  }
  async function askWebPages() {
    const open = recipes().filter((recipe) => recipe.findings.some((finding) => finding.askWeb));
    if (open.length === 0) return;
    phase = "web";
    web = { done: 0, total: open.length, unread: 0 };
    await each(open, async ({ id }) => {
      if (isSkipping || isStopped) return;
      if (!await askWebPage(id)) web.unread++;
      web.done++;
    });
  }
  async function askWebPage(id) {
    try {
      const { recipe, isRead } = await call({ action: "web", id });
      if (isRead) {
        take(recipe);
        readFromWeb.add(id);
        closedWebPages.delete(id);
      } else closedWebPages.add(id);
      return isRead;
    } catch {
      closedWebPages.add(id);
      return false;
    }
  }
  async function checkAgain(id) {
    await checkChunk([id]);
    if (readFromWeb.has(id)) await askWebPage(id);
  }
  async function load() {
    error = null;
    phase = "opening";
    try {
      const overview = await call();
      ({ recipes: titles, answers, fixes, readings, spentUsd } = overview);
    } catch (err) {
      error = message(err);
      phase = "failed";
      return;
    }
    await checkMissing();
  }
  async function checkMissing() {
    phase = "checking";
    looked = recipes().length;
    const ids = titles.map(({ id }) => id).filter((id) => !checked[id]);
    const chunks = Array.from({ length: Math.ceil(ids.length / CHECK_AT_ONCE) }, (_, i) => ids.slice(i * CHECK_AT_ONCE, (i + 1) * CHECK_AT_ONCE));
    await each(chunks, checkChunk);
    if (!isStopped) await askWebPages();
    phase = "ready";
  }
  async function choose(keys, choice) {
    const before = keys.map((key) => [key, answers[key]]);
    const set = (key, value) => {
      if (value) answers[key] = value;
      else delete answers[key];
    };
    keys.forEach((key) => set(key, choice));
    error = null;
    try {
      await call({ action: "answer", keys, choice });
    } catch (err) {
      before.forEach(([key, value]) => set(key, value));
      error = message(err);
    }
  }
  async function readPhotos() {
    if (reading) return;
    const queue = [...readable()];
    reading = { done: 0, total: queue.length };
    readingProblem = null;
    await each(queue, async ({ id, keys }) => {
      if (isStopped || readingProblem === "limit") return;
      try {
        const result = await call({ action: "read", id, keys });
        Object.assign(readings, result.readings);
        spentUsd = Math.max(spentUsd, result.spentUsd);
        if (result.status === "limit") readingProblem = "limit";
        else if (result.status === "failed") readingProblem ??= "failed";
        else if (result.status === "changed") await checkAgain(id);
      } catch {
        readingProblem ??= "failed";
      }
      if (reading) reading.done++;
    });
    reading = null;
  }
  async function fix() {
    const chosen = recipes().map(({ id }) => ({
      id,
      keys: rows().filter((row) => row.recipeId === id && row.choice === "fix").map(({ key }) => key)
    })).filter(({ keys }) => keys.length > 0);
    fixing = { done: 0, total: chosen.length };
    notes = [];
    lastFixed = [];
    error = null;
    for (const { id, keys } of chosen) {
      const { title, version } = checked[id];
      try {
        const result = await call({ action: "fix", id, version, keys });
        if (result.status === "fixed") {
          lastFixed.push(result.fix);
          fixes = [result.fix, ...fixes];
        } else {
          notes.push(`${title} was changed since the check, so nothing was written there. It has been checked again.`);
        }
      } catch (err) {
        notes.push(`${title} was not changed. ${message(err)}`);
      }
      await checkAgain(id);
      fixing.done++;
    }
    fixing = null;
  }
  async function undo(id) {
    error = null;
    const recipeId = fixes.find((entry) => entry.id === id)?.recipeId;
    try {
      await call({ action: "undo", id });
      fixes = fixes.filter((entry) => entry.id !== id);
      lastFixed = lastFixed.filter((entry) => entry.id !== id);
      if (!recipeId) return;
      await checkAgain(recipeId);
      const again = rows().filter((row) => row.recipeId === recipeId && row.choice === "fix").map(({ key }) => key);
      if (again.length > 0) await choose(again, null);
    } catch (err) {
      error = message(err);
    }
  }
  return {
    get phase() {
      return phase;
    },
    get error() {
      return error;
    },
    get rows() {
      return rows();
    },
    get fixes() {
      return fixes;
    },
    get lastFixed() {
      return lastFixed;
    },
    get notes() {
      return notes;
    },
    get counts() {
      return counts();
    },
    get missing() {
      return missing();
    },
    get looked() {
      return Math.min(looked, titles.length);
    },
    get web() {
      return web;
    },
    get fixing() {
      return fixing;
    },
    get toRead() {
      return toRead();
    },
    get reading() {
      return reading;
    },
    get readingProblem() {
      return readingProblem;
    },
    get spentUsd() {
      return spentUsd;
    },
    load,
    checkMissing,
    choose,
    fix,
    readPhotos,
    undo,
    skipWeb: () => void (isSkipping = true),
    stop: () => void (isStopped = true)
  };
}
const CHOICES = [
  { value: "fix", label: "Put right" },
  { value: "leave", label: "Leave it" },
  { value: "unsure", label: "Not sure" }
];
const quoted = (lines) => lines.map((line) => `“${line}”`).join(" and ");
function photoText({ says, lines, second }) {
  if (says === "was") return `Its photo says ${quoted(lines)}, so the number was lost.`;
  if (says === "now") return `Its photo says ${quoted(lines)}, so the saved amount is right.`;
  if (says === "other") return `Its photo says ${quoted(lines)}. That is neither of the two.`;
  if (says === "missing") return "The AI didn’t find this ingredient on the photo.";
  if (lines.length === 0) return "The AI couldn’t make out this line on the photo.";
  return second?.length ? `Two readings of the photo differ: ${quoted(lines)}, or ${quoted(second)}. Look for yourself.` : `Only one of two readings found it on the photo: ${quoted(lines)}. Look for yourself.`;
}
const count = (n, one, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
function AmountCard($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { row, onchoose } = $$props;
    const isLong = derived(() => row.was.length > 12);
    $$renderer2.push(`<li class="border-b border-gold py-4"><p class="break-words text-[16px] leading-snug text-muted">${escape_html(row.recipe.title)}</p> <h3 class="break-words font-sans text-[20px] font-bold leading-snug tracking-normal">${escape_html(row.food)}</h3> <dl${attr_class(`mt-2 grid ${isLong() ? "gap-1.5" : "grid-cols-[auto_1fr] gap-x-8"}`)}><div><dt class="text-[15px] leading-snug text-muted">Now</dt> <dd${attr_class(`amount break-words ${isLong() ? "text-[18px]" : "text-[25px]"}`, "svelte-h3ozjs")}>${escape_html(row.now)}</dd></div> <div><dt class="text-[15px] leading-snug text-muted">Put right</dt> <dd${attr_class(`amount break-words ${isLong() ? "text-[18px]" : "text-[25px]"}`, "svelte-h3ozjs")}>${escape_html(row.was)}</dd></div></dl> `);
    if (row.recipe.photos.length > 0) {
      $$renderer2.push(`<!--[0--><button type="button" class="photo svelte-h3ozjs"${attr("aria-label", `Photo of ${stringify(row.recipe.title)}, make it bigger`)}><img${attr("src", row.recipe.photos[0])} alt="" loading="lazy" class="svelte-h3ozjs"/> <span>${escape_html(row.recipe.photos.length > 1 ? `See its ${row.recipe.photos.length} photos` : "See its photo")}</span></button>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    if (row.photo) {
      $$renderer2.push(`<!--[0--><p class="mt-3 break-words text-[17px] font-semibold leading-snug text-heading">${escape_html(photoText(row.photo))}</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    if (row.isAgainstPhoto) {
      $$renderer2.push(`<!--[0--><p class="alert-box mt-2">You chose “${escape_html(CHOICES.find(({ value }) => value === row.choice)?.label)}”, but the photo shows something else.
      ${escape_html(row.photo?.says === "other" ? "Change the amount with Edit on the recipe." : "Your answer stays until you change it.")}</p>`);
    } else if (row.photo?.says === "other") {
      $$renderer2.push(`<!--[1--><p class="mt-1 text-[16px] leading-snug">Change the amount with Edit on the recipe.</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    if (row.reasons.length > 0) {
      $$renderer2.push(`<!--[0--><ul class="mt-2 space-y-1 text-[16px] leading-snug"><!--[-->`);
      const each_array = ensure_array_like(row.reasons);
      for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
        let reason = each_array[$$index];
        $$renderer2.push(`<li class="break-words">${escape_html(reason)}</li>`);
      }
      $$renderer2.push(`<!--]--></ul>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> <div class="mt-3 min-[680px]:max-w-md">`);
    Segmented($$renderer2, {
      label: `${stringify(row.food)}, ${stringify(row.recipe.title)}`,
      options: CHOICES,
      value: row.choice ?? null,
      onchoose
    });
    $$renderer2.push(`<!----></div> <div class="mt-1 flex flex-wrap gap-x-5"><a class="text-link"${attr("href", `${stringify(base)}/recipes/${stringify(row.recipeId)}`)} target="_blank">Open the recipe</a> `);
    if (row.recipe.sourceUrl) {
      $$renderer2.push(`<!--[0--><a class="text-link"${attr("href", row.recipe.sourceUrl)} target="_blank" rel="noopener noreferrer">Its web page</a>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div> `);
    if (row.hasNoSource) {
      $$renderer2.push(`<!--[0--><p class="mt-1 text-[16px] leading-snug text-muted">${escape_html(row.recipe.sourceUrl ? "It has no photo, and its web page can’t be read from here." : "It has no photo and no web page to look at.")}</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></li>`);
  });
}
function PhotoDownload($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { rows } = $$props;
    let ready = null;
    const recipes = derived(() => [
      ...new Map(rows.map(({ recipe }) => [recipe.id, recipe])).values()
    ]);
    const photos = derived(() => recipes().reduce((sum, recipe) => sum + recipe.photos.length, 0));
    const without = derived(() => recipes().filter((recipe) => recipe.photos.length === 0).length);
    const letGo = () => ready?.files.forEach(({ url }) => URL.revokeObjectURL(url));
    onDestroy(letGo);
    $$renderer2.push(`<section aria-labelledby="download" class="mt-6 rounded-2xl border-[1.5px] border-edge bg-card p-4"><h2 id="download" class="text-[24px] font-semibold leading-tight">Send the photos to Claude</h2> <p class="mt-2 text-[17px] leading-snug">This saves the ${escape_html(count(photos(), "page photo"))} of ${escape_html(count(recipes().length - without(), "recipe"))} and a list of the
    ${escape_html(count(rows.length, "amount"))} as one file. Then send that file to Claude in your chat.</p> `);
    {
      $$renderer2.push(`<!--[-1--><button type="button"${attr_class(`${"btn-main"} mt-3 w-full min-[680px]:w-auto`)}>${escape_html("Download the photos")}</button>`);
    }
    $$renderer2.push(`<!--]--> `);
    {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> <p class="mt-2 text-[16px] leading-snug text-muted">It’s free and changes no recipe. `);
    if (without() > 0) {
      $$renderer2.push(`<!--[0-->${escape_html(count(without(), "recipe has", "recipes have"))} no page photo. The list has ${escape_html(without() === 1 ? "its" : "their")} web page, if there is one.`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></p></section>`);
  });
}
function PhotoViewer($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { row, onclose } = $$props;
    const SIZES = [100, 180, 300];
    let size = 0;
    {
      let footer = function($$renderer3) {
        $$renderer3.push(`<div class="grid grid-cols-2 gap-3"><button type="button" class="btn-second"${attr("disabled", size === 0, true)}>Smaller</button> <button type="button" class="btn-second"${attr("disabled", size === SIZES.length - 1, true)}>Bigger</button></div>`);
      };
      Dialog($$renderer2, {
        open: row !== null,
        title: row?.food ?? "",
        onclose,
        footer,
        children: ($$renderer3) => {
          if (row) {
            $$renderer3.push(`<!--[0--><p class="mb-3 text-[16px] leading-snug text-muted">${escape_html(row.recipe.title)}. Saved now: ${escape_html(row.now)}. With the number back: ${escape_html(row.was)}.</p> <div class="overflow-auto overscroll-contain rounded-lg border border-gold"><!--[-->`);
            const each_array = ensure_array_like(row.recipe.photos);
            for (let i = 0, $$length = each_array.length; i < $$length; i++) {
              let photo = each_array[i];
              $$renderer3.push(`<img${attr("src", photo)}${attr("alt", `Page ${stringify(i + 1)} of ${stringify(row.recipe.title)}`)} class="block max-w-none"${attr_style("", { width: `${stringify(SIZES[size])}%` })}/>`);
            }
            $$renderer3.push(`<!--]--></div>`);
          } else {
            $$renderer3.push("<!--[-1-->");
          }
          $$renderer3.push(`<!--]-->`);
        },
        $$slots: { footer: true, default: true }
      });
    }
  });
}
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const check = createAmountCheck();
    const isWorking = derived(() => ["opening", "checking", "web"].includes(check.phase));
    const settled = (row) => ["was", "now", "other"].includes(row.photo?.says ?? "");
    const of = (level) => check.rows.filter((row) => row.level === level && !settled(row));
    const shown = (says) => check.rows.filter((row) => row.photo?.says === says);
    const sure = derived(() => [...shown("was"), ...of("sure")]);
    const other = derived(() => shown("other"));
    const right = derived(() => shown("now"));
    const against = derived(() => check.rows.filter((row) => row.isAgainstPhoto).length);
    const noSource = derived(() => check.rows.filter((row) => row.hasNoSource).length);
    const likely = derived(() => of("likely"));
    const unclear = derived(() => of("unclear").filter((row) => !row.fits));
    const fits = derived(() => of("unclear").filter((row) => row.fits));
    const chosen = derived(() => check.rows.filter((row) => row.choice === "fix"));
    const chosenRecipes = derived(() => new Set(chosen().map((row) => row.recipeId)).size);
    const open = derived(() => [...sure(), ...likely()].filter((row) => !row.choice).length);
    const unanswered = derived(() => sure().filter((row) => !row.choice));
    const summary = derived(() => [
      check.missing === 0 ? `All ${count(check.counts.all, "recipe")} were checked.` : `${check.counts.checked} of ${check.counts.all} recipes were checked.`,
      check.counts.right > 0 ? `${count(check.counts.right, "other amount")} could have been hit too, and ${check.counts.right === 1 ? "looks" : "look"} right.` : "",
      check.counts.rare > 0 ? `${count(check.counts.rare, "more amount")} could only have been something like 2⅔ or 3¾. Recipes hardly ever use those, so they aren’t listed.` : ""
    ].filter(Boolean).join(" "));
    let viewed = null;
    let isReviewing = false;
    let undoing = null;
    function cards($$renderer3, rows) {
      $$renderer3.push(`<ul class="border-t border-gold"><!--[-->`);
      const each_array = ensure_array_like(rows);
      for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
        let row = each_array[$$index];
        AmountCard($$renderer3, {
          row,
          onchoose: (choice) => void check.choose([row.key], choice)
        });
      }
      $$renderer3.push(`<!--]--></ul>`);
    }
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      head("ueo7de", $$renderer3, ($$renderer4) => {
        $$renderer4.title(($$renderer5) => {
          $$renderer5.push(`<title>Check amounts · Our Table</title>`);
        });
      });
      {
        let left = function($$renderer4) {
          $$renderer4.push(`<a${attr("href", `${stringify(base)}/`)}>Close</a>`);
        };
        TopBar($$renderer3, { title: "Check amounts", left });
      }
      $$renderer3.push(`<!----> <main${attr_class(`mx-auto max-w-3xl px-4 pt-5 sm:px-6 ${check.phase === "ready" && check.rows.length > 0 ? "pb-40" : "pb-12"}`)}>`);
      if (check.error) {
        $$renderer3.push(`<!--[0--><p role="alert" class="alert-box mb-5">${escape_html(check.error)}</p>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (check.phase === "failed") {
        $$renderer3.push(`<!--[0--><button type="button" class="btn-second">Try again</button>`);
      } else if (isWorking()) {
        $$renderer3.push(`<!--[1--><h1 class="text-[31px] font-semibold leading-[1.1]">Looking for lost numbers</h1> <p role="status" class="mt-3 text-[18px] leading-snug">`);
        if (check.phase === "opening") {
          $$renderer3.push(`<!--[0-->Opening your recipes…`);
        } else if (check.phase === "checking") {
          $$renderer3.push(`<!--[1-->${escape_html(check.looked)} of ${escape_html(check.counts.all)} recipes checked.`);
        } else {
          $$renderer3.push(`<!--[-1-->Reading the web pages of the recipes that are hard to tell: ${escape_html(check.web.done)} of ${escape_html(check.web.total)}.`);
        }
        $$renderer3.push(`<!--]--></p> <p class="mt-2 text-[16px] leading-snug text-muted">Keep this page open. This only looks, it changes nothing.</p> `);
        if (check.phase === "web") {
          $$renderer3.push(`<!--[0--><button type="button" class="btn-second mt-5">Show the list now</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]-->`);
      } else {
        $$renderer3.push("<!--[-1-->");
        if (check.lastFixed.length > 0 || check.notes.length > 0) {
          $$renderer3.push(`<!--[0--><section role="status" aria-label="What changed" class="mb-6 rounded-2xl border-[1.5px] border-select bg-card p-4 text-[17px] leading-snug">`);
          if (check.lastFixed.length > 0) {
            $$renderer3.push(`<!--[0--><p class="text-[20px] font-bold text-heading">${escape_html(count(check.lastFixed.reduce((sum, { items }) => sum + items.length, 0), "amount is", "amounts are"))} right again</p> <p class="mt-1">Both apps show the change. Our Table updates its shopping list when you open Shop. If you
            made a list in Chefboard with one of these recipes, make that list again.</p>`);
          } else {
            $$renderer3.push("<!--[-1-->");
          }
          $$renderer3.push(`<!--]--> <!--[-->`);
          const each_array_1 = ensure_array_like(check.lastFixed.filter(({ notInFormatted }) => notInFormatted.length > 0));
          for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
            let { id, title, notInFormatted } = each_array_1[$$index_1];
            $$renderer3.push(`<p class="mt-2"><strong>${escape_html(title)}:</strong> the formatted recipe in Our Table lists ${escape_html(notInFormatted.join(" and "))}
            in another way, so look at it there.</p>`);
          }
          $$renderer3.push(`<!--]--> <!--[-->`);
          const each_array_2 = ensure_array_like(check.notes);
          for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
            let note = each_array_2[$$index_2];
            $$renderer3.push(`<p class="mt-2">${escape_html(note)}</p>`);
          }
          $$renderer3.push(`<!--]--></section>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> <h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">${escape_html(check.rows.length > 0 ? "Did these lose a number?" : check.missing > 0 ? "Not finished yet" : "No lost numbers left")}</h1> `);
        if (check.rows.length > 0) {
          $$renderer3.push(`<!--[0--><p class="mt-3 text-[18px] leading-snug">A clean-up on July 26 could drop the first number of an amount, so 1½ became ½. Choose for
        each one. Your recipes stay as they are until you press the button at the end.</p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> <p class="mt-2 text-[16px] leading-snug text-muted">${escape_html(summary())}</p> `);
        if (check.missing > 0) {
          $$renderer3.push(`<!--[0--><div class="alert-box mt-3"><p>${escape_html(count(check.missing, "recipe"))} could not be checked, so this list may miss some.</p> <button type="button" class="text-link">Check the rest</button></div>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (check.web.unread > 0) {
          $$renderer3.push(`<!--[0--><p class="mt-2 text-[16px] leading-snug text-muted">${escape_html(count(check.web.unread, "web page"))} could not be read, so nothing from there is used.</p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (check.rows.length > 0) {
          $$renderer3.push("<!--[0-->");
          PhotoDownload($$renderer3, {
            rows: check.rows,
            unread: check.counts.unread
          });
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (check.reading || check.toRead.amounts > 0 || check.spentUsd > 0) {
          $$renderer3.push(`<!--[0--><section aria-labelledby="photos" class="mt-6 rounded-2xl border-[1.5px] border-edge bg-card p-4"><h2 id="photos" class="text-[24px] font-semibold leading-tight">Check with the photos</h2> `);
          if (check.reading) {
            $$renderer3.push(`<!--[0--><p role="status" class="mt-2 text-[17px] leading-snug">Reading the photos: ${escape_html(check.reading.done)} of ${escape_html(count(check.reading.total, "recipe"))} done. Keep this page open.</p>`);
          } else {
            $$renderer3.push("<!--[-1-->");
            if (check.toRead.amounts > 0) {
              $$renderer3.push(`<!--[0--><p class="mt-2 text-[17px] leading-snug">Google’s AI can read ${escape_html(count(check.toRead.amounts, "amount"))} from the photos of the printed pages. It isn’t
              told which amount is in doubt, and two different models have to agree. It changes no recipe.</p> <button type="button" class="btn-second mt-3">Read ${escape_html(count(check.toRead.photos, "photo"))}, about ${escape_html(inCents(check.toRead.usd))}</button> <p class="mt-2 text-[16px] leading-snug text-muted">It stops at $1.${escape_html(check.spentUsd > 0 ? ` Spent so far: about ${inCents(check.spentUsd)}.` : "")}</p>`);
            } else {
              $$renderer3.push(`<!--[-1--><p class="mt-2 text-[17px] leading-snug">All photos are read. That cost about ${escape_html(inCents(check.spentUsd))}.</p>`);
            }
            $$renderer3.push(`<!--]--> `);
            if (check.readingProblem) {
              $$renderer3.push(`<!--[0--><p role="alert" class="alert-box mt-3">${escape_html(check.readingProblem === "limit" ? "The $1 for reading photos is used up, so the rest is for you to look at." : "Some photos could not be read. Nothing is lost, you can press the button again.")}</p>`);
            } else {
              $$renderer3.push("<!--[-1-->");
            }
            $$renderer3.push(`<!--]--> `);
            if (against() > 0) {
              $$renderer3.push(`<!--[0--><p role="status" class="alert-box mt-3">${escape_html(against() === 1 ? "One of your answers is" : `${against()} of your answers are`)} not what the photo shows.
              ${escape_html(against() === 1 ? "It is" : "They are")} marked below.</p>`);
            } else {
              $$renderer3.push("<!--[-1-->");
            }
            $$renderer3.push(`<!--]-->`);
          }
          $$renderer3.push(`<!--]--> `);
          if (noSource() > 0) {
            $$renderer3.push(`<!--[0--><p class="mt-2 text-[16px] leading-snug text-muted">${escape_html(count(noSource(), "amount has", "amounts have"))} no photo and no web page to check with.</p>`);
          } else {
            $$renderer3.push("<!--[-1-->");
          }
          $$renderer3.push(`<!--]--></section>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (sure().length > 0) {
          $$renderer3.push(`<!--[0--><section aria-labelledby="sure" class="mt-7"><h2 id="sure" class="text-[26px] font-semibold leading-tight">These lost a number (${escape_html(sure().length)})</h2> `);
          if (unanswered().length > 1) {
            $$renderer3.push(`<!--[0--><button type="button" class="btn-second my-3">Choose “Put right” for all ${escape_html(unanswered().length)}</button>`);
          } else {
            $$renderer3.push(`<!--[-1--><div class="mt-3"></div>`);
          }
          $$renderer3.push(`<!--]--> `);
          cards($$renderer3, sure());
          $$renderer3.push(`<!----></section>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (other().length > 0) {
          $$renderer3.push(`<!--[0--><section aria-labelledby="other" class="mt-8"><h2 id="other" class="mb-3 text-[26px] font-semibold leading-tight">The photo shows another amount (${escape_html(other().length)})</h2> `);
          cards($$renderer3, other());
          $$renderer3.push(`<!----></section>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (likely().length > 0) {
          $$renderer3.push(`<!--[0--><section aria-labelledby="likely" class="mt-8"><h2 id="likely" class="text-[26px] font-semibold leading-tight">These probably did (${escape_html(likely().length)})</h2> <p class="mb-3 mt-1 text-[16px] leading-snug text-muted">Something points to it, but nothing proves it.</p> `);
          cards($$renderer3, likely());
          $$renderer3.push(`<!----></section>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (unclear().length > 0) {
          $$renderer3.push(`<!--[0--><details class="mt-8 border-y border-gold"${attr("open", sure().length + likely().length === 0, true)}><summary class="min-h-[48px] cursor-pointer py-3 text-heading"><h2 class="inline text-[24px] font-semibold leading-tight">Can’t tell (${escape_html(unclear().length)})</h2></summary> <p class="mb-3 text-[16px] leading-snug text-muted">Nothing in these recipes settles it, and most are probably right. Look for the ones that seem too low.</p> `);
          cards($$renderer3, unclear());
          $$renderer3.push(`<!----></details>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (fits().length > 0) {
          $$renderer3.push(`<!--[0--><details class="mt-4 border-b border-gold"><summary class="min-h-[48px] cursor-pointer py-3 text-heading"><h2 class="inline text-[24px] font-semibold leading-tight">Probably right (${escape_html(fits().length)})</h2></summary> <p class="mb-3 text-[16px] leading-snug text-muted">Nothing proves these, but they are written the way a right amount is: “1/2 pound”, not “1/2 pounds”.</p> `);
          cards($$renderer3, fits());
          $$renderer3.push(`<!----></details>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (right().length > 0) {
          $$renderer3.push(`<!--[0--><details class="mt-4 border-b border-gold"><summary class="min-h-[48px] cursor-pointer py-3 text-heading"><h2 class="inline text-[24px] font-semibold leading-tight">Right on the photo (${escape_html(right().length)})</h2></summary> <p class="mb-3 text-[16px] leading-snug text-muted">The printed page has the amount that is saved.</p> `);
          cards($$renderer3, right());
          $$renderer3.push(`<!----></details>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (check.counts.unread.length > 0) {
          $$renderer3.push(`<!--[0--><details class="mt-4 border-b border-gold"><summary class="min-h-[48px] cursor-pointer py-3 text-heading"><h2 class="inline text-[24px] font-semibold leading-tight">Look at these yourself (${escape_html(check.counts.unread.length)})</h2></summary> <p class="mb-3 text-[16px] leading-snug text-muted">The app counts these as 1, because of how the fraction is written. Change them with Edit on the recipe.</p> <ul class="border-t border-gold"><!--[-->`);
          const each_array_3 = ensure_array_like(check.counts.unread);
          for (let i = 0, $$length = each_array_3.length; i < $$length; i++) {
            let { id, title, line } = each_array_3[i];
            $$renderer3.push(`<li class="border-b border-gold py-2 text-[17px] leading-snug"><a class="text-link"${attr("href", `${stringify(base)}/recipes/${stringify(id)}`)} target="_blank">${escape_html(title)}</a> <p class="break-words">${escape_html(line)}</p></li>`);
          }
          $$renderer3.push(`<!--]--></ul></details>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (check.fixes.length > 0) {
          $$renderer3.push(`<!--[0--><details class="mt-8 border-y border-gold"><summary class="min-h-[48px] cursor-pointer py-3 text-heading"><h2 class="inline text-[24px] font-semibold leading-tight">Put right already (${escape_html(check.fixes.reduce((sum, { items }) => sum + items.length, 0))})</h2></summary> <ul><!--[-->`);
          const each_array_4 = ensure_array_like(check.fixes);
          for (let $$index_5 = 0, $$length = each_array_4.length; $$index_5 < $$length; $$index_5++) {
            let entry = each_array_4[$$index_5];
            $$renderer3.push(`<li class="flex items-start gap-3 border-t border-gold py-3"><div class="min-w-0 flex-1 text-[16px] leading-snug"><p class="break-words font-bold text-heading">${escape_html(entry.title)}</p> <!--[-->`);
            const each_array_5 = ensure_array_like(entry.items);
            for (let i = 0, $$length2 = each_array_5.length; i < $$length2; i++) {
              let item = each_array_5[i];
              $$renderer3.push(`<p class="break-words">${escape_html(item.food)}: ${escape_html(item.now)} is now ${escape_html(item.was)}</p>`);
            }
            $$renderer3.push(`<!--]--></div> <button type="button" class="text-link shrink-0"${attr("aria-label", `Undo ${stringify(entry.title)}`)}${attr("disabled", undoing !== null, true)}>${escape_html(undoing === entry.id ? "Undoing…" : "Undo")}</button></li>`);
          }
          $$renderer3.push(`<!--]--></ul></details>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (check.rows.length > 0) {
          $$renderer3.push(`<!--[0--><button type="button" class="text-link mt-6">${escape_html("Copy this list for Claude")}</button> <p role="status"${attr_class(clsx("sr-only"))}>${escape_html("")}</p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]-->`);
      }
      $$renderer3.push(`<!--]--></main> `);
      PhotoViewer($$renderer3, { row: viewed, onclose: () => viewed = null });
      $$renderer3.push(`<!----> `);
      if (check.phase === "ready" && check.rows.length > 0) {
        $$renderer3.push(`<!--[0--><section aria-label="Your choices" class="foot pb-[calc(0.75rem+env(safe-area-inset-bottom))]"><div class="mx-auto max-w-xl"><p class="mb-2 text-center text-[16px] leading-snug text-muted">${escape_html(open() > 0 ? `${open()} of these still need your answer` : "You can still change your answers")}</p> <button type="button" class="btn-main w-full"${attr("disabled", chosen().length === 0, true)}>${escape_html(chosen().length === 0 ? "Nothing to put right yet" : `See ${chosen().length === 1 ? "the change" : `the ${chosen().length} changes`}`)}</button></div></section> `);
        {
          let footer = function($$renderer4) {
            $$renderer4.push(`<button type="button" class="btn-main w-full"${attr("disabled", check.fixing !== null || chosen().length === 0, true)}>${escape_html(check.fixing ? `Changing recipe ${Math.min(check.fixing.done + 1, check.fixing.total)} of ${check.fixing.total}…` : `Change ${count(chosen().length, "amount")}`)}</button>`);
          };
          Dialog($$renderer3, {
            title: "Your changes",
            closedBy: check.fixing ? "none" : "closerequest",
            get open() {
              return isReviewing;
            },
            set open($$value) {
              isReviewing = $$value;
              $$settled = false;
            },
            footer,
            children: ($$renderer4) => {
              $$renderer4.push(`<p class="text-[18px] leading-snug">This changes ${escape_html(count(chosen().length, "amount"))} in ${escape_html(count(chosenRecipes(), "recipe"))}, in Our Table and in Chefboard.
      The old amounts are kept, so you can undo it on this page.</p> <ul class="mt-4 border-t border-gold"><!--[-->`);
              const each_array_6 = ensure_array_like(chosen());
              for (let $$index_6 = 0, $$length = each_array_6.length; $$index_6 < $$length; $$index_6++) {
                let row = each_array_6[$$index_6];
                $$renderer4.push(`<li class="border-b border-gold py-3 leading-snug"><p class="break-words text-[16px] text-muted">${escape_html(row.recipe.title)}</p> <p class="break-words text-[18px]"><strong class="text-heading">${escape_html(row.food)}:</strong> ${escape_html(row.now)} becomes <strong class="text-heading">${escape_html(row.was)}</strong></p></li>`);
              }
              $$renderer4.push(`<!--]--></ul>`);
            },
            $$slots: { footer: true, default: true }
          });
        }
        $$renderer3.push(`<!---->`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]-->`);
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
  });
}
export {
  _page as default
};
