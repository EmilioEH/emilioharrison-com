import { json } from "@sveltejs/kit";
import { b as clearSessionCookies } from "../../../../../chunks/session.js";
const POST = async ({ cookies }) => {
  clearSessionCookies(cookies);
  return json({ success: true });
};
export {
  POST
};
