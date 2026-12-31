import { i as attr_class, a as attr, c as stringify, p as props_id, k as clsx, e as escape_html, f as bind_props } from "./root.js";
/* empty css                                     */
const PATHS = {
  plus: "M12 5v14M5 12h14",
  check: "M20 6 9 17l-5-5",
  close: "M18 6 6 18M6 6l12 12",
  left: "m15 19-7-7 7-7",
  right: "m9 5 7 7-7 7",
  down: "m5 9 7 7 7-7",
  up: "m5 15 7-7 7 7",
  recipes: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5zM4 18.5A2.5 2.5 0 0 1 6.5 16H20",
  plan: "M4 5h16v16H4zM4 10h16M8 2.5V7M16 2.5V7",
  shop: "M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6",
  settings: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"
};
function Icon($$renderer, $$props) {
  let { name, class: className = "h-6 w-6" } = $$props;
  $$renderer.push(`<svg${attr_class(`shrink-0 ${stringify(className)}`)} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path${attr("d", PATHS[name])}></path></svg>`);
}
function Dialog($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const titleId = props_id($$renderer2);
    let {
      open = false,
      title,
      subtitle,
      variant = "screen",
      closedBy = "any",
      onclose,
      children,
      right,
      footer
    } = $$props;
    $$renderer2.push(`<dialog tabindex="-1"${attr_class(`meals-dialog meals-dialog--${stringify(variant)}`, "svelte-jby388")}${attr("closedby", closedBy)}${attr("aria-labelledby", titleId)}><div${attr_class(
      clsx([
        "meals-dialog__panel bg-canvas text-ink",
        { "has-footer": footer }
      ]),
      "svelte-jby388"
    )}>`);
    if (variant === "screen") {
      $$renderer2.push(`<!--[0--><header class="grid grid-cols-[72px_minmax(0,1fr)_72px] items-center border-b-[3px] border-edge bg-bar px-4 pt-[env(safe-area-inset-top)] text-on-bar"><button type="button" class="bar-button justify-self-start">Close</button> <h1${attr("id", titleId)} class="h-14 truncate px-1 text-center text-[21px] font-semibold leading-[3.5rem] !text-on-bar">${escape_html(title)}</h1> <div class="justify-self-end">`);
      right?.($$renderer2);
      $$renderer2.push(`<!----></div></header>`);
    } else if (variant === "sheet") {
      $$renderer2.push(`<!--[1--><header class="px-4 pb-1 pt-5 sm:px-5"><h1${attr("id", titleId)} class="break-words text-[25px] font-semibold leading-[1.18]">${escape_html(title)}</h1> `);
      if (subtitle) {
        $$renderer2.push(`<!--[0--><p class="mt-1 text-[16px] leading-snug text-muted">${escape_html(subtitle)}</p>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></header>`);
    } else {
      $$renderer2.push(`<!--[-1--><header class="flex min-w-0 items-start justify-between gap-3 border-b border-gold px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))] sm:px-5"><div class="min-w-0 flex-1"><h1${attr("id", titleId)} class="break-words text-[24px] font-semibold leading-snug">${escape_html(title)}</h1> `);
      if (subtitle) {
        $$renderer2.push(`<!--[0--><p class="mt-0.5 break-words text-[16px] leading-snug text-muted">${escape_html(subtitle)}</p>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></div> <button type="button" class="-mr-2 -mt-1 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-heading transition-colors hover:bg-soft focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-edge" aria-label="Close">`);
      Icon($$renderer2, { name: "close" });
      $$renderer2.push(`<!----></button></header>`);
    }
    $$renderer2.push(`<!--]--> <div${attr_class(`min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain px-4 pt-4 sm:px-5 ${footer ? "pb-5" : "pb-[calc(1.25rem+env(safe-area-inset-bottom))]"}`)}>`);
    children($$renderer2);
    $$renderer2.push(`<!----></div> `);
    if (footer) {
      $$renderer2.push(`<!--[0--><footer class="border-t border-gold bg-canvas px-4 pb-[calc(0.8rem+env(safe-area-inset-bottom))] pt-3 sm:px-5">`);
      footer($$renderer2);
      $$renderer2.push(`<!----></footer>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div></dialog>`);
    bind_props($$props, { open });
  });
}
export {
  Dialog as D,
  Icon as I
};
