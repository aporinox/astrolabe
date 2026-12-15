// Page numbers under a list drawn in the browser (/posts/ and /search/): previous, the first and last page, the ones
// around the current page with … for the gaps, next. Hidden with a single page. The text is in `list` of
// the page's own page.yml
export type PageText = { pageLabel: string; prevLabel: string; nextLabel: string };

export const drawPageNumbers = (nav: HTMLElement, page: number, pages: number, to: (page: number) => string, text: PageText) => {
  const link = (label: string, p: number) => {
    const a = document.createElement('a');
    a.href = to(p);
    a.textContent = label;
    return a;
  };
  nav.replaceChildren();
  nav.hidden = pages < 2;
  if (pages < 2) return;
  if (page > 1) nav.append(link(text.prevLabel, page - 1));
  let last = 0;
  for (let p = 1; p <= pages; p++) {
    if (p !== 1 && p !== pages && Math.abs(p - page) > 1) continue;
    if (p - last > 1) {
      const gap = document.createElement('span');
      gap.className = 'gap';
      gap.textContent = '…';
      nav.append(gap);
    }
    const a = link(String(p), p);
    if (text.pageLabel) a.setAttribute('aria-label', text.pageLabel.replace('{page}', String(p)));
    if (p === page) a.setAttribute('aria-current', 'page');
    nav.append(a);
    last = p;
  }
  if (page < pages) nav.append(link(text.nextLabel, page + 1));
};

// The page number in an address (?page=2); anything else is the first page
export const pageIn = (params: URLSearchParams) => Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

// A plain click on a link, which the list answers itself; one that opens a new tab or window is left to the browser
export const isPlainClick = (e: MouseEvent) => !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
