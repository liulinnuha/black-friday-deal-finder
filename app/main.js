// Deal Beacon: a working deal finder on hash routes. The list reads its filters from
// the hash, so a link can open a filtered view; the search box, the chips and the sort
// re-render the list in place, with no network.
//
//   #/                              the list, best deals first
//   #/?q=headphones&cat=Audio      the list, filtered
//   #/deal/<id>                     one deal, with the same product elsewhere
//
// window.__shotReady is false while a page renders and true once it is on screen, so a
// screenshot script knows when to capture.

import { deals, categories, stores, CHECKED } from "./data.js";
import { deal, list, missing, percentOff, rows, saved, verdict } from "./views.js";

const app = document.getElementById("app");

function readState() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [path, query] = hash.split("?");
  const params = new URLSearchParams(query || "");
  return {
    page: path.startsWith("deal/") ? "deal" : "list",
    id: path.startsWith("deal/") ? decodeURIComponent(path.slice(5)) : "",
    q: params.get("q") || "",
    category: params.get("cat") || "",
    store: params.get("store") || "",
    minOff: Number(params.get("min") || 0),
    sort: params.get("sort") || "best",
  };
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category) params.set("cat", state.category);
  if (state.store) params.set("store", state.store);
  if (state.minOff) params.set("min", String(state.minOff));
  if (state.sort !== "best") params.set("sort", state.sort);
  const query = params.toString();
  location.hash = "#/" + (query ? "?" + query : "");
}

export function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  return deals.filter(
    (d) =>
      (state.category === "" || d.category === state.category) &&
      (state.store === "" || d.store === state.store) &&
      percentOff(d) >= state.minOff &&
      (q === "" || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)),
  );
}

export function sortDeals(shown, sort) {
  const by = {
    best: (a, b) => verdict(a).rank - verdict(b).rank || percentOff(b) - percentOff(a) || saved(b) - saved(a),
    pct: (a, b) => percentOff(b) - percentOff(a) || saved(b) - saved(a),
    save: (a, b) => saved(b) - saved(a) || percentOff(b) - percentOff(a),
    price: (a, b) => a.price - b.price || percentOff(b) - percentOff(a),
  };
  return [...shown].sort(by[sort] || by.best);
}

function counts(shownDeals) {
  const byCategory = {};
  const byStore = {};
  for (const d of deals) {
    byCategory[d.category] = (byCategory[d.category] || 0) + 1;
    byStore[d.store] = (byStore[d.store] || 0) + 1;
  }
  const best = sortDeals(deals, "best")
    .filter((d) => verdict(d).rank === 0)
    .slice(0, 5);
  return {
    total: deals.length,
    shown: shownDeals.length,
    shownDeals,
    categories,
    stores,
    byCategory,
    byStore,
    checked: CHECKED,
    best,
  };
}

function render() {
  window.__shotReady = false;
  const state = readState();
  if (state.page === "deal") {
    const found = deals.find((d) => d.id === state.id);
    document.title = `${found ? found.title : "Not found"} | Deal Beacon`;
    const others = found ? sortDeals(deals.filter((d) => d.product === found.product && d.id !== found.id), "price") : [];
    app.innerHTML = found ? deal(found, others) : missing();
  } else {
    document.title = "Deal Beacon — Black Friday deals, checked today";
    const shown = sortDeals(applyFilters(state), state.sort);
    app.innerHTML = list(state, counts(shown));
    const search = app.querySelector("#q");
    const sort = app.querySelector("#sort");
    const results = app.querySelector("#results");
    const count = app.querySelector("#count");
    search.addEventListener("input", () => {
      state.q = search.value;
      const next = sortDeals(applyFilters(state), state.sort);
      results.innerHTML = rows(next);
      count.textContent = `${next.length} of ${deals.length} deals`;
      const best = app.querySelector("#best");
      if (best) best.hidden = search.value.trim() !== "";
      window.__shotReady = true;
    });
    sort.addEventListener("change", () => {
      state.sort = sort.value;
      writeState(state);
    });
    app.querySelectorAll("[data-cat]").forEach((b) =>
      b.addEventListener("click", () => {
        state.category = b.dataset.cat;
        writeState(state);
      }),
    );
    app.querySelectorAll("[data-store]").forEach((b) =>
      b.addEventListener("click", () => {
        state.store = b.dataset.store;
        writeState(state);
      }),
    );
    app.querySelectorAll("[data-min]").forEach((b) =>
      b.addEventListener("click", () => {
        state.minOff = Number(b.dataset.min);
        writeState(state);
      }),
    );
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
