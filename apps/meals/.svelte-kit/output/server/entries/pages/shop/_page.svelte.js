import { f as bind_props, a as attr, d as derived, g as ensure_array_like, e as escape_html, h as head, c as stringify, i as attr_class } from "../../../chunks/root.js";
import { b as base } from "../../../chunks/server.js";
import "../../../chunks/url.js";
import "@sveltejs/kit/internal/server";
import { q as classifyAisle } from "../../../chunks/cooking-format-core.js";
import { d as describeGroceryItem, g as groceryListStore, w as weeklyPlanStore, f as findMealsNotOnList, b as groupGroceryItemsByAisle } from "../../../chunks/grocery-list.svelte.js";
import { h as householdStore, S as ScreenBar, A as ArtCard, a as weekLabel, w as weekTitle } from "../../../chunks/week-label.js";
import { D as Dialog, I as Icon } from "../../../chunks/Dialog.js";
import { W as WeekSheet, s as shortDishNames } from "../../../chunks/WeekSheet.js";
import "../../../chunks/client.js";
import "firebase/auth";
import "@sveltejs/kit/internal";
import "../../../chunks/utils.js";
import "../../../chunks/exports.js";
import "../../../chunks/state.svelte.js";
import { r as recipeIndexStore } from "../../../chunks/recipe-index.svelte.js";
function AddItemSheet($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { open = false } = $$props;
    let name = "";
    let amount = "";
    let chosenAisle = null;
    const aisles = derived(() => {
      const seen = /* @__PURE__ */ new Map();
      for (const aisle of [...householdStore.aisleOrder, "Other"]) {
        const label = aisle.trim();
        if (label && !seen.has(label.toLowerCase())) seen.set(label.toLowerCase(), label);
      }
      return [...seen.values()];
    });
    const guess = derived(() => {
      const wanted = name.trim() ? classifyAisle(name).toLowerCase() : "other";
      return aisles().find((aisle) => aisle.toLowerCase() === wanted) ?? aisles()[aisles().length - 1];
    });
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      Dialog($$renderer3, {
        variant: "sheet",
        title: "Add an item",
        get open() {
          return open;
        },
        set open($$value) {
          open = $$value;
          $$settled = false;
        },
        children: ($$renderer4) => {
          $$renderer4.push(`<form class="space-y-4">`);
          {
            $$renderer4.push("<!--[-1-->");
          }
          $$renderer4.push(`<!--]--> <div class="grid grid-cols-[minmax(0,1fr)_104px] gap-2.5"><div><label for="item-name" class="field-label">What do you need?</label> <input id="item-name"${attr("value", name)} type="text" autocomplete="off" enterkeyhint="done" maxlength="120" placeholder="Paper towels" class="field"/></div> <div><label for="item-amount" class="field-label">How much?</label> <input id="item-amount"${attr("value", amount)} type="text" autocomplete="off" maxlength="60" placeholder="2" class="field"/></div></div> <div><label for="item-aisle" class="field-label">Aisle</label> `);
          $$renderer4.select(
            {
              id: "item-aisle",
              class: "field",
              value: chosenAisle ?? guess(),
              onchange: (event) => chosenAisle = event.currentTarget.value
            },
            ($$renderer5) => {
              $$renderer5.push(`<!--[-->`);
              const each_array = ensure_array_like(aisles());
              for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
                let aisle = each_array[$$index];
                $$renderer5.option({ value: aisle }, ($$renderer6) => {
                  $$renderer6.push(`${escape_html(aisle)}`);
                });
              }
              $$renderer5.push(`<!--]-->`);
            }
          );
          $$renderer4.push(`</div> <p role="status" class="min-h-[1.5em] text-[16px] text-muted">${escape_html("")}</p> <div class="grid grid-cols-[130px_minmax(0,1fr)] gap-2.5"><button type="button" class="btn-second !min-h-[54px]">${escape_html("Cancel")}</button> <button type="submit" class="btn-main"${attr("disabled", !name.trim(), true)}>${escape_html("Add to the list")}</button></div></form>`);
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
function PantryCheck($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { open = false, items, shortName } = $$props;
    let asked = [];
    let answers = {};
    let busy = false;
    const answered = derived(() => Object.keys(answers).length);
    function buttons($$renderer3) {
      $$renderer3.push(`<div class="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 whitespace-nowrap"><button type="button" class="btn-second !min-h-[54px]"${attr("disabled", answered() === asked.length, true)}>${escape_html(answered() === 0 ? "Have it all" : "Have the rest")}</button> <button type="button" class="btn-main"${attr("disabled", busy, true)}>Done</button></div>`);
    }
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      Dialog($$renderer3, {
        title: "Check the pantry",
        footer: buttons,
        get open() {
          return open;
        },
        set open($$value) {
          open = $$value;
          $$settled = false;
        },
        children: ($$renderer4) => {
          {
            $$renderer4.push("<!--[-1-->");
            {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--> <p role="status" class="text-[16px] font-bold text-heading">${escape_html(answered())} of ${escape_html(asked.length)} checked</p> <ul><!--[-->`);
            const each_array = ensure_array_like(asked);
            for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
              let item = each_array[$$index];
              $$renderer4.push(`<li class="border-b border-gold py-[13px]"><p class="text-[19px] font-bold leading-tight text-heading">${escape_html(item.displayName.charAt(0).toUpperCase() + item.displayName.slice(1))}</p> <p class="mt-0.5 text-[15.5px] leading-snug text-muted">${escape_html(describeGroceryItem(item, shortName))}</p> <div class="mt-2.5 grid grid-cols-2 gap-2.5" role="group"${attr("aria-label", item.displayName)}><button type="button" class="chip justify-center"${attr("aria-pressed", answers[item.key] === "have")}${attr("disabled", busy, true)}>Have it</button> <button type="button" class="chip justify-center"${attr("aria-pressed", answers[item.key] === "need")}${attr("disabled", busy, true)}>Need it</button></div></li>`);
            }
            $$renderer4.push(`<!--]--></ul>`);
          }
          $$renderer4.push(`<!--]-->`);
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
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let choosingWeek = false;
    let pantryOpen = false;
    let addOpen = false;
    let showPantry = false;
    let busyItemKey = null;
    let loadedRecipes = {};
    let resolvedRecipeIds = [];
    let recipeSubError = null;
    const activeWeekStart = derived(() => weeklyPlanStore.weekStartDate);
    const normalizingPlannedCount = derived(() => Object.values(loadedRecipes).filter((doc) => doc.normalizationStatus === "pending" || doc.normalizationStatus === "processing").length);
    const mealsNotOnList = derived(() => findMealsNotOnList(weeklyPlanStore.meals, loadedRecipes, resolvedRecipeIds).map((meal) => ({
      ...meal,
      title: meal.title || recipeIndexStore.entriesById[meal.recipeId]?.title || "One planned recipe"
    })));
    const unreviewedStaples = derived(() => groceryListStore.items.filter((item) => !item.isManual && item.isPantryStaple && !item.pantrySweepReviewed && !item.isChecked && !item.isPantrySkipped));
    const listItems = derived(() => groceryListStore.items.filter((item) => !item.isPantrySkipped));
    const inCart = derived(() => listItems().filter((item) => item.isChecked).length);
    const inPantry = derived(() => groceryListStore.items.filter((item) => item.isPantrySkipped));
    const shortName = derived(() => shortDishNames(groceryListStore.items.flatMap((item) => item.sourceBreakdown.map((source) => source.recipeTitle?.trim() ?? ""))));
    const aisles = derived(() => groupGroceryItemsByAisle(listItems(), householdStore.aisleOrder).map((group) => ({
      aisle: group.aisle,
      items: group.items.map((item) => ({ item, detail: describeGroceryItem(item, shortName()) }))
    })));
    const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    const uncookedMealCount = derived(() => weeklyPlanStore.meals.filter((meal) => !meal.isCooked).length);
    const problem = derived(() => groceryListStore.generationError ?? groceryListStore.error ?? recipeSubError);
    const working = derived(() => groceryListStore.loading || groceryListStore.generating);
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      head("a8yt2h", $$renderer3, ($$renderer4) => {
        $$renderer4.title(($$renderer5) => {
          $$renderer5.push(`<title>Shop · Our Table</title>`);
        });
      });
      {
        let action = function($$renderer4) {
          $$renderer4.push(`<button type="button"${attr("aria-label", `${stringify(weekTitle(activeWeekStart()))}. Change the week.`)} class="bar-button bar-button-outline">${escape_html(weekTitle(activeWeekStart()))}</button>`);
        };
        ScreenBar($$renderer3, { title: "Shop", action });
      }
      $$renderer3.push(`<!----> <main class="mx-auto max-w-5xl px-4 pb-[calc(var(--tabs-height)+7rem)] pt-3.5 sm:px-6"><div class="space-y-3 empty:hidden">`);
      if (problem()) {
        $$renderer3.push(`<!--[0--><div role="alert" class="alert-box"><p>${escape_html(problem())}</p> `);
        if (groceryListStore.generationError && uncookedMealCount() > 0) {
          $$renderer3.push(`<!--[0--><button type="button" class="text-link"${attr("disabled", groceryListStore.generating, true)}>Try again</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--></div>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (mealsNotOnList().length > 0) {
        $$renderer3.push(`<!--[0--><section aria-label="Recipes not on this list" class="alert-box"><h2 class="part-title">Not on this list yet</h2> <ul class="mt-1 space-y-1"><!--[-->`);
        const each_array = ensure_array_like(mealsNotOnList());
        for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
          let meal = each_array[$$index];
          $$renderer3.push(`<li>`);
          if (meal.reason === "not-found") {
            $$renderer3.push(`<!--[0--><strong>${escape_html(meal.title)}</strong> can't be found, so its food isn't here. <a${attr("href", `${stringify(base)}/plan`)} class="text-link">Open Plan</a>`);
          } else if (meal.reason === "formatting") {
            $$renderer3.push(`<!--[1--><strong>${escape_html(meal.title)}</strong> is still being put in your format. Its food will be added
                when that's done.`);
          } else {
            $$renderer3.push(`<!--[-1--><strong>${escape_html(meal.title)}</strong> has no ingredients saved, so its food isn't here. <a${attr("href", `${stringify(base)}/recipes/${stringify(meal.recipeId)}`)} class="text-link">Open recipe</a>`);
          }
          $$renderer3.push(`<!--]--></li>`);
        }
        $$renderer3.push(`<!--]--></ul></section>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (unreviewedStaples().length > 0) {
        $$renderer3.push(`<!--[0--><button type="button" class="flex w-full items-center justify-between gap-3 rounded-2xl border-[1.5px] border-edge bg-card px-3.5 py-3 text-left transition-colors hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"><span><span class="block text-[17px] font-bold leading-snug text-heading">Check the pantry first</span> <span class="block text-[15.5px] leading-snug text-muted">${escape_html(unreviewedStaples().length)}
            ${escape_html(unreviewedStaples().length === 1 ? "thing" : "things")} you may already have</span></span> `);
        Icon($$renderer3, { name: "right", class: "h-6 w-6 text-heading" });
        $$renderer3.push(`<!----></button>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--></div> `);
      if (working() && listItems().length === 0) {
        $$renderer3.push(`<!--[0--><p role="status" class="pt-10 text-center text-[18px] text-muted">${escape_html(groceryListStore.generating ? "Putting your list together…" : "Opening your list…")}</p>`);
      } else if (groceryListStore.items.length === 0) {
        $$renderer3.push(`<!--[1--><div class="pt-1.5">`);
        if (uncookedMealCount() === 0) {
          $$renderer3.push("<!--[0-->");
          ArtCard($$renderer3, {
            title: "Nothing to buy yet",
            text: "Choose dinners and the list fills in.",
            children: ($$renderer4) => {
              $$renderer4.push(`<a${attr("href", `${stringify(base)}/`)} class="btn-main">Choose dinners</a> <button type="button" class="btn-second !min-h-[54px]">Add an item</button>`);
            }
          });
        } else if (!problem() && mealsNotOnList().length === 0) {
          $$renderer3.push(`<!--[1--><p role="status" class="pt-8 text-center text-[18px] text-muted">Your dinners for ${escape_html(weekLabel(activeWeekStart()))} don't need anything.</p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--></div>`);
      } else {
        $$renderer3.push(`<!--[-1--><div class="flex min-h-[44px] items-center justify-between gap-3 text-[16px]" role="status"><p class="font-bold text-heading">`);
        if (listItems().length > 0 && inCart() === listItems().length) {
          $$renderer3.push(`<!--[0-->Everything is in the cart`);
        } else {
          $$renderer3.push(`<!--[-1-->${escape_html(listItems().length)} ${escape_html(listItems().length === 1 ? "thing" : "things")}`);
        }
        $$renderer3.push(`<!--]--></p> <p class="text-muted">`);
        if (groceryListStore.generating) {
          $$renderer3.push(`<!--[0-->Updating…`);
        } else if (inCart() > 0) {
          $$renderer3.push(`<!--[1-->${escape_html(inCart())} in the cart`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--></p></div> <div class="gap-x-9 min-[680px]:columns-2"><!--[-->`);
        const each_array_1 = ensure_array_like(aisles());
        for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
          let aisle = each_array_1[$$index_2];
          $$renderer3.push(`<section${attr("aria-label", aisle.aisle)} class="break-inside-avoid pb-3"><div class="flex items-baseline justify-between border-b-[1.5px] border-edge pb-1.5 pt-1"><h2 class="text-[22px] font-semibold leading-tight">${escape_html(aisle.aisle)}</h2> <span class="text-[16px] text-muted">${escape_html(aisle.items.length)}</span></div> <ul><!--[-->`);
          const each_array_2 = ensure_array_like(aisle.items);
          for (let $$index_1 = 0, $$length2 = each_array_2.length; $$index_1 < $$length2; $$index_1++) {
            let { item, detail } = each_array_2[$$index_1];
            $$renderer3.push(`<li class="flex items-center border-b border-gold"><button type="button"${attr("aria-pressed", item.isChecked)}${attr("disabled", busyItemKey === item.key, true)} class="grid min-h-[56px] min-w-0 flex-1 grid-cols-[32px_minmax(0,1fr)] items-center gap-3.5 py-[11px] text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge disabled:opacity-60"><span${attr_class(`flex h-8 w-8 items-center justify-center rounded-[9px] border-[2.5px] ${item.isChecked ? "border-select bg-select text-on-select" : "border-heading"}`)} aria-hidden="true">`);
            if (item.isChecked) {
              $$renderer3.push("<!--[0-->");
              Icon($$renderer3, { name: "check", class: "h-5 w-5 [stroke-width:3]" });
            } else {
              $$renderer3.push("<!--[-1-->");
            }
            $$renderer3.push(`<!--]--></span> <span${attr_class(`min-w-0 break-words ${item.isChecked ? "line-through" : ""}`)}><span${attr_class(`block text-[19px] leading-tight ${item.isChecked ? "text-muted" : "font-bold text-heading"}`)}>${escape_html(capital(item.displayName))}</span> `);
            if (detail) {
              $$renderer3.push(`<!--[0--><span class="mt-0.5 block text-[15.5px] leading-snug text-muted">${escape_html(detail)}</span>`);
            } else {
              $$renderer3.push("<!--[-1-->");
            }
            $$renderer3.push(`<!--]--> `);
            if (item.addedDeltaText && !item.isChecked) {
              $$renderer3.push(`<!--[0--><span class="mt-1 inline-block rounded-lg bg-warn px-2 py-0.5 text-[15px] font-semibold leading-snug text-ink">${escape_html(item.addedDeltaText)}</span>`);
            } else {
              $$renderer3.push("<!--[-1-->");
            }
            $$renderer3.push(`<!--]--></span></button> `);
            if (item.isManual) {
              $$renderer3.push(`<!--[0--><button type="button"${attr("aria-label", `Remove ${stringify(item.displayName)}`)}${attr("disabled", busyItemKey === item.key, true)} class="-mr-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge disabled:opacity-60">`);
              Icon($$renderer3, { name: "close", class: "h-5 w-5" });
              $$renderer3.push(`<!----></button>`);
            } else {
              $$renderer3.push("<!--[-1-->");
            }
            $$renderer3.push(`<!--]--></li>`);
          }
          $$renderer3.push(`<!--]--></ul></section>`);
        }
        $$renderer3.push(`<!--]--></div> `);
        if (inPantry().length > 0) {
          $$renderer3.push(`<!--[0--><section aria-label="Already in the pantry" class="mt-1"><button type="button"${attr("aria-expanded", showPantry)} class="flex min-h-[52px] w-full items-center justify-between gap-3 border-b-[1.5px] border-edge text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge"><span class="font-serif text-[22px] font-semibold leading-tight text-heading">Already in the pantry <span class="font-sans text-[16px] font-normal text-muted">${escape_html(inPantry().length)}</span></span> `);
          Icon($$renderer3, {
            name: "down",
            class: "h-5 w-5 text-heading"
          });
          $$renderer3.push(`<!----></button> `);
          {
            $$renderer3.push("<!--[-1-->");
          }
          $$renderer3.push(`<!--]--></section>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (normalizingPlannedCount() > 0) {
          $$renderer3.push(`<!--[0--><p class="mt-4 text-[16px] leading-snug text-muted">${escape_html(normalizingPlannedCount() === 1 ? "One recipe is" : `${normalizingPlannedCount()} recipes are`)} still
        being put in your format. The list updates by itself.</p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> `);
        if (groceryListStore.smartStoreUnitsEnabled && uncookedMealCount() > 0) {
          $$renderer3.push(`<!--[0--><button type="button" class="text-link mt-3"${attr("disabled", groceryListStore.generating, true)}>${escape_html(groceryListStore.generating ? "Updating the list…" : "Refresh list")}</button>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]-->`);
      }
      $$renderer3.push(`<!--]--></main> `);
      if (groceryListStore.items.length > 0 || uncookedMealCount() > 0) {
        $$renderer3.push(`<!--[0--><div class="foot"><button type="button" class="btn-main mx-auto flex w-full max-w-2xl">Add an item</button></div>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      WeekSheet($$renderer3, {
        get open() {
          return choosingWeek;
        },
        set open($$value) {
          choosingWeek = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!----> `);
      AddItemSheet($$renderer3, {
        get open() {
          return addOpen;
        },
        set open($$value) {
          addOpen = $$value;
          $$settled = false;
        }
      });
      $$renderer3.push(`<!----> `);
      PantryCheck($$renderer3, {
        items: unreviewedStaples(),
        shortName: shortName(),
        get open() {
          return pantryOpen;
        },
        set open($$value) {
          pantryOpen = $$value;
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
