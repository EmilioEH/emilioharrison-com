import { h as head, e as escape_html, a as attr, c as stringify, d as derived } from "../../../../../chunks/root.js";
import { b as base } from "../../../../../chunks/server.js";
import "../../../../../chunks/url.js";
import "@sveltejs/kit/internal/server";
import { p as page } from "../../../../../chunks/index.js";
import "@sveltejs/kit/internal";
import "../../../../../chunks/utils.js";
import "../../../../../chunks/exports.js";
import "../../../../../chunks/state.svelte.js";
import "../../../../../chunks/cooking-format-core.js";
import "../../../../../chunks/client.js";
import "../../../../../chunks/photos.svelte.js";
import "firebase/auth";
import { T as TopBar } from "../../../../../chunks/TopBar.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const recipeId = derived(() => page.params.id ?? "");
    head("1gzu0z", $$renderer2, ($$renderer3) => {
      $$renderer3.title(($$renderer4) => {
        $$renderer4.push(`<title>${escape_html("Edit Recipe · Our Table")}</title>`);
      });
    });
    {
      $$renderer2.push("<!--[-1-->");
      {
        let left = function($$renderer3) {
          $$renderer3.push(`<a${attr("href", `${stringify(base)}/recipes/${stringify(recipeId())}`)}>Cancel</a>`);
        };
        TopBar($$renderer2, { title: "Edit recipe", left });
      }
      $$renderer2.push(`<!----> <main class="mx-auto max-w-2xl px-4 pt-8 text-center sm:px-6">`);
      {
        $$renderer2.push(`<!--[0--><p role="status" class="text-[18px] text-muted">Opening the recipe…</p>`);
      }
      $$renderer2.push(`<!--]--></main>`);
    }
    $$renderer2.push(`<!--]-->`);
  });
}
export {
  _page as default
};
