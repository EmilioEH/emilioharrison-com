import { a as attr, f as ensure_array_like, g as attr_class, e as escape_html } from "./root.js";
function Segmented($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { label, options, value, onchoose } = $$props;
    $$renderer2.push(`<div role="group"${attr("aria-label", label)} class="grid auto-cols-fr grid-flow-col overflow-hidden rounded-[14px] border-[1.5px] border-heading"><!--[-->`);
    const each_array = ensure_array_like(options);
    for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
      let option = each_array[$$index];
      $$renderer2.push(`<button type="button"${attr("aria-pressed", value === option.value)}${attr_class(`min-h-[45px] px-1.5 text-[16px] font-bold leading-tight transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[-4px] focus-visible:outline-edge ${value === option.value ? "bg-select text-on-select" : "text-heading hover:bg-soft"}`)}>${escape_html(option.label)}</button>`);
    }
    $$renderer2.push(`<!--]--></div>`);
  });
}
export {
  Segmented as S
};
