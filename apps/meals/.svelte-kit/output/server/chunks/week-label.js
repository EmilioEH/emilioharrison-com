import { d as derived, a as attr, e as escape_html, c as stringify, g as ensure_array_like, i as attr_class } from "./root.js";
import { D as DEFAULT_PANTRY_STAPLES, F as DEFAULT_AISLE_ORDER } from "./cooking-format-core.js";
import "./client.js";
import { b as base } from "./server.js";
import "./url.js";
import "@sveltejs/kit/internal/server";
import { p as page } from "./index.js";
import { I as Icon } from "./Dialog.js";
import { a as getMondayIso } from "./grocery-list.svelte.js";
const settingsPanel = { open: false };
const TABS = [
  { icon: "recipes", label: "Recipes", href: `${base}/` },
  { icon: "plan", label: "Plan", href: `${base}/plan` },
  { icon: "shop", label: "Shop", href: `${base}/shop` }
];
function isOpen(href, pathname) {
  if (href === `${base}/`) return pathname === base || pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
const tabsFor = (pathname) => TABS.map((tab) => ({ ...tab, open: isOpen(tab.href, pathname) }));
const dietaryExclusions = derived(() => []);
const aisleOrder = derived(() => [...DEFAULT_AISLE_ORDER]);
const pantryStaples = derived(() => [...DEFAULT_PANTRY_STAPLES]);
const householdStore = {
  get dietaryExclusions() {
    return dietaryExclusions();
  },
  get aisleOrder() {
    return aisleOrder();
  },
  get pantryStaples() {
    return pantryStaples();
  }
};
function ArtCard($$renderer, $$props) {
  let { title, text, children } = $$props;
  $$renderer.push(`<section class="mx-auto max-w-lg overflow-hidden rounded-[20px] border-[1.5px] border-edge bg-card text-center"><img${attr("src", `${stringify(base)}/art-herbs.webp`)} alt="" width="1100" height="243" class="h-[136px] w-full object-cover min-[680px]:h-[150px]"/> <div class="px-5 pb-[22px] pt-5"><h2 class="text-[29px] font-semibold leading-tight">${escape_html(title)}</h2> <p class="mx-auto mt-2 max-w-sm text-balance text-[18px] leading-snug text-muted">${escape_html(text)}</p> `);
  if (children) {
    $$renderer.push(`<!--[0--><div class="mt-5 grid gap-2.5">`);
    children($$renderer);
    $$renderer.push(`<!----></div>`);
  } else {
    $$renderer.push("<!--[-1-->");
  }
  $$renderer.push(`<!--]--></div></section>`);
}
function ScreenBar($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { title, action } = $$props;
    const tabs = derived(() => tabsFor(page.url.pathname));
    $$renderer2.push(`<header class="sticky top-0 z-20 border-b-[3px] border-edge bg-bar pt-[env(safe-area-inset-top)] text-on-bar"><div class="mx-auto flex h-[60px] max-w-5xl items-center gap-2 pl-4 pr-1.5 sm:pl-6 sm:pr-3.5"><h1 class="mr-auto text-[32px] font-semibold leading-none !text-on-bar">${escape_html(title)}</h1> <nav class="hidden items-center gap-1 md:flex" aria-label="Primary"><!--[-->`);
    const each_array = ensure_array_like(tabs());
    for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
      let tab = each_array[$$index];
      $$renderer2.push(`<a${attr("href", tab.href)}${attr("aria-current", tab.open ? "page" : void 0)}${attr_class(`bar-button relative px-3.5 ${tab.open ? "" : "opacity-85 hover:opacity-100"}`)}>${escape_html(tab.label)} `);
      if (tab.open) {
        $$renderer2.push(`<!--[0--><span class="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-on-bar" aria-hidden="true"></span>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></a>`);
    }
    $$renderer2.push(`<!--]--></nav> `);
    action?.($$renderer2);
    $$renderer2.push(`<!----> <button type="button" aria-label="Settings"${attr("aria-expanded", settingsPanel.open)} class="bar-button w-11 justify-center">`);
    Icon($$renderer2, { name: "settings" });
    $$renderer2.push(`<!----></button></div></header>`);
  });
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayOf(weekStartDate, plusDays = 0) {
  const [year, month, day] = weekStartDate.split("-").map(Number);
  return new Date(year, month - 1, day + plusDays);
}
const short = (date) => `${MONTHS[date.getMonth()]} ${date.getDate()}`;
function weekLabel(weekStartDate, today = /* @__PURE__ */ new Date()) {
  if (weekStartDate === getMondayIso(today)) return "this week";
  const inAWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  if (weekStartDate === getMondayIso(inAWeek)) return "next week";
  return `the week of ${short(dayOf(weekStartDate))}`;
}
function weekTitle(weekStartDate, today = /* @__PURE__ */ new Date()) {
  const label = weekLabel(weekStartDate, today).replace(/^the /, "");
  return label[0].toUpperCase() + label.slice(1);
}
function weekDates(weekStartDate) {
  const first = dayOf(weekStartDate);
  const last = dayOf(weekStartDate, 6);
  return `${short(first)} to ${first.getMonth() === last.getMonth() ? last.getDate() : short(last)}`;
}
export {
  ArtCard as A,
  ScreenBar as S,
  weekLabel as a,
  weekDates as b,
  householdStore as h,
  weekTitle as w
};
