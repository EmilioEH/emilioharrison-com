import { d as getSessionFromCookies } from "../chunks/session.js";
const handle = async ({ event, resolve }) => {
  event.locals.session = getSessionFromCookies(event.cookies, event.platform);
  return resolve(event);
};
export {
  handle
};
