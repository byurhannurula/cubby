/** Whether an address differs only in its query: another filter, same page. */
export const isSamePage = (pathname: string, href: string) =>
  !href.includes('#') && href.split('?')[0] === pathname;

/**
 * Filters without a request: the list is in the browser already, and Next
 * keeps useSearchParams, Back and bookmarks in step with this.
 */
export function pushQuery(href: string) {
  history.pushState(null, '', href);
  scrollTo(0, 0);
}
