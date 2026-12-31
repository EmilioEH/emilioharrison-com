import { h as head, a as attr, c as stringify } from "../../../chunks/root.js";
import { b as base } from "../../../chunks/server.js";
import "../../../chunks/url.js";
import "@sveltejs/kit/internal/server";
import { T as TopBar } from "../../../chunks/TopBar.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    head("2hy9l1", $$renderer2, ($$renderer3) => {
      $$renderer3.title(($$renderer4) => {
        $$renderer4.push(`<title>Format test · Our Table</title>`);
      });
    });
    {
      let left = function($$renderer3) {
        $$renderer3.push(`<a${attr("href", `${stringify(base)}/`)}>Close</a>`);
      };
      TopBar($$renderer2, { title: "Format test", left });
    }
    $$renderer2.push(`<!----> <main class="mx-auto max-w-xl px-4 pb-12 pt-5 sm:px-6"><h1 class="text-[31px] font-semibold leading-[1.1] min-[680px]:text-[38px]">Which AI writes the format best?</h1> <p class="mt-3 text-[18px] leading-snug">Claude Haiku, Claude Sonnet and Google’s Gemini Helium put the same recipes in the new format, your
    tamales included. You don’t have to compare anything: you get one file to send to Claude.</p> <p class="mt-2 text-[18px] leading-snug">Your recipes stay as they are.</p> `);
    {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> `);
    {
      $$renderer2.push("<!--[0-->");
      {
        $$renderer2.push(`<!--[-1--><p role="status" class="mt-6 text-[17px] text-muted">One moment…</p>`);
      }
      $$renderer2.push(`<!--]-->`);
    }
    $$renderer2.push(`<!--]--></main>`);
  });
}
export {
  _page as default
};
