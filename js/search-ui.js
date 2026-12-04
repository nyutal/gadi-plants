/* הצמחים של גדי — search view: its own tab, input + results reuse post cards.
   Design: SEARCH-DESIGN.md §5. */

import { state, app, postCardHtml, yearOf, esc, syncChrome } from "./core.js";

let engine = null;
/* The search tab keeps its query when you switch away and come back. */
let query = "";
/* The current view's elements, set by renderSearch. */
let els = null;

export function mountSearch(searchEngine) {
  engine = searchEngine;
}

/* Renders the search view (its own tab). Restores the previous query and
   its results when coming back to the tab. */
export function renderSearch() {
  state.view = "search";
  app.innerHTML = `
    <div class="search">
      <div class="search-box">
        <input class="search-input" type="search" placeholder="חיפוש בפוסטים…" aria-label="חיפוש בפוסטים" value="${esc(query)}">
        <button class="search-clear" type="button" aria-label="ניקוי החיפוש" ${query ? "" : "hidden"}>✕</button>
      </div>
      <p class="search-count" aria-live="polite"></p>
      <p class="search-note" hidden>הכיתובים של חלק מהשנים עדיין לא נטענו — חיפוש בכיתובים עלול להחסיר תוצאות</p>
    </div>
    <div class="search-results"></div>`;
  els = {
    input: app.querySelector(".search-input"),
    clearBtn: app.querySelector(".search-clear"),
    count: app.querySelector(".search-count"),
    note: app.querySelector(".search-note"),
    results: app.querySelector(".search-results"),
  };
  els.input.addEventListener("input", () => { query = els.input.value; els.clearBtn.hidden = !query; runSearch(); });
  els.clearBtn.addEventListener("click", () => { query = ""; els.input.value = ""; els.clearBtn.hidden = true; runSearch(); els.input.focus(); });
  runSearch();
  els.input.focus();
  syncChrome();
}

function captionsReady() {
  const years = new Set(state.posts.map(yearOf));
  return [...years].every((y) => engine.indexedYears.has(y));
}

function runSearch() {
  const q = query.trim();
  if (!q) {
    els.count.textContent = "";
    els.note.hidden = true;
    els.results.innerHTML = `<p class="empty">חפשו שם של צמח, מילה מהכיתוב של פוסט, או תאריך — למשל רקפת, 2020 או מרץ 2023</p>`;
    return;
  }
  /* Gallery indexes that arrived after boot still land in the search index. */
  engine.syncGalleries(state.galleries);
  const results = engine.search(q);
  const byId = new Map(state.posts.map((p) => [p.id, p]));
  const posts = results.map((r) => byId.get(r.id)).filter(Boolean);
  els.count.textContent = posts.length ? `נמצאו ${posts.length} פוסטים` : "לא נמצאו פוסטים";
  els.note.hidden = captionsReady();
  els.results.innerHTML = posts.length
    ? `<div class="timeline">${posts.map(postCardHtml).join("")}</div>`
    : `<p class="empty">לא נמצאו פוסטים התואמים את החיפוש</p>`;
}
