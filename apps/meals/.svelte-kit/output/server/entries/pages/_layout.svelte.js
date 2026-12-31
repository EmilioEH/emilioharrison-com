import { d as derived, a as attr, e as escape_html, c as stringify, h as head } from "../../chunks/root.js";
import "@sveltejs/kit/internal";
import "../../chunks/url.js";
import "../../chunks/utils.js";
import { b as base } from "../../chunks/server.js";
import "@sveltejs/kit/internal/server";
import "../../chunks/exports.js";
import "../../chunks/state.svelte.js";
import "../../chunks/cooking-format-core.js";
import "firebase/auth";
import "../../chunks/client.js";
/* empty css                                                */
import "../../chunks/grocery-list.svelte.js";
let loading = false;
const authStore = {
  get loading() {
    return loading;
  }
};
const STORAGE_KEY = "color-scheme";
function parseStoredPreference(raw) {
  if (raw === "light" || raw === "dark") return raw;
  return "system";
}
function metaContentFor(pref) {
  return pref === "system" ? "light dark" : pref;
}
function defaultStorage() {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}
function defaultGetMetaElement() {
  if (typeof document === "undefined") return null;
  const existing = document.querySelector('meta[name="color-scheme"]');
  if (existing) return existing;
  const meta = document.createElement("meta");
  meta.name = "color-scheme";
  meta.content = "light dark";
  document.head.appendChild(meta);
  return meta;
}
function defaultMatchMedia(query) {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return null;
  return window.matchMedia(query);
}
function defaultAddStorageListener(listener) {
  if (typeof window === "undefined") return () => {
  };
  const handler = (event) => {
    listener({ key: event.key, newValue: event.newValue });
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
function safeReadStorage(storage) {
  if (!storage) return "system";
  try {
    return parseStoredPreference(storage.getItem(STORAGE_KEY));
  } catch {
    return "system";
  }
}
function safeWriteStorage(storage, pref) {
  if (!storage) return;
  try {
    if (pref === "system") {
      storage.removeItem(STORAGE_KEY);
    } else {
      storage.setItem(STORAGE_KEY, pref);
    }
  } catch {
  }
}
function createThemeController(deps = {}) {
  let preference = "system";
  let systemTheme = "light";
  const resolved = derived(() => preference === "system" ? systemTheme : preference);
  const getStorage = () => deps.storage === void 0 ? defaultStorage() : deps.storage;
  const getMeta = deps.getMetaElement ?? defaultGetMetaElement;
  const getMedia = deps.matchMedia ?? defaultMatchMedia;
  const addStorage = deps.addStorageListener ?? defaultAddStorageListener;
  function applyMeta(pref) {
    const meta = getMeta();
    if (meta) {
      meta.content = metaContentFor(pref);
    }
  }
  function init() {
    preference = safeReadStorage(getStorage());
    applyMeta(preference);
    const mql = getMedia("(prefers-color-scheme: dark)");
    if (mql) {
      systemTheme = mql.matches ? "dark" : "light";
    }
    const onMediaChange = (event) => {
      systemTheme = event.matches ? "dark" : "light";
    };
    mql?.addEventListener("change", onMediaChange);
    const removeStorageListener = addStorage((event) => {
      if (event.key === null || event.key === STORAGE_KEY) {
        preference = parseStoredPreference(event.newValue);
        applyMeta(preference);
      }
    });
    return () => {
      mql?.removeEventListener("change", onMediaChange);
      removeStorageListener();
    };
  }
  function setPreference(next) {
    preference = next;
    applyMeta(next);
    safeWriteStorage(getStorage(), next);
  }
  return {
    get preference() {
      return preference;
    },
    get systemTheme() {
      return systemTheme;
    },
    get resolved() {
      return resolved();
    },
    init,
    setPreference
  };
}
createThemeController();
function SignInView($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    $$renderer2.push(`<div class="flex min-h-dvh flex-col bg-canvas text-ink min-[680px]:items-center min-[680px]:justify-center"><main class="w-full overflow-hidden min-[680px]:max-w-md min-[680px]:rounded-[22px] min-[680px]:border-[1.5px] min-[680px]:border-edge"><img${attr("src", `${stringify(base)}/art-cover.webp`)} alt="" width="1000" height="1000" class="block max-h-[52dvh] w-full border-b-[3px] border-edge object-cover"/> <div class="px-7 pb-10 pt-9 text-center"><h1 class="text-[46px] font-semibold leading-[1.1]">Our Table</h1> <p class="mt-2.5 text-[19px] leading-snug text-muted">Your family’s recipes and dinners</p> `);
    {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> <button type="button" class="btn-main mt-9 w-full"${attr("disabled", authStore.loading, true)}>${escape_html("Sign in with Google")}</button></div></main></div>`);
  });
}
function _layout($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { data, children } = $$props;
    head("12qhfyh", $$renderer2, ($$renderer3) => {
      $$renderer3.title(($$renderer4) => {
        $$renderer4.push(`<title>Our Table</title>`);
      });
    });
    if (!data.session && true) {
      $$renderer2.push("<!--[0-->");
      SignInView($$renderer2);
    } else {
      $$renderer2.push(`<!--[1--><main class="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-6 text-center"><img${attr("src", `${stringify(base)}/icon-192.png`)} alt="" width="48" height="48" class="h-12 w-12 rounded-xl object-cover"/> <p class="mt-4 text-[18px] text-muted">Opening Our Table…</p></main>`);
    }
    $$renderer2.push(`<!--]-->`);
  });
}
export {
  _layout as default
};
