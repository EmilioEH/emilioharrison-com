import { c as bind_props, a as attr, d as derived, e as escape_html, f as ensure_array_like, b as stringify, g as attr_class, h as head } from "../../chunks/root.js";
import { p as photos, S as SvelteSet } from "../../chunks/photos.svelte.js";
import { j as matchesProteinFilter, k as sortProteinOptions, o as canCheckDiet, q as matchDietaryExclusions } from "../../chunks/grocery-coverage.js";
import { w as weekTitle, S as ScreenBar, A as ArtCard, a as weekLabel, h as householdStore } from "../../chunks/week-label.js";
import "@sveltejs/kit/internal";
import "../../chunks/url.js";
import "../../chunks/utils.js";
import "@sveltejs/kit/internal/server";
import "../../chunks/exports.js";
import "../../chunks/state.svelte.js";
import "firebase/auth";
import "../../chunks/client.js";
import { D as Dialog, I as Icon } from "../../chunks/Dialog.js";
import { S as Segmented } from "../../chunks/Segmented.js";
import { D as DietNote } from "../../chunks/DietNote.js";
import { b as base } from "../../chunks/server.js";
import { f as formatMinutesLabel } from "../../chunks/recipe-view-model.js";
import { W as WeekSheet, s as shortDishNames } from "../../chunks/WeekSheet.js";
import { r as recipeIndexStore } from "../../chunks/recipe-index.svelte.js";
import { w as weeklyPlanStore } from "../../chunks/grocery-list.svelte.js";
function CaptureDialog($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { open = false } = $$props;
    const ways = [
      { value: "link", label: "From a link" },
      { value: "paste", label: "Paste it" },
      { value: "type", label: "Type it" }
    ];
    let way = "link";
    let moreOpen = false;
    let errorMessage = null;
    let urlInput = "";
    let textTitle = "";
    let textSourceLabel = "";
    let pastedText = "";
    let manualTitle = "";
    let manualIngredientsText = "";
    let manualStepsText = "";
    const ready = derived(() => way === "link" ? urlInput.trim() : way === "paste" ? pastedText.trim() : manualTitle.trim());
    function button($$renderer3) {
      $$renderer3.push(`<button type="submit" form="add-recipe" class="btn-main w-full"${attr("disabled", !ready(), true)}>`);
      if (way === "link") {
        $$renderer3.push(`<!--[0-->${escape_html("Get the recipe")}`);
      } else {
        $$renderer3.push(`<!--[-1-->${escape_html("Save the recipe")}`);
      }
      $$renderer3.push(`<!--]--></button>`);
    }
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      Dialog($$renderer3, {
        title: "Add a recipe",
        footer: button,
        get open() {
          return open;
        },
        set open($$value) {
          open = $$value;
          $$settled = false;
        },
        children: ($$renderer4) => {
          $$renderer4.push(`<form id="add-recipe" novalidate="" class="space-y-5">`);
          Segmented($$renderer4, {
            label: "How to add it",
            options: ways,
            value: way,
            onchoose: (next) => {
              way = next;
              errorMessage = null;
            }
          });
          $$renderer4.push(`<!----> `);
          if (errorMessage) {
            $$renderer4.push(`<!--[0--><p role="alert" class="alert-box">${escape_html(errorMessage)}</p>`);
          } else {
            $$renderer4.push("<!--[-1-->");
          }
          $$renderer4.push(`<!--]--> `);
          if (way === "link") {
            $$renderer4.push(`<!--[0--><div><label for="add-link" class="field-label">Web address of the recipe</label> <input id="add-link" type="url" inputmode="url" autocomplete="off"${attr("value", urlInput)} placeholder="https://" class="field"/> <p class="mt-2.5 text-[16px] leading-snug text-muted">It's saved right away, then put in your format. The original stays one tap away.</p></div>`);
          } else if (way === "paste") {
            $$renderer4.push(`<!--[1--><div><label for="add-text" class="field-label">The whole recipe</label> <textarea id="add-text" rows="9" placeholder="Paste the ingredients and the steps" class="field">`);
            const $$body = escape_html(pastedText);
            if ($$body) {
              $$renderer4.push(`${$$body}`);
            }
            $$renderer4.push(`</textarea> <p class="mt-2.5 text-[16px] leading-snug text-muted">Your words are kept as the original, and the recipe is put in your format.</p></div> <div><label for="add-text-name" class="field-label">Name</label> <input id="add-text-name" type="text" maxlength="300"${attr("value", textTitle)} placeholder="The first line, if you leave this empty" class="field"/></div> <div><label for="add-text-source" class="field-label">Where it's from</label> <input id="add-text-source" type="text" maxlength="200"${attr("value", textSourceLabel)} placeholder="Grandma's card" class="field"/></div>`);
          } else {
            $$renderer4.push(`<!--[-1--><div><label for="add-name" class="field-label">Name</label> <input id="add-name" type="text" maxlength="300"${attr("value", manualTitle)} class="field"/></div> <div><label for="add-ingredients" class="field-label">Ingredients, one on each line</label> <textarea id="add-ingredients" rows="5" placeholder="1 lb chicken thighs
1 yellow onion, sliced" class="field">`);
            const $$body_1 = escape_html(manualIngredientsText);
            if ($$body_1) {
              $$renderer4.push(`${$$body_1}`);
            }
            $$renderer4.push(`</textarea></div> <div><label for="add-steps" class="field-label">Steps, one on each line</label> <textarea id="add-steps" rows="5" placeholder="Warm 2 tbsp olive oil in a skillet.
Brown the chicken, about 5 minutes a side." class="field">`);
            const $$body_2 = escape_html(manualStepsText);
            if ($$body_2) {
              $$renderer4.push(`${$$body_2}`);
            }
            $$renderer4.push(`</textarea></div> <div class="border-t border-gold"><button type="button"${attr("aria-expanded", moreOpen)} class="flex min-h-[52px] w-full items-center justify-between text-left font-serif text-[21px] font-semibold text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge">Times and other details `);
            Icon($$renderer4, { name: "down", class: "h-5 w-5" });
            $$renderer4.push(`<!----></button> `);
            {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--></div>`);
          }
          $$renderer4.push(`<!--]--></form>`);
        },
        $$slots: { default: true }
      });
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
    bind_props($$props, { open });
  });
}
const QUICK_FILTERS = [
  { kind: "time", value: "20" },
  { kind: "main", value: "Chicken" },
  { kind: "main", value: "Fish" },
  { kind: "main", value: "Seafood" },
  { kind: "main", value: "Beef" },
  { kind: "main", value: "Vegetarian" },
  { kind: "tag", value: "Kid-Friendly" }
];
const TIME_LIMITS = ["20", "35", "60"];
const NO_PICKS = { search: "", filters: [], hideAvoided: false };
const filterId = (filter) => `${filter.kind}:${filter.value.toLowerCase()}`;
function filterLabel(filter) {
  if (filter.kind !== "time") return filter.value;
  return filter.value === "60" ? "1 hour or less" : `${filter.value} min or less`;
}
function isPicked(picks2, filter) {
  return picks2.filters.some((pick) => filterId(pick) === filterId(filter));
}
function hasPicks(picks2) {
  return picks2.search.trim() !== "" || picks2.filters.length > 0 || picks2.hideAvoided;
}
const sameWord = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
function fits(entry, filter) {
  switch (filter.kind) {
    case "time": {
      const minutes = entry.activeMinutes ?? entry.totalMinutes;
      return typeof minutes === "number" && minutes <= Number(filter.value);
    }
    case "main":
      return matchesProteinFilter(entry.protein, filter.value);
    case "tag":
      return entry.tags.some((tag) => sameWord(tag, filter.value));
    case "pan":
      return entry.equipment.some((pan) => sameWord(pan, filter.value));
  }
}
function matchesPicks(entry, picks2, isAvoided = () => false) {
  if (picks2.hideAvoided && isAvoided(entry)) return false;
  for (const kind of ["time", "main", "tag", "pan"]) {
    const wanted = picks2.filters.filter((filter) => filter.kind === kind);
    if (wanted.length === 0) continue;
    const matched = kind === "main" || kind === "pan" ? wanted.some((filter) => fits(entry, filter)) : wanted.every((filter) => fits(entry, filter));
    if (!matched) return false;
  }
  const search = picks2.search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (search.length === 0) return true;
  const text = [
    entry.title,
    entry.protein ?? "",
    ...entry.ingredientNames,
    ...entry.equipment,
    ...entry.tags
  ].join(" ").toLowerCase();
  return search.every((word) => text.includes(word));
}
function countForMain(entries, picks2, main, isAvoided) {
  const asked = {
    ...picks2,
    filters: [...picks2.filters.filter((filter) => filter.kind !== "main"), main]
  };
  return entries.filter((entry) => matchesPicks(entry, asked, isAvoided)).length;
}
function listFilters(entries) {
  const byUse = (kind, lists) => {
    const uses = /* @__PURE__ */ new Map();
    for (const value of lists.flat()) {
      const key = value.trim().toLowerCase();
      if (!key) continue;
      const seen = uses.get(key);
      if (seen) seen.count += 1;
      else uses.set(key, { value: value.trim(), count: 1 });
    }
    return [...uses.values()].sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)).map(({ value }) => ({ kind, value }));
  };
  return {
    main: sortProteinOptions(entries.map((entry) => entry.protein)).map((value) => ({
      kind: "main",
      value
    })),
    tag: byUse("tag", entries.map((entry) => entry.tags)),
    pan: byUse("pan", entries.map((entry) => entry.equipment))
  };
}
function quickRow(picks2, available) {
  const quick = QUICK_FILTERS.flatMap((filter) => {
    if (filter.kind === "time") return [filter];
    return available[filter.kind].filter((other) => filterId(other) === filterId(filter));
  });
  const row = /* @__PURE__ */ new Map();
  for (const filter of [...picks2.filters, ...quick, ...available.main]) {
    if (!row.has(filterId(filter))) row.set(filterId(filter), filter);
  }
  return [...row.values()];
}
function describeNoMatch(picks2) {
  const search = picks2.search.trim();
  const mains = picks2.filters.filter((filter) => filter.kind === "main");
  const time = picks2.filters.find((filter) => filter.kind === "time");
  const only = picks2.filters.length === mains.length + (time ? 1 : 0) && !picks2.hideAvoided;
  if (search) {
    return picks2.filters.length > 0 || picks2.hideAvoided ? `Nothing with “${search}” fits the filters you picked.` : `Nothing here has “${search}” in it.`;
  }
  if (!only || !time) return "Nothing fits all the filters you picked.";
  const names = mains.map((main) => main.value.toLowerCase());
  const what = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0];
  return `No ${what ? `${what} ` : ""}recipe takes ${time.value === "60" ? "an hour" : `${time.value} minutes`} or less.`;
}
function readPicks(raw) {
  try {
    const saved = JSON.parse(raw ?? "");
    const kinds = ["time", "main", "tag", "pan"];
    return {
      search: typeof saved.search === "string" ? saved.search : "",
      filters: (Array.isArray(saved.filters) ? saved.filters : []).filter((filter) => kinds.includes(filter?.kind) && typeof filter.value === "string").map(({ kind, value }) => ({ kind, value })),
      hideAvoided: saved.hideAvoided === true
    };
  } catch {
    return NO_PICKS;
  }
}
const KEY = "our-table:filters";
function load() {
  try {
    return readPicks(sessionStorage.getItem(KEY));
  } catch {
    return NO_PICKS;
  }
}
let picks = load();
const filterPicks = {
  get current() {
    return picks;
  }
};
function FiltersDialog($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let {
      open = false,
      entries,
      isAvoided,
      avoidsFoods,
      count,
      onclose
    } = $$props;
    const SHOWN_AT_FIRST = 12;
    const picks2 = derived(() => filterPicks.current);
    const available = derived(() => listFilters(entries));
    const times = TIME_LIMITS.map((value) => ({ kind: "time", value }));
    let showAll = {};
    const parts = derived(() => [
      { title: "Hands-on time", all: times },
      { title: "Main ingredient", all: available().main },
      { title: "Good for", all: available().tag },
      { title: "Pan", all: available().pan }
    ].filter((part) => part.all.length > 0).map((part) => ({
      ...part,
      shown: showAll[part.title] ? part.all : part.all.filter((filter, index) => index < SHOWN_AT_FIRST || isPicked(picks2(), filter))
    })));
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      {
        let right = function($$renderer4) {
          if (hasPicks(picks2())) {
            $$renderer4.push(`<!--[0--><button type="button" class="bar-button">Clear</button>`);
          } else {
            $$renderer4.push("<!--[-1-->");
          }
          $$renderer4.push(`<!--]-->`);
        }, footer = function($$renderer4) {
          $$renderer4.push(`<button type="button" class="btn-main w-full">Show ${escape_html(count)} ${escape_html(count === 1 ? "recipe" : "recipes")}</button>`);
        };
        Dialog($$renderer3, {
          title: "Filters",
          onclose,
          get open() {
            return open;
          },
          set open($$value) {
            open = $$value;
            $$settled = false;
          },
          right,
          footer,
          children: ($$renderer4) => {
            $$renderer4.push(`<div class="space-y-6"><!--[-->`);
            const each_array = ensure_array_like(parts());
            for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
              let part = each_array[$$index_1];
              $$renderer4.push(`<section${attr("aria-label", part.title)}><h2 class="part-title mb-2.5">${escape_html(part.title)}</h2> <div class="flex flex-wrap gap-2"><!--[-->`);
              const each_array_1 = ensure_array_like(part.shown);
              for (let $$index = 0, $$length2 = each_array_1.length; $$index < $$length2; $$index++) {
                let filter = each_array_1[$$index];
                $$renderer4.push(`<button type="button" class="chip"${attr("aria-pressed", isPicked(picks2(), filter))}>${escape_html(filterLabel(filter))} `);
                if (filter.kind === "main") {
                  $$renderer4.push(`<!--[0--><span class="ml-1.5 text-[15px] font-normal">${escape_html(countForMain(entries, picks2(), filter, isAvoided))}</span>`);
                } else {
                  $$renderer4.push("<!--[-1-->");
                }
                $$renderer4.push(`<!--]--></button>`);
              }
              $$renderer4.push(`<!--]--></div> `);
              if (part.shown.length < part.all.length) {
                $$renderer4.push(`<!--[0--><button type="button" class="text-link mt-1.5">Show all ${escape_html(part.all.length)}</button>`);
              } else {
                $$renderer4.push("<!--[-1-->");
              }
              $$renderer4.push(`<!--]--></section>`);
            }
            $$renderer4.push(`<!--]--> `);
            if (avoidsFoods) {
              $$renderer4.push(`<!--[0--><section aria-label="Foods we avoid"><h2 class="part-title mb-2.5">Foods we avoid</h2> <button type="button" class="chip"${attr("aria-pressed", picks2().hideAvoided)}>Hide recipes with them</button></section>`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--></div>`);
          },
          $$slots: { right: true, footer: true, default: true }
        });
      }
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
    bind_props($$props, { open });
  });
}
const FORMATTING_MAX_MS = 5 * 6e4;
function listFormatStatus(entry, nowMs = Date.now()) {
  if (entry.normalizationStatus !== "pending" && entry.normalizationStatus !== "processing") {
    return null;
  }
  const updatedAt = Date.parse(entry.updatedAt ?? "");
  return Number.isFinite(updatedAt) && nowMs - updatedAt < FORMATTING_MAX_MS ? "formatting" : "waiting";
}
function RecipeRow($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let {
      entry,
      planned,
      week,
      busy = false,
      avoided = [],
      dietNotChecked = false
    } = $$props;
    const photo = derived(() => photos.pick(entry.thumbUrl, entry.imageUrl));
    const time = derived(() => {
      const handsOn = formatMinutesLabel(entry.activeMinutes);
      if (handsOn) return `${handsOn} hands-on`;
      const total = formatMinutesLabel(entry.totalMinutes);
      return total ? `${total} in all` : "";
    });
    const formatStatus = derived(() => listFormatStatus(entry));
    $$renderer2.push(`<article class="flex items-center gap-3 border-b border-gold py-[11px]"><a${attr("href", `${stringify(base)}/recipes/${stringify(entry.id)}`)} class="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge">`);
    if (photo()) {
      $$renderer2.push(`<!--[0--><img${attr("src", photo())} alt="" width="60" height="60" loading="lazy" decoding="async" class="h-[60px] w-[60px] shrink-0 rounded-xl bg-soft object-cover" onerror="this.__e=event"/>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> <div class="min-w-0 flex-1"><h2 class="break-words text-[20px] font-semibold leading-[1.18]">${escape_html(entry.title)}</h2> <p class="mt-[3px] text-[15.5px] leading-snug text-muted">${escape_html(entry.protein ? `${entry.protein}${time() ? " · " : ""}` : "")}<span class="whitespace-nowrap">${escape_html(time() || (entry.protein ? "" : "No time saved"))}</span></p> `);
    if (formatStatus()) {
      $$renderer2.push(`<!--[0--><p class="text-[15.5px] leading-snug text-muted">${escape_html(formatStatus() === "formatting" ? "Being put in your format…" : "Not in your format yet")}</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    if (avoided.length > 0) {
      $$renderer2.push(`<!--[0--><p class="mt-1 inline-block rounded-lg bg-warn px-2 py-0.5 text-[15px] font-semibold leading-snug text-ink">Contains ${escape_html(avoided.join(", "))}</p>`);
    } else if (dietNotChecked) {
      $$renderer2.push(`<!--[1--><p class="text-[15.5px] leading-snug text-muted">Not checked for foods you avoid</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div></a> <button type="button"${attr("disabled", busy, true)}${attr("aria-pressed", planned)}${attr("aria-label", planned ? `Take ${entry.title} off ${week}` : `Add ${entry.title} to ${week}`)}${attr_class(`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge disabled:opacity-50 ${planned ? "border-select bg-select text-on-select" : "border-heading text-heading hover:bg-soft"}`)}>`);
    Icon($$renderer2, { name: planned ? "check" : "plus" });
    $$renderer2.push(`<!----></button></article>`);
  });
}
function WeekStrip($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let choosingWeek = false;
    const week = derived(() => weekTitle(weeklyPlanStore.weekStartDate));
    const titles = derived(() => weeklyPlanStore.meals.map((meal) => recipeIndexStore.entriesById[meal.recipeId]?.title ?? "a recipe"));
    const names = derived(() => titles().map(shortDishNames(titles())).join(", "));
    const headline = derived(() => {
      if (weeklyPlanStore.loading) return week();
      if (titles().length === 0) return `${week()}: nothing yet`;
      return `${week()}: ${titles().length} ${titles().length === 1 ? "dinner" : "dinners"}`;
    });
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      $$renderer3.push(`<div class="fixed inset-x-0 bottom-[var(--tabs-height)] z-10 rounded-t-[18px] bg-tray text-[#fffaf0]"><div class="mx-auto flex max-w-5xl items-center gap-2.5 px-4 py-3 sm:px-6"><button type="button" class="min-w-0 flex-1 rounded-lg text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-edge"><span class="flex items-center gap-1.5 font-serif text-[18.5px] font-semibold leading-tight"><span>${escape_html(headline())}</span> `);
      Icon($$renderer3, { name: "down", class: "h-4 w-4" });
      $$renderer3.push(`<!----> <span class="sr-only">. Change the week.</span></span> <span class="line-clamp-2 text-[15px] leading-snug text-[#e6d9b8]">${escape_html(names() || "Tap + to add a dinner")}</span></button> <a${attr("href", `${stringify(base)}/plan`)} class="btn-main !min-h-[48px] shrink-0 !rounded-[14px] !px-3.5 !text-[16.5px]">See week</a></div></div> `);
      WeekSheet($$renderer3, {
        get open() {
          return choosingWeek;
        },
        set open($$value) {
          choosingWeek = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!---->`);
    }
    do {
      $$settled = true;
      $$inner_renderer = $$renderer2.copy();
      $$render_inner($$inner_renderer);
    } while (!$$settled);
    $$renderer2.subsume($$inner_renderer);
  });
}
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let addOpen = false;
    let filtersOpen = false;
    const busy = new SvelteSet();
    const entries = derived(() => recipeIndexStore.entries);
    const picks2 = derived(() => filterPicks.current);
    const week = derived(() => weekLabel(weeklyPlanStore.weekStartDate));
    const plannedIds = derived(() => new Set(weeklyPlanStore.meals.map((meal) => meal.recipeId)));
    const avoids = derived(() => householdStore.dietaryExclusions);
    const avoidedById = derived(() => new Map(avoids().length === 0 ? [] : entries().map((entry) => [
      entry.id,
      matchDietaryExclusions(entry.ingredientNames, entry.tags, avoids(), entry.allergens)
    ])));
    const isAvoided = (entry) => (avoidedById().get(entry.id)?.length ?? 0) > 0;
    const shown = derived(() => entries().filter((entry) => matchesPicks(entry, picks2(), isAvoided)));
    const available = derived(() => listFilters(entries()));
    let frontPicks = filterPicks.current;
    const row = derived(() => quickRow(frontPicks, available()));
    const problem = derived(() => weeklyPlanStore.error ?? recipeIndexStore.error);
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      head("1uha8ag", $$renderer3, ($$renderer4) => {
        $$renderer4.title(($$renderer5) => {
          $$renderer5.push(`<title>Recipes · Our Table</title>`);
        });
      });
      {
        let action = function($$renderer4) {
          $$renderer4.push(`<button type="button" class="bar-button bar-button-outline">Add recipe</button>`);
        };
        ScreenBar($$renderer3, { title: "Recipes", action });
      }
      $$renderer3.push(`<!----> <main class="mx-auto max-w-5xl pb-[calc(var(--tabs-height)+7rem)]">`);
      if (entries().length > 0) {
        $$renderer3.push(`<!--[0--><section aria-label="Search and filters" class="border-b border-gold pt-3.5"><div class="flex gap-2 px-4 sm:px-6"><div class="relative min-w-0 flex-1"><label for="recipe-search" class="sr-only">Search recipes by name or ingredient</label> <input id="recipe-search" type="search" enterkeyhint="search" autocomplete="off" placeholder="Search recipes"${attr("value", picks2().search)} class="field pr-11 [&amp;::-webkit-search-cancel-button]:hidden"/> `);
        if (picks2().search) {
          $$renderer3.push(`<!--[0--><button type="button" aria-label="Clear the search" class="absolute right-0.5 top-0.5 inline-flex h-11 w-11 items-center justify-center rounded-xl text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge">`);
          Icon($$renderer3, { name: "close", class: "h-5 w-5" });
          $$renderer3.push(`<!----></button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--></div> <button type="button" class="btn-second w-[112px] shrink-0 !rounded-[14px]">Filters</button></div> <div role="group" aria-label="Quick filters" class="flex gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:px-6 [&amp;::-webkit-scrollbar]:hidden"><!--[-->`);
        const each_array = ensure_array_like(row());
        for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
          let filter = each_array[$$index];
          $$renderer3.push(`<button type="button" class="chip shrink-0"${attr("aria-pressed", isPicked(picks2(), filter))}>${escape_html(filterLabel(filter))} `);
          if (filter.kind === "main") {
            $$renderer3.push(`<!--[0--><span class="ml-1.5 text-[15px] font-normal">${escape_html(countForMain(entries(), picks2(), filter, isAvoided))}</span>`);
          } else {
            $$renderer3.push("<!--[-1-->");
          }
          $$renderer3.push(`<!--]--></button>`);
        }
        $$renderer3.push(`<!--]--></div></section>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> <div class="px-4 sm:px-6">`);
      if (problem()) {
        $$renderer3.push(`<!--[0--><p role="alert" class="alert-box mt-3">${escape_html(problem())}</p>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (entries().length === 0) {
        $$renderer3.push(`<!--[1--><div class="pt-[18px]">`);
        ArtCard($$renderer3, {
          title: "No recipes yet",
          text: "Add your first one from a link, a paste or by hand.",
          children: ($$renderer4) => {
            $$renderer4.push(`<button type="button" class="btn-main">Add a recipe</button> <button type="button" class="btn-second !min-h-[54px]"${attr("disabled", recipeIndexStore.syncing, true)}>${escape_html("Look for saved recipes")}</button>`);
          }
        });
        $$renderer3.push(`<!----></div>`);
      } else if (shown().length === 0) {
        $$renderer3.push(`<!--[2--><div class="pt-[18px]">`);
        ArtCard($$renderer3, {
          title: "No recipes match",
          text: describeNoMatch(picks2()),
          children: ($$renderer4) => {
            $$renderer4.push(`<button type="button" class="btn-main">${escape_html(picks2().filters.length > 0 || picks2().hideAvoided ? "Clear filters" : "Clear the search")}</button>`);
          }
        });
        $$renderer3.push(`<!----></div>`);
      } else {
        $$renderer3.push(`<!--[-1--><div class="flex min-h-[44px] items-center justify-between"><p class="text-[16px] font-bold text-heading" role="status">${escape_html(shown().length)} ${escape_html(shown().length === 1 ? "recipe" : "recipes")}</p> `);
        if (hasPicks(picks2())) {
          $$renderer3.push(`<!--[0--><button type="button" class="text-link">Clear</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--></div> `);
        DietNote($$renderer3, { class: "mb-1" });
        $$renderer3.push(`<!----> <div class="gap-x-8 min-[680px]:grid min-[680px]:grid-cols-2"><!--[-->`);
        const each_array_1 = ensure_array_like(shown());
        for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
          let entry = each_array_1[$$index_1];
          RecipeRow($$renderer3, {
            entry,
            week: week(),
            planned: plannedIds().has(entry.id),
            busy: busy.has(entry.id),
            avoided: avoidedById().get(entry.id),
            dietNotChecked: avoids().length > 0 && !canCheckDiet(entry.ingredientNames)
          });
        }
        $$renderer3.push(`<!--]--></div>`);
      }
      $$renderer3.push(`<!--]--></div></main> `);
      if (shown().length > 0) {
        $$renderer3.push("<!--[0-->");
        WeekStrip($$renderer3);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      CaptureDialog($$renderer3, {
        get open() {
          return addOpen;
        },
        set open($$value) {
          addOpen = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!----> `);
      FiltersDialog($$renderer3, {
        entries: entries(),
        isAvoided,
        avoidsFoods: avoids().length > 0,
        count: shown().length,
        onclose: () => frontPicks = filterPicks.current,
        get open() {
          return filtersOpen;
        },
        set open($$value) {
          filtersOpen = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!---->`);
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
