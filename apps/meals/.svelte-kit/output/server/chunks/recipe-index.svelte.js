import { d as derived } from "./root.js";
import "./client.js";
let syncing = false;
let error = null;
const entries = derived(() => Object.values({}).sort((a, b) => {
  const timeDiff = (b.updatedAt || "").localeCompare(a.updatedAt || "");
  if (timeDiff !== 0) return timeDiff;
  return a.title.localeCompare(b.title);
}));
const entriesById = derived(() => ({}));
const recipeIndexStore = {
  get entries() {
    return entries();
  },
  get entriesById() {
    return entriesById();
  },
  get syncing() {
    return syncing;
  },
  get error() {
    return error;
  }
};
export {
  recipeIndexStore as r
};
