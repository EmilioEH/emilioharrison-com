import { e as escape_html } from "./root.js";
function TopBar($$renderer, $$props) {
  let { title, left, right } = $$props;
  $$renderer.push(`<header class="sticky top-0 z-20 border-b-[3px] border-edge bg-bar pt-[env(safe-area-inset-top)] text-on-bar"><div class="mx-auto grid h-14 max-w-5xl grid-cols-[64px_minmax(0,1fr)_64px] items-center px-4 sm:px-6"><div class="topbar-side svelte-yic9pk">`);
  left?.($$renderer);
  $$renderer.push(`<!----></div> <p class="truncate px-1 text-center font-serif text-[21px] font-semibold tracking-[-0.01em]">${escape_html(title)}</p> <div class="topbar-side text-right svelte-yic9pk">`);
  right?.($$renderer);
  $$renderer.push(`<!----></div></div></header>`);
}
export {
  TopBar as T
};
