import { c as bind_props, f as ensure_array_like, d as derived, a as attr, e as escape_html } from "./root.js";
import { w as weeklyPlanStore, a as getMondayIso, s as shiftWeekIso } from "./grocery-list.svelte.js";
import { w as weekTitle, b as weekDates } from "./week-label.js";
import { D as Dialog, I as Icon } from "./Dialog.js";
const JOINERS = /\s(?:with|and|in|on|over|from|for|w\/)\s|\s*[,:;(&+]|\s[-–—]\s/i;
const words = (text) => text.trim().split(/\s+/).filter(Boolean);
function shortDishName(title) {
  const all = words(title);
  if (all.length <= 3) return all.join(" ");
  const main = words(title.split(JOINERS)[0]);
  return main.length >= 2 ? main.slice(-2).join(" ") : all.slice(0, 3).join(" ");
}
function shortDishNames(titles) {
  const owner = /* @__PURE__ */ new Map();
  for (const title of new Set(titles)) {
    const name = shortDishName(title).toLowerCase();
    owner.set(name, owner.has(name) ? null : title);
  }
  return (title) => {
    const name = shortDishName(title);
    return owner.get(name.toLowerCase()) === title ? name : title;
  };
}
function WeekSheet($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { open = false } = $$props;
    const weeks = derived(() => {
      if (!open) return [];
      const today = getMondayIso();
      const near = [0, 1, 2, -1].map((weeks2) => shiftWeekIso(today, weeks2));
      return [.../* @__PURE__ */ new Set([...near, weeklyPlanStore.weekStartDate])].sort();
    });
    let $$settled = true;
    let $$inner_renderer;
    function $$render_inner($$renderer3) {
      Dialog($$renderer3, {
        variant: "sheet",
        title: "Which week?",
        get open() {
          return open;
        },
        set open($$value) {
          open = $$value;
          $$settled = false;
        },
        children: ($$renderer4) => {
          $$renderer4.push(`<ul class="border-t border-gold"><!--[-->`);
          const each_array = ensure_array_like(weeks());
          for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
            let week = each_array[$$index];
            $$renderer4.push(`<li class="border-b border-gold"><button type="button"${attr("aria-pressed", week === weeklyPlanStore.weekStartDate)} class="flex min-h-[60px] w-full items-center justify-between gap-3 py-2 text-left focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-3px] focus-visible:outline-edge"><span><span class="block text-[18px] font-bold leading-tight text-heading">${escape_html(weekTitle(week))}</span> <span class="text-[16px] leading-tight text-muted">${escape_html(weekDates(week))}</span></span> `);
            if (week === weeklyPlanStore.weekStartDate) {
              $$renderer4.push(`<!--[0--><span class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-select text-on-select">`);
              Icon($$renderer4, { name: "check", class: "h-5 w-5" });
              $$renderer4.push(`<!----></span>`);
            } else {
              $$renderer4.push("<!--[-1-->");
            }
            $$renderer4.push(`<!--]--></button></li>`);
          }
          $$renderer4.push(`<!--]--></ul>`);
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
export {
  WeekSheet as W,
  shortDishNames as s
};
