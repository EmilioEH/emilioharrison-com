import { i as attr_class, c as stringify } from "./root.js";
import { h as householdStore } from "./week-label.js";
function DietNote($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { class: className = "" } = $$props;
    if (householdStore.dietaryExclusions.length > 0) {
      $$renderer2.push(`<!--[0--><p${attr_class(`text-[15px] leading-snug text-muted ${stringify(className)}`)}>Diet labels can miss foods. If anyone has an allergy, always check the ingredients.</p>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]-->`);
  });
}
export {
  DietNote as D
};
