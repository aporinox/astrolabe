// Page numbers under a list drawn in the browser (/posts/ and /search/): previous, the first and last page, the ones
// around the current page with … for the gaps, next. Hidden with a single page. The text is in `list` of
// the page's own page.yml. On phones the full row would take two lines, so a shorter one shows instead (global.css):
// the short previous and next labels, and no pages beside the current one, at most seven places
export type PageText = { pageLabel: string; prevLabel: string; nextLabel: string; prevLabelNarrow: string; nextLabelNarrow: string };

export const drawPageNumbers = (nav: HTMLElement, page: number, pages: number, to: (page: number) => string, text: PageText) => {
  const link = (label: string, p: number, name = '') => {
    const a = document.createElement('a');
    a.href = to(p);
    a.textContent = label;
    if (name) a.setAttribute('aria-label', name);
    return a;
  };
  // around: how many pages show on each side of the current one
  const row = (className: string, around: number, prev: HTMLElement, next: HTMLElement) => {
    const el = document.createElement('div');
    el.className = className;
    if (page > 1) el.append(prev);
    let last = 0;
    for (let p = 1; p <= pages; p++) {
      if (p !== 1 && p !== pages && Math.abs(p - page) > around) continue;
      if (p - last > 1) {
        const gap = document.createElement('span');
        gap.className = 'gap';
        gap.textContent = '…';
        el.append(gap);
      }
      const a = link(String(p), p, text.pageLabel.replace('{page}', String(p)));
      if (p === page) a.setAttribute('aria-current', 'page');
      el.append(a);
      last = p;
    }
    if (page < pages) el.append(next);
    return el;
  };
  nav.replaceChildren();
  nav.hidden = pages < 2;
  if (pages < 2) return;
  nav.append(
    row('pages-wide', 1, link(text.prevLabel, page - 1), link(text.nextLabel, page + 1)),
    row('pages-narrow', 0, link(text.prevLabelNarrow, page - 1, text.prevLabel), link(text.nextLabelNarrow, page + 1, text.nextLabel)),
  );
};

// The page number in an address (?page=2); anything else is the first page
export const pageIn = (params: URLSearchParams) => Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);

// A plain click on a link, which the list answers itself; one that opens a new tab or window is left to the browser
export const isPlainClick = (e: MouseEvent) => !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
