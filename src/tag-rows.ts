// The tags of each post in a list (src/components/PostItem.astro): a post with many tags shows only the lines it may
// use (listItem.tagLines in pages/posts/post.yml), and a "+N" button unfolds the rest. A tag that explains why the post
// is listed (picked on /posts/, or found by the search) is marked and never folded, so nobody has to wonder why.
// Without JavaScript every tag shows.

// Marks the tags the post is listed for; call fitTagRows afterwards
export function markTags(item: ParentNode, isHit: (tag: string) => boolean) {
  for (const a of item.querySelectorAll<HTMLElement>('.post-tags [data-tag]')) a.classList.toggle('hit', isHit(a.dataset.tag!));
}

function fit(row: HTMLElement) {
  const more = row.querySelector<HTMLButtonElement>('.tag-more');
  if (!more || !row.offsetParent) return; // not on screen (a post hidden by the filters)
  const tags = [...row.querySelectorAll<HTMLElement>('[data-tag]')];
  for (const tag of tags) tag.hidden = false;
  more.hidden = true;
  if (row.dataset.open !== undefined) return;
  const limit = Number(row.dataset.lines);
  // Lines can only be counted once laid out: the different heights the items start at
  const lines = () => new Set([...tags, more].filter((el) => !el.hidden).map((el) => el.offsetTop)).size;
  if (lines() <= limit) return;
  more.hidden = false;
  more.textContent = `+${tags.length}`; // at its widest while measuring; the real number can only be shorter
  for (let i = tags.length - 1; i >= 0 && lines() > limit; i--) {
    if (!tags[i].classList.contains('hit')) tags[i].hidden = true;
  }
  const folded = tags.filter((tag) => tag.hidden).length;
  more.hidden = folded === 0; // only marked tags, so nothing could fold
  more.textContent = `+${folded}`;
  const label = (row.dataset.more ?? '').replace('{count}', String(folded));
  more.setAttribute('aria-label', label);
  more.title = label;
}

export function fitTagRows() {
  for (const row of document.querySelectorAll<HTMLElement>('.post-list .post-tags')) fit(row);
}

document.addEventListener('click', (e) => {
  const more = (e.target as Element).closest?.<HTMLElement>('.tag-more');
  const row = more?.closest<HTMLElement>('.post-tags');
  if (!row) return;
  const first = row.querySelector<HTMLElement>('[data-tag][hidden]');
  row.dataset.open = '';
  fit(row);
  first?.focus({ preventScroll: true }); // the button is gone; keep the keyboard where it was
});

// Lines hold a different number of tags at another width or in another font
let waiting = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(waiting);
  waiting = requestAnimationFrame(fitTagRows);
});
document.fonts?.ready.then(fitTagRows);
