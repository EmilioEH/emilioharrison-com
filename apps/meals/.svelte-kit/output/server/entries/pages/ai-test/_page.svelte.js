import { e as escape_html, i as attr_class, k as clsx, g as ensure_array_like, a as attr, d as derived, c as stringify, f as bind_props, h as head } from "../../../chunks/root.js";
import { b as base } from "../../../chunks/server.js";
import "../../../chunks/url.js";
import "@sveltejs/kit/internal/server";
import { S as SLOTS } from "../../../chunks/types.js";
import { r as recipeIndexStore } from "../../../chunks/recipe-index.svelte.js";
import { D as Dialog } from "../../../chunks/Dialog.js";
import { l as listStepIngredients, b as isTipFromRecipe, A as roundQuantity, h as formatQuantity, u as unitLabel } from "../../../chunks/cooking-format-core.js";
import { t as toRenderableRecipe, f as formatMinutesLabel } from "../../../chunks/recipe-view-model.js";
import { S as Segmented } from "../../../chunks/Segmented.js";
import { T as TopBar } from "../../../chunks/TopBar.js";
const SMALL_WORDS = /* @__PURE__ */ new Set(["the", "a", "an"]);
const wordsIn = (text) => [...text.matchAll(/[\p{L}\p{N}]+/gu)];
function splitOpening(leadIn, segments) {
  const parts = segments.map((segment) => ({ ...segment }));
  const label = leadIn?.trim().replace(/[.:]+$/, "") ?? "";
  const wanted = wordsIn(label.toLowerCase()).map(([word]) => word).filter((word) => !SMALL_WORDS.has(word));
  if (wanted.length === 0 || label.toLowerCase() === "step") return { opening: "", segments: parts };
  const first = parts[0];
  if (first?.type === "text") {
    const words = wordsIn(first.value.split(/[.,;:]/)[0]).filter(
      ([word]) => !SMALL_WORDS.has(word.toLowerCase())
    );
    let found = 0;
    for (const word of words.slice(0, wanted.length + 2)) {
      if (word[0].toLowerCase() === wanted[found]) found += 1;
      else if (found === 0) break;
      if (found === wanted.length) {
        const end = word.index + word[0].length;
        const opening = first.value.slice(0, end);
        first.value = first.value.slice(end);
        return { opening, segments: parts };
      }
    }
  }
  return { opening: `${label}.`, segments: [{ type: "text", value: " " }, ...parts] };
}
function isSavedByPerson(recipe) {
  const squash = (text) => wordsIn(text.toLowerCase()).join(" ");
  const own = (recipe.steps ?? []).map(squash);
  const shown = (recipe.cookingLayout?.stepPhases ?? []).flatMap(
    (phase) => phase.steps.map((step) => {
      const body = squash(step.segments.map((segment) => segment.value).join(""));
      const label = squash(step.leadIn ?? "");
      return body.startsWith(label) ? body : `${label} ${body}`;
    })
  );
  return own.length > 0 && own.join("\n") === shown.join("\n");
}
function tipCheck(recipe) {
  const ownWords = isSavedByPerson(recipe);
  const source = [recipe.sourceText, recipe.description, ...recipe.steps ?? []].filter(Boolean).join("\n");
  return (tip) => Boolean(tip && (ownWords || isTipFromRecipe(tip, source)));
}
function amountFor(use, item, scale) {
  if (use.mode === "all") return item.amountText;
  if (use.mode === "rest") return "the rest of the";
  if (use.mode === "some" || use.quantity === void 0) return "";
  const quantity = roundQuantity(use.quantity * scale);
  return [formatQuantity(quantity), unitLabel(use.unit, quantity)].filter(Boolean).join(" ");
}
const shortName = (name) => /,.*\bor\b/i.test(name) ? name : name.split(",")[0];
function buildCookingPhases(view, recipe) {
  const items = view.ingredientGroups.flatMap((group) => group.items);
  const steps = view.stepPhases.flatMap((phase) => phase.steps);
  const listed = listStepIngredients(
    items,
    steps.map((step) => step.segments)
  );
  const readings = new Map(
    steps.map((step, index) => [step, listed[index]])
  );
  const scale = view.isNormalized ? 1 : view.multiplier;
  const isTipShown = tipCheck(recipe);
  const onlyDefaultHeading = view.stepPhases.length === 1 && /^(method|cook|instructions)$/i.test(view.stepPhases[0].title);
  return view.stepPhases.map((phase) => ({
    title: onlyDefaultHeading ? null : phase.title,
    steps: phase.steps.map((step) => {
      const reading = readings.get(step);
      return {
        id: step.id,
        number: step.number,
        ...splitOpening(step.leadIn, reading.segments),
        tip: isTipShown(step.techniqueNote) ? step.techniqueNote : null,
        ingredients: reading.uses.map((use) => ({
          id: items[use.ingredient].id,
          amount: amountFor(use, items[use.ingredient], scale),
          name: shortName(items[use.ingredient].name)
        }))
      };
    })
  }));
}
const PROBLEM_WORDS = {
  missing: "Missing ingredient",
  amount: "Different amount",
  added: "Added ingredient",
  "time-lost": "Missing time or heat",
  "time-added": "Made-up time or heat",
  "step-lost": "Maybe a missing step",
  "step-order": "Steps out of order",
  "step-added": "Maybe a made-up step",
  "list-lost": "Left off the list",
  "step-long": "Long step",
  "tip-added": "Made-up tip"
};
const FAILURE_WORDS = {
  answer: "The answer was not usable, so the app would have shown an error.",
  slow: "No answer within a minute.",
  service: "This version never came in."
};
const seconds = (value) => value === null ? "–" : `${value.toFixed(1)} s`;
const cents = (value) => value === null ? "–" : `${value.toFixed(1)}¢`;
const pickedText = (model) => `${model.picked} of ${model.answers}`;
function ResultsView($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { results, items } = $$props;
    const ROLE_NOTES = {
      today: "The one Our Table uses now",
      next: "Google’s replacement for it",
      strong: "Smarter and pricier, to compare with"
    };
    const rows = derived(() => results.items.map((entry) => ({
      key: entry.key,
      item: items.find((candidate) => candidate.key === entry.key),
      versions: SLOTS.map((slot) => ({ slot, run: entry.slots[slot] }))
    })));
    const nameOf = (role) => results.models.find((model) => model.role === role)?.name ?? "";
    $$renderer2.push(`<h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">${escape_html(results.headline)}</h1> <p class="mt-3 text-[18px] leading-snug">${escape_html(results.explanation)}</p> <p class="mt-2 text-[16px] leading-snug text-muted">Nothing has changed in the app. This test cost ${escape_html(cents(results.spentCents))}.</p> <button type="button" class="btn-main mt-4 w-full min-[680px]:max-w-sm">${escape_html("Copy the results for Claude")}</button> <p role="status"${attr_class(clsx("sr-only"))}>${escape_html("")}</p> <div class="mt-7 grid gap-4 min-[900px]:grid-cols-3"><!--[-->`);
    const each_array = ensure_array_like(results.models);
    for (let $$index_1 = 0, $$length = each_array.length; $$index_1 < $$length; $$index_1++) {
      let model = each_array[$$index_1];
      $$renderer2.push(`<section${attr("aria-label", model.name)}${attr_class(`rounded-2xl border-[1.5px] bg-card p-4 ${model.passed && model.role !== "today" ? "border-select" : "border-gold"}`)}><h2 class="text-[23px] font-semibold leading-tight">${escape_html(model.name)}</h2> <p class="text-[16px] leading-snug text-muted">${escape_html(ROLE_NOTES[model.role])}</p> <dl class="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-[16px] leading-snug"><div><dt class="text-muted">Picked</dt><dd class="fact svelte-yyenkx">${escape_html(pickedText(model))}</dd></div> <div><dt class="text-muted">Turned down</dt><dd class="fact svelte-yyenkx">${escape_html(model.turnedDown)}</dd></div> <div><dt class="text-muted">Usual wait</dt><dd class="fact svelte-yyenkx">${escape_html(seconds(model.medianSeconds))}</dd></div> <div><dt class="text-muted">Longest wait</dt><dd class="fact svelte-yyenkx">${escape_html(seconds(model.slowestSeconds))}</dd></div> <div><dt class="text-muted">Per recipe</dt><dd class="fact svelte-yyenkx">${escape_html(cents(model.centsPerRecipe))}</dd></div> <div><dt class="text-muted">Style slips</dt><dd class="fact svelte-yyenkx">${escape_html(model.smallProblems)}</dd></div></dl> <ul class="mt-3 border-t border-gold pt-2 text-[16px] leading-snug"><!--[-->`);
      const each_array_1 = ensure_array_like(model.marks);
      for (let $$index = 0, $$length2 = each_array_1.length; $$index < $$length2; $$index++) {
        let mark = each_array_1[$$index];
        $$renderer2.push(`<li class="grid grid-cols-[52px_minmax(0,1fr)] gap-2 py-1"><span${attr_class(`font-bold ${mark.passed ? "text-sage" : "text-copper"}`)}>${escape_html(mark.passed ? "Pass" : "Fail")}</span> <span><strong class="text-heading">${escape_html(mark.label)}:</strong> ${escape_html(mark.detail)}</span></li>`);
      }
      $$renderer2.push(`<!--]--></ul></section>`);
    }
    $$renderer2.push(`<!--]--></div> <h2 class="mt-8 text-[26px] font-semibold leading-tight">Recipe by recipe</h2> <p class="mt-1 text-[16px] leading-snug text-muted">The app compares words and numbers, so on your own recipes some of these may be fine. Worth a look.</p> <!--[-->`);
    const each_array_2 = ensure_array_like(rows());
    for (let $$index_4 = 0, $$length = each_array_2.length; $$index_4 < $$length; $$index_4++) {
      let { key, item, versions } = each_array_2[$$index_4];
      $$renderer2.push(`<details class="border-b border-gold"><summary class="min-h-[48px] cursor-pointer py-3 text-[18px] font-bold leading-snug text-heading">${escape_html(item?.title ?? key)}</summary> <!--[-->`);
      const each_array_3 = ensure_array_like(versions);
      for (let $$index_3 = 0, $$length2 = each_array_3.length; $$index_3 < $$length2; $$index_3++) {
        let { slot, run } = each_array_3[$$index_3];
        $$renderer2.push(`<div class="pb-4"><p class="text-[17px] font-bold text-heading">${escape_html(item?.kind === "known" ? "" : `${slot.toUpperCase()}: `)}${escape_html(nameOf(run.role))} <span class="font-normal text-muted">${escape_html(seconds(run.seconds))}, ${escape_html(cents(run.cents))}${escape_html(item?.vote?.best === slot ? ", your pick" : "")}</span></p> `);
        if (run.failure) {
          $$renderer2.push(`<!--[0--><p class="text-[16px] leading-snug">${escape_html(FAILURE_WORDS[run.failure])}</p>`);
        } else if (run.problems.length === 0) {
          $$renderer2.push(`<!--[1--><p class="text-[16px] leading-snug text-muted">Nothing found.</p>`);
        } else {
          $$renderer2.push(`<!--[-1--><ul class="list-disc pl-5 text-[16px] leading-snug"><!--[-->`);
          const each_array_4 = ensure_array_like(run.problems);
          for (let index = 0, $$length3 = each_array_4.length; index < $$length3; index++) {
            let problem = each_array_4[index];
            $$renderer2.push(`<li class="break-words"><strong>${escape_html(PROBLEM_WORDS[problem.kind])}:</strong> ${escape_html(problem.text)}</li>`);
          }
          $$renderer2.push(`<!--]--></ul>`);
        }
        $$renderer2.push(`<!--]--></div>`);
      }
      $$renderer2.push(`<!--]--></details>`);
    }
    $$renderer2.push(`<!--]-->`);
  });
}
function SetupView($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { view, busy } = $$props;
    const SHOWN = 40;
    let swapped = {};
    let changing = null;
    let search = "";
    const picks = derived(() => view.picks.map((pick, index) => swapped[index] ?? pick));
    const found = derived(() => {
      const words = search.toLowerCase().split(/\s+/).filter(Boolean);
      return recipeIndexStore.entries.filter((entry) => !picks().some((pick) => pick.id === entry.id)).filter((entry) => words.every((word) => entry.title.toLowerCase().includes(word))).slice(0, SHOWN);
    });
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      var bind_get = () => changing !== null;
      var bind_set = (open) => {
        if (!open) changing = null;
      };
      $$renderer3.push(`<h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">Which AI writes our recipes best?</h1> <p class="mt-3 text-[18px] leading-snug">Three AIs put the same recipes into our format. You compare them as A, B and C, and pick the one
  you’d rather cook from. The names come at the end.</p> <p class="mt-2 text-[18px] leading-snug">Nothing here changes your recipes.</p> <section aria-labelledby="picks-heading" class="mt-6"><h2 id="picks-heading" class="text-[24px] font-semibold leading-tight">The recipes</h2> <ul class="mt-2 border-t border-gold"><!--[-->`);
      const each_array = ensure_array_like(picks());
      for (let index = 0, $$length = each_array.length; index < $$length; index++) {
        let pick = each_array[index];
        $$renderer3.push(`<li class="flex items-center gap-3 border-b border-gold py-2"><div class="min-w-0 flex-1"><p class="break-words text-[18px] font-bold leading-snug text-heading">${escape_html(pick.title)}</p> <p class="text-[16px] leading-snug text-muted">${escape_html(pick.why)}</p></div> <button type="button" class="text-link shrink-0"${attr("aria-label", `Change ${stringify(pick.title)}`)}>Change</button></li>`);
      }
      $$renderer3.push(`<!--]--></ul> <p class="mt-3 text-[16px] leading-snug text-muted">You also compare one shopping list. Two made-up recipes with a known right answer are checked by
    the app, so you don’t have to look at those.</p></section> <details class="mt-5 border-y border-gold py-1"><summary class="min-h-[44px] cursor-pointer py-2 text-[17px] font-bold text-heading">What a new AI has to do to pass</summary> <ul class="list-disc space-y-1.5 pb-3 pl-5 text-[17px] leading-snug"><!--[-->`);
      const each_array_1 = ensure_array_like(view.passMark);
      for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
        let line = each_array_1[$$index_1];
        $$renderer3.push(`<li>${escape_html(line)}</li>`);
      }
      $$renderer3.push(`<!--]--></ul></details> <p class="mt-5 text-[17px] leading-snug">This uses about <strong>${escape_html(view.expectedCents)} cents</strong> of your Gemini credit. It stops by itself
  before $${escape_html((view.limitCents / 100).toFixed(0))}. It can only be started once.</p> <button type="button" class="btn-main mt-4 w-full min-[680px]:max-w-sm"${attr("disabled", busy || picks().length < 5, true)}>${escape_html(busy ? "Starting…" : "Start the test")}</button> `);
      if (picks().length < 5) {
        $$renderer3.push(`<!--[0--><p class="mt-2 text-[16px] text-muted">The test needs five recipes with written ingredients and steps.</p>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      Dialog($$renderer3, {
        get open() {
          return bind_get();
        },
        set open($$value) {
          bind_set($$value);
        },
        title: "Pick a recipe",
        children: ($$renderer4) => {
          $$renderer4.push(`<label class="field-label" for="ai-test-search">Find a recipe</label> <input id="ai-test-search" class="field" type="search" autocomplete="off"${attr("value", search)}/> <ul class="mt-3 border-t border-gold">`);
          const each_array_2 = ensure_array_like(found());
          if (each_array_2.length !== 0) {
            $$renderer4.push("<!--[-->");
            for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
              let entry = each_array_2[$$index_2];
              $$renderer4.push(`<li class="border-b border-gold"><button type="button" class="min-h-[48px] w-full py-2 text-left text-[18px] font-semibold leading-snug text-heading focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge">${escape_html(entry.title)}</button></li>`);
            }
          } else {
            $$renderer4.push(`<!--[!--><li class="py-3 text-muted">No recipe with that name.</li>`);
          }
          $$renderer4.push(`<!--]--></ul>`);
        },
        $$slots: { default: true }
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
function VersionView($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { version, title, original } = $$props;
    const shown = derived(() => {
      if (!version.layout) return null;
      const recipe = {
        id: "ai-test",
        title,
        sourceText: original,
        cookingLayout: version.layout
      };
      const view = toRenderableRecipe(recipe);
      return { view, phases: buildCookingPhases(view, recipe) };
    });
    const facts = derived(() => shown() ? [
      shown().view.activeMinutes && `Hands-on ${formatMinutesLabel(shown().view.activeMinutes)}`,
      shown().view.totalMinutes && `Total ${formatMinutesLabel(shown().view.totalMinutes)}`,
      shown().view.baseServings && `Serves ${shown().view.baseServings}`
    ].filter(Boolean) : []);
    const aisles = derived(() => {
      const groups = /* @__PURE__ */ new Map();
      for (const row of version.rows ?? []) groups.set(row.aisle, [...groups.get(row.aisle) ?? [], row]);
      return [...groups];
    });
    if (version.status === "failed") {
      $$renderer2.push(`<!--[0--><div class="alert-box my-5">This AI gave no usable answer here. In the app you would see an error and could try again.</div>`);
    } else if (shown()) {
      $$renderer2.push("<!--[1-->");
      if (facts().length > 0) {
        $$renderer2.push(`<!--[0--><p class="border-b border-gold py-2.5 text-[16px] text-muted">${escape_html(facts().join(" · "))}</p>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--> <div class="min-[680px]:grid min-[680px]:grid-cols-[minmax(250px,38%)_minmax(0,1fr)] min-[680px]:gap-8"><section aria-label="Ingredients"><h2 class="section-title svelte-dvcckr">Ingredients</h2> <!--[-->`);
      const each_array = ensure_array_like(shown().view.ingredientGroups);
      for (let index = 0, $$length = each_array.length; index < $$length; index++) {
        let group = each_array[index];
        if (shown().view.ingredientGroups.length > 1) {
          $$renderer2.push(`<!--[0--><h3 class="part-heading svelte-dvcckr">${escape_html(group.label)}</h3>`);
        } else {
          $$renderer2.push("<!--[-1-->");
        }
        $$renderer2.push(`<!--]--> <ul><!--[-->`);
        const each_array_1 = ensure_array_like(group.items);
        for (let $$index = 0, $$length2 = each_array_1.length; $$index < $$length2; $$index++) {
          let item = each_array_1[$$index];
          $$renderer2.push(`<li class="grid grid-cols-[84px_minmax(0,1fr)] gap-3 border-b border-gold py-2.5 text-[18px] leading-[1.35]"><span class="text-right">${escape_html(item.amountText)}</span> <span class="min-w-0 break-words"><strong class="text-heading">${escape_html(item.name)}</strong>`);
          if (item.prep) {
            $$renderer2.push(`<!--[0--><span class="aside svelte-dvcckr">, ${escape_html(item.prep)}</span>`);
          } else {
            $$renderer2.push("<!--[-1-->");
          }
          $$renderer2.push(`<!--]-->`);
          if (item.note) {
            $$renderer2.push(`<!--[0--><span class="aside svelte-dvcckr"> (${escape_html(item.note)})</span>`);
          } else {
            $$renderer2.push("<!--[-1-->");
          }
          $$renderer2.push(`<!--]-->`);
          if (item.isOptional) {
            $$renderer2.push(`<!--[0--><span class="aside svelte-dvcckr"> (optional)</span>`);
          } else {
            $$renderer2.push("<!--[-1-->");
          }
          $$renderer2.push(`<!--]--></span></li>`);
        }
        $$renderer2.push(`<!--]--></ul>`);
      }
      $$renderer2.push(`<!--]--> `);
      if (shown().view.equipment.length > 0) {
        $$renderer2.push(`<!--[0--><p class="py-3 text-[16px] leading-snug text-muted"><span class="font-bold text-heading">Pans and tools:</span> ${escape_html(shown().view.equipment.join(", "))}</p>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></section> <section aria-label="Instructions"><h2 class="section-title svelte-dvcckr">Instructions</h2> <!--[-->`);
      const each_array_2 = ensure_array_like(shown().phases);
      for (let index = 0, $$length = each_array_2.length; index < $$length; index++) {
        let phase = each_array_2[index];
        if (phase.title) {
          $$renderer2.push(`<!--[0--><h3 class="part-heading svelte-dvcckr">${escape_html(phase.title)}</h3>`);
        } else {
          $$renderer2.push("<!--[-1-->");
        }
        $$renderer2.push(`<!--]--> <ol${attr("start", phase.steps[0]?.number)}><!--[-->`);
        const each_array_3 = ensure_array_like(phase.steps);
        for (let $$index_4 = 0, $$length2 = each_array_3.length; $$index_4 < $$length2; $$index_4++) {
          let step = each_array_3[$$index_4];
          $$renderer2.push(`<li class="grid grid-cols-[26px_minmax(0,1fr)] gap-3 border-b border-gold py-3.5"><span class="text-right font-serif text-[23px] font-semibold leading-[1.25] text-heading" aria-hidden="true">${escape_html(step.number)}</span> <div class="min-w-0 break-words"><p class="text-[19px] leading-[1.48]">`);
          if (step.opening) {
            $$renderer2.push(`<!--[0--><strong class="text-heading">${escape_html(step.opening)}</strong>`);
          } else {
            $$renderer2.push("<!--[-1-->");
          }
          $$renderer2.push(`<!--]--><!--[-->`);
          const each_array_4 = ensure_array_like(step.segments);
          for (let i = 0, $$length3 = each_array_4.length; i < $$length3; i++) {
            let segment = each_array_4[i];
            if (segment.type === "amount") {
              $$renderer2.push(`<!--[0--><b class="font-bold">${escape_html(segment.value)}</b>`);
            } else {
              $$renderer2.push(`<!--[-1-->${escape_html(segment.value)}`);
            }
            $$renderer2.push(`<!--]-->`);
          }
          $$renderer2.push(`<!--]--></p> `);
          if (step.tip) {
            $$renderer2.push(`<!--[0--><p class="aside mt-1.5 leading-snug svelte-dvcckr">${escape_html(step.tip)}</p>`);
          } else {
            $$renderer2.push("<!--[-1-->");
          }
          $$renderer2.push(`<!--]--> `);
          if (step.ingredients.length > 0) {
            $$renderer2.push(`<!--[0--><p class="mt-2.5 flex flex-wrap gap-x-[5px] gap-y-1.5"><!--[-->`);
            const each_array_5 = ensure_array_like(step.ingredients);
            for (let $$index_3 = 0, $$length3 = each_array_5.length; $$index_3 < $$length3; $$index_3++) {
              let item = each_array_5[$$index_3];
              $$renderer2.push(`<span class="rounded-[17px] border border-gold bg-soft px-[11px] py-1 text-[16px] leading-[1.4]">${escape_html(item.amount)} <strong class="text-heading">${escape_html(item.name)}</strong></span>`);
            }
            $$renderer2.push(`<!--]--></p>`);
          } else {
            $$renderer2.push("<!--[-1-->");
          }
          $$renderer2.push(`<!--]--></div></li>`);
        }
        $$renderer2.push(`<!--]--></ol>`);
      }
      $$renderer2.push(`<!--]--></section></div>`);
    } else if (version.rows) {
      $$renderer2.push(`<!--[2--><!--[-->`);
      const each_array_6 = ensure_array_like(aisles());
      for (let $$index_7 = 0, $$length = each_array_6.length; $$index_7 < $$length; $$index_7++) {
        let [aisle, rows] = each_array_6[$$index_7];
        $$renderer2.push(`<h2 class="part-heading svelte-dvcckr">${escape_html(aisle)}</h2> <ul><!--[-->`);
        const each_array_7 = ensure_array_like(rows);
        for (let index = 0, $$length2 = each_array_7.length; index < $$length2; index++) {
          let row = each_array_7[index];
          $$renderer2.push(`<li class="flex justify-between gap-4 border-b border-gold py-2.5 text-[18px] leading-[1.35]"><strong class="min-w-0 break-words text-heading">${escape_html(row.name)}</strong> <span class="shrink-0">${escape_html(row.amount)}</span></li>`);
        }
        $$renderer2.push(`<!--]--></ul>`);
      }
      $$renderer2.push(`<!--]-->`);
    } else {
      $$renderer2.push(`<!--[-1--><p role="status" class="py-10 text-center text-[18px] text-muted">This version is still being made…</p>`);
    }
    $$renderer2.push(`<!--]-->`);
  });
}
function OriginalTextDrawer($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let {
      open = false,
      title,
      sourceLabel = null,
      sourceUrl = null,
      originalText
    } = $$props;
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      Dialog($$renderer3, {
        title: "Original recipe",
        subtitle: sourceLabel ? `${title} · ${sourceLabel}` : title,
        variant: "drawer",
        get open() {
          return open;
        },
        set open($$value) {
          open = $$value;
          $$settled = false;
        },
        children: ($$renderer4) => {
          $$renderer4.push(`<div class="space-y-4"><div class="flex flex-wrap items-center justify-between gap-2">`);
          if (sourceUrl) {
            $$renderer4.push(`<!--[0--><a${attr("href", sourceUrl)} target="_blank" rel="noopener noreferrer" class="inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-semibold text-heading underline decoration-edge underline-offset-4"><span>${escape_html(sourceLabel || "Open original source")}</span> <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" x2="21" y1="14" y2="3"></line></svg></a>`);
          } else if (sourceLabel) {
            $$renderer4.push(`<!--[1--><p class="text-[16px] text-muted">Source: ${escape_html(sourceLabel)}</p>`);
          } else {
            $$renderer4.push(`<!--[-1--><p class="text-[16px] text-muted">As it was before formatting</p>`);
          }
          $$renderer4.push(`<!--]--> <button type="button" class="chip">${escape_html("Copy text")}</button></div> <pre class="whitespace-pre-wrap break-words rounded-2xl border border-gold bg-card p-4 font-sans text-[18px] leading-relaxed text-ink">${escape_html(originalText || "No original text recorded for this recipe.")}</pre></div>`);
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
const URL = `${base}/api/ai-test`;
const AT_ONCE = 3;
const MAX_ROUNDS = 5;
const message = (err) => err instanceof Error && err.message ? err.message : "That did not work. Please try again.";
async function call(body) {
  const response = await fetch(URL, body ? {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  } : void 0);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? "");
  return data;
}
function createTestRun(pauseMs = 4e3) {
  let view = null;
  let error = null;
  let busy = false;
  let making = false;
  let stopped = false;
  const isOver = (slot) => slot.status === "done" || slot.status === "failed";
  const all = derived(() => (view?.items ?? []).flatMap((item) => SLOTS.map((slot) => item.slots[slot])));
  const ready = derived(() => all().filter(isOver).length);
  async function load() {
    error = null;
    try {
      view = await call();
    } catch (err) {
      error = message(err);
      return;
    }
    void makeVersions();
  }
  async function start(picks) {
    busy = true;
    error = null;
    try {
      await call({
        action: "start",
        picks: picks.map(({ id, why }) => ({ id, why }))
      });
      view = await call();
      void makeVersions();
    } catch (err) {
      error = message(err);
    } finally {
      busy = false;
    }
  }
  function waiting() {
    return (view?.items ?? []).flatMap((item) => SLOTS.filter((slot) => item.slots[slot].status === "waiting").map((slot) => ({ item: item.key, slot })));
  }
  async function makeOne({ item, slot }) {
    const target = () => view?.items.find((entry2) => entry2.key === item);
    const entry = target();
    if (!entry) return;
    entry.slots[slot] = { status: "running" };
    let next = { status: "waiting" };
    try {
      next = (await call({ action: "run", item, slot })).slot;
    } catch (err) {
      error = message(err);
    }
    const latest = target();
    if (latest) latest.slots[slot] = next;
  }
  async function makeVersions() {
    if (making || view?.phase !== "started") return;
    making = true;
    try {
      for (let round = 1; round <= MAX_ROUNDS && !stopped; round++) {
        const queue = waiting();
        if (queue.length === 0 && ready() === all().length) break;
        const worker = async () => {
          for (let next = queue.shift(); next && !stopped; next = queue.shift()) await makeOne(next);
        };
        await Promise.all(Array.from({ length: AT_ONCE }, worker));
        if (ready() === all().length || stopped) break;
        await new Promise((resolve) => setTimeout(resolve, pauseMs * round));
        const latest = await call().catch(() => null);
        if (latest) view = latest;
      }
      if (ready() === all().length) {
        error = null;
        await showResults();
      }
    } finally {
      making = false;
    }
  }
  async function showResults() {
    const isAnswered = view?.items.every((item) => item.kind === "known" || item.vote);
    if (!isAnswered || ready() !== all().length) return;
    view = await call();
  }
  async function answer(item, vote) {
    busy = true;
    error = null;
    try {
      await call({ action: "vote", item, vote });
      const entry = view?.items.find((candidate) => candidate.key === item);
      if (entry) entry.vote = vote;
      await showResults();
      return true;
    } catch (err) {
      error = message(err);
      return false;
    } finally {
      busy = false;
    }
  }
  return {
    get view() {
      return view;
    },
    get error() {
      return error;
    },
    get busy() {
      return busy;
    },
    get making() {
      return making;
    },
    get ready() {
      return ready();
    },
    get total() {
      return all().length;
    },
    load,
    start,
    answer,
    makeVersions,
    stop: () => void (stopped = true)
  };
}
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const test = createTestRun();
    const VERSIONS = [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
      { value: "c", label: "C" }
    ];
    const ANSWERS = [...VERSIONS, { value: "same", label: "Same" }];
    const judged = derived(() => (test.view?.items ?? []).filter((item2) => item2.kind !== "known"));
    const firstOpen = derived(() => judged().findIndex((item2) => !item2.vote));
    const index = derived(() => firstOpen() === -1 ? judged().length : firstOpen());
    const item = derived(() => judged()[index()]);
    const isList = derived(() => item()?.kind === "list");
    let version = "a";
    let originalOpen = false;
    let draft = null;
    const answer = derived(() => draft && draft.key === item()?.key ? draft : {
      key: item()?.key ?? "",
      best: item()?.vote?.best ?? null,
      no: item()?.vote?.no ?? []
    });
    const isItemReady = derived(() => Boolean(item() && VERSIONS.every(({ value }) => ["done", "failed"].includes(item().slots[value].status))));
    const isLast = derived(() => judged().filter((entry) => !entry.vote && entry.key !== item()?.key).length === 0);
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      head("mb51mu", $$renderer3, ($$renderer4) => {
        $$renderer4.title(($$renderer5) => {
          $$renderer5.push(`<title>AI test · Our Table</title>`);
        });
      });
      {
        let left = function($$renderer4) {
          $$renderer4.push(`<a${attr("href", `${stringify(base)}/`)}>Close</a>`);
        };
        TopBar($$renderer3, { title: "AI test", left });
      }
      $$renderer3.push(`<!----> <main${attr_class(`mx-auto max-w-5xl px-4 pt-5 sm:px-6 ${item() ? "pb-[calc(15rem+env(safe-area-inset-bottom))]" : "pb-12"}`)}>`);
      if (test.error) {
        $$renderer3.push(`<!--[0--><p role="alert" class="alert-box mb-5">${escape_html(test.error)}</p>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (!test.view) {
        $$renderer3.push("<!--[0-->");
        if (test.error) {
          $$renderer3.push(`<!--[0--><button type="button" class="btn-second">Try again</button>`);
        } else {
          $$renderer3.push(`<!--[-1--><p role="status" class="py-10 text-center text-[18px] text-muted">Looking through your recipes…</p>`);
        }
        $$renderer3.push(`<!--]-->`);
      } else if (test.view.phase === "setup") {
        $$renderer3.push("<!--[1-->");
        SetupView($$renderer3, {
          view: test.view,
          busy: test.busy
        });
      } else if (test.view.results) {
        $$renderer3.push("<!--[2-->");
        ResultsView($$renderer3, { results: test.view.results, items: test.view.items });
      } else if (item()) {
        $$renderer3.push(`<!--[3--><p class="text-[16px] text-muted">${escape_html(index() + 1)} of ${escape_html(judged().length)}</p> <h1 class="mt-0.5 break-words text-[29px] font-semibold leading-[1.12] min-[680px]:text-[36px]">${escape_html(item().title)}</h1> <p class="mt-1 text-[16px] leading-snug text-muted">${escape_html(item().why)}</p> <div class="sticky top-[calc(3.7rem+env(safe-area-inset-top))] z-10 -mx-4 mt-3 bg-canvas px-4 py-2 sm:-mx-6 sm:px-6">`);
        Segmented($$renderer3, {
          label: "Version",
          options: VERSIONS,
          value: version,
          onchoose: (slot) => version = slot
        });
        $$renderer3.push(`<!----></div> <div class="flex flex-wrap items-center gap-x-4 gap-y-1"><button type="button" class="chip"${attr("aria-pressed", answer().no.includes(version))}>${escape_html(isList() ? `I wouldn’t shop with ${version.toUpperCase()}` : `I wouldn’t cook from ${version.toUpperCase()}`)}</button> <button type="button" class="text-link">${escape_html(isList() ? "What the recipes need" : "Original recipe")}</button></div> `);
        VersionView($$renderer3, {
          version: item().slots[version],
          title: item().title,
          original: item().original ?? ""
        });
        $$renderer3.push(`<!---->`);
      } else {
        $$renderer3.push(`<!--[-1--><h1 class="text-[31px] font-semibold leading-[1.1]">Thanks, that’s all of them</h1> <p role="status" class="mt-3 text-[18px] leading-snug">${escape_html(test.making ? `The last versions are still being checked: ${test.ready} of ${test.total} done. Keep this page open.` : `${test.ready} of ${test.total} versions are in.`)}</p> `);
        if (!test.making) {
          $$renderer3.push(`<!--[0--><button type="button" class="btn-main mt-5">Get the rest</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]-->`);
      }
      $$renderer3.push(`<!--]--></main> `);
      if (item() && test.view && !test.view.results) {
        $$renderer3.push(`<!--[0--><section aria-label="Your answer" class="fixed inset-x-0 bottom-0 z-10 border-t border-gold bg-canvas px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3"><div class="mx-auto max-w-xl"><p class="mb-2 text-[17px] font-bold leading-snug text-heading">${escape_html(isList() ? "Which list would you rather shop with?" : "Which would you rather cook from?")}</p> `);
        Segmented($$renderer3, {
          label: "Your pick",
          options: ANSWERS,
          value: answer().best,
          onchoose: (best) => draft = { ...answer(), best }
        });
        $$renderer3.push(`<!----> <div class="mt-3 flex items-center gap-3">`);
        if (index() > 0) {
          $$renderer3.push(`<!--[0--><button type="button" class="btn-second !min-h-[54px]">Previous</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> <button type="button" class="btn-main flex-1"${attr("disabled", !answer().best || !isItemReady() || test.busy, true)}>${escape_html(isLast() ? "Finish" : "Next")}</button></div> `);
        if (test.making) {
          $$renderer3.push(`<!--[0--><p role="status" class="mt-2 text-center text-[15px] leading-snug text-muted">Keep this page open. ${escape_html(test.ready)} of ${escape_html(test.total)} versions made.</p>`);
        } else if (test.ready < test.total) {
          $$renderer3.push(`<!--[1--><button type="button" class="text-link mx-auto">Some versions are missing. Get them</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--></div></section> `);
        OriginalTextDrawer($$renderer3, {
          title: item().title,
          originalText: item().original ?? "",
          get open() {
            return originalOpen;
          },
          set open($$value) {
            originalOpen = $$value;
            $$settled = false;
          }
        });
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
