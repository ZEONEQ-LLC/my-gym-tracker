/**
 * Leave the page with a full load after signing in or out (or deleting the
 * account). `/` is the landing page signed out and the app signed in (a rewrite
 * in proxy.ts), so a client navigation could reuse the other one from the
 * router cache (a prefetch of the icon link on /login) and render a blank page.
 * A full load also drops every client cache of the previous session.
 */
export function reloadTo(path: string): void {
  window.location.replace(path);
}
