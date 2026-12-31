import { h as head, e as escape_html, a as attr } from "../../../../chunks/root.js";
import "../../../../chunks/url.js";
import "@sveltejs/kit/internal/server";
import "../../../../chunks/state.svelte.js";
import "@sveltejs/kit/internal";
import "../../../../chunks/utils.js";
import "../../../../chunks/exports.js";
import "../../../../chunks/cooking-format-core.js";
import "../../../../chunks/client.js";
import "../../../../chunks/grocery-list.svelte.js";
import "../../../../chunks/photos.svelte.js";
import "firebase/auth";
/* empty css                                                      */
import { T as TopBar } from "../../../../chunks/TopBar.js";
import { b as base } from "../../../../chunks/server.js";
function backTo() {
  return `${base}/`;
}
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    head("1r2e3yg", $$renderer2, ($$renderer3) => {
      $$renderer3.title(($$renderer4) => {
        $$renderer4.push(`<title>${escape_html("Recipe · Our Table")}</title>`);
      });
    });
    {
      $$renderer2.push("<!--[-1-->");
      {
        let left = function($$renderer3) {
          $$renderer3.push(`<a${attr("href", backTo())}>Back</a>`);
        };
        TopBar($$renderer2, { title: "Recipe", left });
      }
      $$renderer2.push(`<!----> <main class="mx-auto max-w-5xl px-4 pt-8 text-center sm:px-6">`);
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
