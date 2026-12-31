import { f as bind_props, a as attr, g as ensure_array_like, e as escape_html, h as head, i as attr_class, d as derived, c as stringify } from "../../../chunks/root.js";
import { b as base } from "../../../chunks/server.js";
import "../../../chunks/url.js";
import "@sveltejs/kit/internal/server";
import { h as formatQuantity, z as matchDietaryExclusions, y as canCheckDiet } from "../../../chunks/cooking-format-core.js";
import { h as householdStore, S as ScreenBar, b as weekDates, A as ArtCard, a as weekLabel } from "../../../chunks/week-label.js";
import { D as DietNote } from "../../../chunks/DietNote.js";
import "../../../chunks/client.js";
import { g as groceryListStore, w as weeklyPlanStore, a as getMondayIso, s as shiftWeekIso } from "../../../chunks/grocery-list.svelte.js";
import { D as Dialog, I as Icon } from "../../../chunks/Dialog.js";
import { S as Segmented } from "../../../chunks/Segmented.js";
import { f as formatMinutesLabel } from "../../../chunks/recipe-view-model.js";
import { p as photos } from "../../../chunks/photos.svelte.js";
import { r as recipeIndexStore } from "../../../chunks/recipe-index.svelte.js";
async function changePlan(change) {
  const week = weeklyPlanStore.weekStartDate;
  const meals = await change();
  groceryListStore.syncFromPlan(meals, householdStore.pantryStaples, week).catch(() => {
  });
  return meals;
}
function peopleFor(multiplier, serves) {
  return serves === null ? null : serves * multiplier;
}
function peopleText(multiplier, serves) {
  const people = peopleFor(multiplier, serves);
  return people === null ? `${formatQuantity(multiplier)}×` : formatQuantity(Math.round(people * 4) / 4);
}
const SAVE_DELAY_MS = 700;
function createPeopleSaver(onerror) {
  let unsaved = null;
  let timer;
  async function flush() {
    clearTimeout(timer);
    const wanted = unsaved;
    if (!wanted) return;
    if (wanted.week !== weeklyPlanStore.weekStartDate) {
      unsaved = null;
      return;
    }
    try {
      await changePlan(() => weeklyPlanStore.setMultiplier(wanted.recipeId, wanted.multiplier));
    } catch (err) {
      onerror(err instanceof Error ? err.message : "Could not save the number of people.");
    } finally {
      if (unsaved === wanted) unsaved = null;
    }
  }
  return {
    /** The number she just chose for this dinner, or null when nothing is waiting to be saved. */
    multiplierFor(recipeId) {
      return unsaved?.recipeId === recipeId ? unsaved.multiplier : null;
    },
    set(recipeId, multiplier) {
      if (unsaved && unsaved.recipeId !== recipeId) void flush();
      unsaved = { recipeId, week: weeklyPlanStore.weekStartDate, multiplier };
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    flush
  };
}
const DAYS = [
  { key: "mon", short: "Mon", name: "Monday" },
  { key: "tue", short: "Tue", name: "Tuesday" },
  { key: "wed", short: "Wed", name: "Wednesday" },
  { key: "thu", short: "Thu", name: "Thursday" },
  { key: "fri", short: "Fri", name: "Friday" },
  { key: "sat", short: "Sat", name: "Saturday" },
  { key: "sun", short: "Sun", name: "Sunday" }
];
function DinnerSheet($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { open = false, meal, title, onlateproblem } = $$props;
    let busy = false;
    let error = null;
    const peopleSaver = createPeopleSaver((message) => {
      if (open) error = message;
      else onlateproblem(message);
    });
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      {
        let footer = function($$renderer4) {
          $$renderer4.push(`<button type="button" class="btn-main w-full">Done</button>`);
        };
        Dialog($$renderer3, {
          variant: "sheet",
          title,
          onclose: () => void peopleSaver.flush(),
          get open() {
            return open;
          },
          set open($$value) {
            open = $$value;
            $$settled = false;
          },
          footer,
          children: ($$renderer4) => {
            if (meal) {
              $$renderer4.push(`<!--[0--><div class="space-y-5">`);
              if (error) {
                $$renderer4.push(`<!--[0--><p role="alert" class="alert-box">${escape_html(error)}</p>`);
              } else {
                $$renderer4.push("<!--[-1-->");
              }
              $$renderer4.push(`<!--]--> <section aria-label="Which day?"><h2 class="part-title mb-2.5">Which day?</h2> <div class="flex flex-wrap gap-2"><button type="button" class="chip"${attr("aria-pressed", !meal.day)}${attr("disabled", busy, true)}>Any day</button> <!--[-->`);
              const each_array = ensure_array_like(DAYS);
              for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
                let day = each_array[$$index];
                $$renderer4.push(`<button type="button" class="chip"${attr("aria-label", day.name)}${attr("aria-pressed", meal.day === day.key)}${attr("disabled", busy, true)}>${escape_html(day.short)}</button>`);
              }
              $$renderer4.push(`<!--]--></div></section> <section aria-label="How many people?"><h2 class="part-title mb-2">${escape_html("How many people?")}</h2> <div class="flex min-h-[48px] items-center">`);
              {
                $$renderer4.push("<!--[-1-->");
              }
              $$renderer4.push(`<!--]--></div></section> <div class="grid gap-2.5"><button type="button" class="btn-second"${attr("disabled", busy, true)}>${escape_html(meal.isCooked ? "Not cooked yet" : "Mark as cooked")}</button> <button type="button" class="btn-second"${attr("disabled", busy, true)}>Take off the week</button></div></div>`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]-->`);
          },
          $$slots: { footer: true, default: true }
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
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const thisWeek = getMondayIso();
    const weekChoices = [
      { value: thisWeek, label: "This week" },
      { value: shiftWeekIso(thisWeek, 1), label: "Next week" }
    ];
    let openDinner = false;
    let openId = null;
    let lateProblem = null;
    const week = derived(() => weeklyPlanStore.weekStartDate);
    const meals = derived(() => weeklyPlanStore.meals);
    const problem = derived(() => lateProblem ?? weeklyPlanStore.error);
    const openMeal = derived(() => meals().find((meal) => meal.recipeId === openId));
    const isScaled = (meal) => Math.abs(meal.servingsMultiplier - 1) > 1e-6;
    let servesById = {};
    function amountText(meal) {
      if (!isScaled(meal)) return "";
      const serves = servesById[meal.recipeId];
      if (!serves) return `${formatQuantity(meal.servingsMultiplier)}× the recipe`;
      const people = peopleText(meal.servingsMultiplier, serves);
      return `for ${people} ${people === "1" ? "person" : "people"}`;
    }
    const dayIndex = (meal) => {
      const index = DAYS.findIndex((day) => day.key === meal.day);
      return index === -1 ? DAYS.length : index;
    };
    const dinners = derived(() => {
      const avoids = householdStore.dietaryExclusions;
      return [...meals()].sort((a, b) => dayIndex(a) - dayIndex(b) || (a.addedAt ?? "").localeCompare(b.addedAt ?? "")).map((meal) => {
        const entry = recipeIndexStore.entriesById[meal.recipeId];
        const handsOn = formatMinutesLabel(entry?.activeMinutes);
        return {
          meal,
          title: entry?.title ?? "Recipe",
          photo: photos.pick(entry?.thumbUrl, entry?.imageUrl),
          note: [handsOn && `${handsOn} hands-on`, amountText(meal)].filter(Boolean),
          day: DAYS.find((day) => day.key === meal.day),
          avoided: entry && avoids.length > 0 ? matchDietaryExclusions(entry.ingredientNames, entry.tags, avoids, entry.allergens) : [],
          dietNotChecked: avoids.length > 0 && !canCheckDiet(entry?.ingredientNames ?? [])
        };
      });
    });
    const toCook = derived(() => dinners().filter((dinner) => !dinner.meal.isCooked));
    const cooked = derived(() => dinners().filter((dinner) => dinner.meal.isCooked));
    const count = derived(() => `${toCook().length} ${toCook().length === 1 ? "dinner" : "dinners"}`);
    function dinnerRow($$renderer3, dinner) {
      $$renderer3.push(`<li class="flex items-center gap-3 border-b border-gold py-[11px]"><a${attr("href", `${stringify(base)}/recipes/${stringify(dinner.meal.recipeId)}`)} class="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge">`);
      if (dinner.photo) {
        $$renderer3.push(`<!--[0--><img${attr("src", dinner.photo)} alt="" width="60" height="60" loading="lazy" decoding="async" class="h-[60px] w-[60px] shrink-0 rounded-xl bg-soft object-cover" onerror="this.__e=event"/>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> <span class="min-w-0 flex-1"><span${attr_class(`block break-words font-serif text-[20px] font-semibold leading-[1.18] ${dinner.meal.isCooked ? "text-muted line-through" : "text-heading"}`)}>${escape_html(dinner.title)}</span> `);
      if (dinner.note.length > 0) {
        $$renderer3.push(`<!--[0--><span class="mt-[3px] block text-[15.5px] leading-snug text-muted"><!--[-->`);
        const each_array = ensure_array_like(dinner.note);
        for (let index = 0, $$length = each_array.length; index < $$length; index++) {
          let part = each_array[index];
          $$renderer3.push(`<!---->${escape_html(index > 0 ? " " : "")}<span class="whitespace-nowrap">${escape_html(part)}${escape_html(index < dinner.note.length - 1 ? " ·" : "")}</span>`);
        }
        $$renderer3.push(`<!--]--></span>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (dinner.avoided.length > 0) {
        $$renderer3.push(`<!--[0--><span class="mt-1 inline-block rounded-lg bg-warn px-2 py-0.5 text-[15px] font-semibold leading-snug text-ink">Contains ${escape_html(dinner.avoided.join(", "))}</span>`);
      } else if (dinner.dietNotChecked) {
        $$renderer3.push(`<!--[1--><span class="block text-[15.5px] leading-snug text-muted">Not checked for foods you avoid</span>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--></span></a> <button type="button"${attr("aria-label", `${stringify(dinner.title)}: ${stringify(dinner.meal.isCooked ? "cooked" : dinner.day?.name ?? "any day")}. Change the day, people or take it off.`)}${attr_class(`min-h-[44px] w-[92px] shrink-0 rounded-full border-[1.5px] text-[15.5px] font-semibold transition-colors hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge ${dinner.day && !dinner.meal.isCooked ? "border-select bg-soft text-heading" : "border-dashed border-edge text-muted"}`)}>${escape_html(dinner.meal.isCooked ? "Cooked" : dinner.day?.short ?? "Any day")}</button></li>`);
    }
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      head("16u7dbs", $$renderer3, ($$renderer4) => {
        $$renderer4.title(($$renderer5) => {
          $$renderer5.push(`<title>Plan · Our Table</title>`);
        });
      });
      ScreenBar($$renderer3, { title: "Plan" });
      $$renderer3.push(`<!----> <main${attr_class(`mx-auto max-w-2xl px-4 pt-3.5 sm:px-6 ${meals().length > 0 ? "pb-[calc(var(--tabs-height)+7rem)]" : "pb-[calc(var(--tabs-height)+1.5rem)]"}`)}>`);
      Segmented($$renderer3, {
        label: "Week",
        options: weekChoices,
        value: weekChoices.some((choice) => choice.value === week()) ? week() : null,
        onchoose: (value) => weeklyPlanStore.setWeek(value)
      });
      $$renderer3.push(`<!----> <div class="mt-1 flex min-h-[48px] items-center justify-between gap-2"><p class="text-[16px] font-bold text-heading" role="status">${escape_html(weeklyPlanStore.loading ? "" : count())}</p> <div class="-mr-2.5 flex items-center text-[16px] text-muted"><button type="button" aria-label="The week before" class="inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge">`);
      Icon($$renderer3, { name: "left", class: "h-5 w-5" });
      $$renderer3.push(`<!----></button> <span>${escape_html(weekDates(week()))}</span> <button type="button" aria-label="The week after" class="inline-flex h-11 w-11 items-center justify-center rounded-full text-heading hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-edge">`);
      Icon($$renderer3, { name: "right", class: "h-5 w-5" });
      $$renderer3.push(`<!----></button></div></div> `);
      if (problem()) {
        $$renderer3.push(`<!--[0--><p role="alert" class="alert-box mb-3">${escape_html(problem())}</p>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      if (weeklyPlanStore.loading && meals().length === 0) {
        $$renderer3.push("<!--[0-->");
        if (!weeklyPlanStore.error) {
          $$renderer3.push(`<!--[0--><p role="status" class="pt-8 text-center text-[18px] text-muted">Opening the week…</p>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]-->`);
      } else if (meals().length === 0) {
        $$renderer3.push(`<!--[1--><div class="pt-1.5">`);
        ArtCard($$renderer3, {
          title: "No dinners yet",
          text: `Pick a few for ${stringify(weekLabel(week()))}. You can choose the days later.`,
          children: ($$renderer4) => {
            $$renderer4.push(`<a${attr("href", `${stringify(base)}/`)} class="btn-main">Choose dinners</a>`);
          }
        });
        $$renderer3.push(`<!----></div>`);
      } else {
        $$renderer3.push("<!--[-1-->");
        DietNote($$renderer3, {});
        $$renderer3.push(`<!----> <ul aria-label="Dinners"><!--[-->`);
        const each_array_1 = ensure_array_like(toCook());
        for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
          let dinner = each_array_1[$$index_1];
          dinnerRow($$renderer3, dinner);
        }
        $$renderer3.push(`<!--]--></ul> `);
        if (cooked().length > 0) {
          $$renderer3.push(`<!--[0--><h2 class="part-title pb-1 pt-5">Cooked</h2> <ul aria-label="Cooked"><!--[-->`);
          const each_array_2 = ensure_array_like(cooked());
          for (let $$index_2 = 0, $$length = each_array_2.length; $$index_2 < $$length; $$index_2++) {
            let dinner = each_array_2[$$index_2];
            dinnerRow($$renderer3, dinner);
          }
          $$renderer3.push(`<!--]--></ul>`);
        } else {
          $$renderer3.push("<!--[-1-->");
        }
        $$renderer3.push(`<!--]--> <a${attr("href", `${stringify(base)}/shop`)} class="btn-second mt-[18px] flex !min-h-[54px]">See the shopping list</a>`);
      }
      $$renderer3.push(`<!--]--></main> `);
      if (meals().length > 0) {
        $$renderer3.push(`<!--[0--><div class="foot"><a${attr("href", `${stringify(base)}/`)} class="btn-main mx-auto flex max-w-2xl">Choose more dinners</a></div>`);
      } else {
        $$renderer3.push("<!--[-1-->");
      }
      $$renderer3.push(`<!--]--> `);
      DinnerSheet($$renderer3, {
        meal: openMeal(),
        title: "Dinner",
        onlateproblem: (message) => lateProblem = message,
        get open() {
          return openDinner;
        },
        set open($$value) {
          openDinner = $$value;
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
