// HTML for each page, built from the deal data. Every value is escaped before it goes
// into the page. The verdict is the "is it really a deal" signal: it is computed from
// the discount alone, so a deal cannot talk its way into a better grade than its price
// earns. A deep cut on a genuine usual price is a true deal; a small cut is a modest
// one, however loud the sale banner is.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const saved = (d) => d.was - d.price;

export function verdict(d) {
  const pct = percentOff(d);
  if (pct >= 50) return { label: "True deal", rank: 0, cls: "v-true" };
  if (pct >= 30) return { label: "Good deal", rank: 1, cls: "v-good" };
  if (pct >= 20) return { label: "Fair deal", rank: 2, cls: "v-fair" };
  return { label: "Modest cut", rank: 3, cls: "v-modest" };
}

const day = (iso) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

export function card(d) {
  const v = verdict(d);
  return `<article class="card">
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="meta"><span class="store">${escape(d.store)}</span> · <span class="cat">${escape(d.category)}</span></p>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="save">You save ${usd(saved(d))}</p>
  <p><span class="verdict ${v.cls}">${v.label}</span></p>
  <p class="why">${escape(d.why)}</p>
  <p class="checked">Checked ${day(d.checked)} · read in ${escape(d.source)}</p>
  <p><a class="buy" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)} →</a></p>
</article>`;
}

export function rows(deals) {
  if (deals.length === 0) return '<p class="empty">No deal matches those filters. Loosen the discount or clear the search.</p>';
  return `<div class="grid">${deals.map(card).join("")}</div>`;
}

export function list(state, counts) {
  const isDefault = state.q === "" && state.category === "" && state.store === "" && state.minOff === 0 && state.sort === "best";
  const cats = counts.categories.map((c) => `<button type="button" data-cat="${escape(c)}" class="${state.category === c ? "on" : ""}">${escape(c)} (${counts.byCategory[c] || 0})</button>`).join("");
  const sts = counts.stores.map((s) => `<button type="button" data-store="${escape(s)}" class="${state.store === s ? "on" : ""}">${escape(s)} (${counts.byStore[s] || 0})</button>`).join("");
  const discounts = [
    ["0", "Any discount"],
    ["20", "20% off or more"],
    ["40", "40% off or more"],
    ["50", "50% off or more"],
  ]
    .map(([v, label]) => `<button type="button" data-min="${v}" class="${String(state.minOff) === v ? "on" : ""}">${label}</button>`)
    .join("");
  const sorts = [
    ["best", "Best deals first"],
    ["pct", "Biggest % off"],
    ["save", "Biggest saving"],
    ["price", "Lowest price"],
  ]
    .map(([v, label]) => `<option value="${v}" ${state.sort === v ? "selected" : ""}>${label}</option>`)
    .join("");
  return `<h1>Black Friday deals, checked today</h1>
<p class="lede">${counts.total} real deals from ${counts.stores.length} stores, each price read at the store or in a deals source that names it, on ${day(counts.checked)}. Every deal carries its verdict: a deep cut on a genuine usual price is a true deal, a small one is a modest cut.</p>
<section class="filters" aria-label="Search and filters">
  <p><label>Search <input type="search" id="q" value="${escape(state.q)}" placeholder="Try “headphones” or “TV”"></label></p>
  <p class="chips" data-group="cat"><span class="chip-label">Category</span><button type="button" data-cat="" class="${state.category === "" ? "on" : ""}">All</button>${cats}</p>
  <p class="chips" data-group="store"><span class="chip-label">Store</span><button type="button" data-store="" class="${state.store === "" ? "on" : ""}">All</button>${sts}</p>
  <p class="chips" data-group="min"><span class="chip-label">Discount</span>${discounts}</p>
  <p><label>Sort <select id="sort">${sorts}</select></label> <span class="count" id="count">${counts.shown} of ${counts.total} deals</span></p>
</section>
<section class="best" id="best" aria-label="Best deals" ${isDefault ? "" : 'hidden'}>
  <h2>Best of the sale</h2>
  <p class="lede">The five deepest true deals, by discount and dollars saved.</p>
  <div class="grid">${counts.best.map(card).join("")}</div>
</section>
<section aria-label="All deals">
  <h2>All deals</h2>
  <div id="results">${rows(counts.shownDeals)}</div>
</section>`;
}

export function deal(d, others) {
  const v = verdict(d);
  const elsewhere =
    others.length === 0
      ? "<p>Only one store in this board lists it today.</p>"
      : `<table><thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>Off</th><th></th></tr></thead><tbody>${others
          .map(
            (o) =>
              `<tr><td>${escape(o.store)}</td><td>${usd(o.price)}</td><td>${usd(o.was)}</td><td>${percentOff(o)}% off</td><td><a href="#/deal/${encodeURIComponent(o.id)}">View</a></td></tr>`,
          )
          .join("")}</tbody></table>`;
  return `<p><a href="#/">&larr; All deals</a></p>
<h1>${escape(d.title)}</h1>
<p><span class="verdict ${v.cls}">${v.label}</span> <span class="off">${percentOff(d)}% off</span></p>
<p class="lede">${escape(d.why)}</p>
<dl>
  <dt>Store</dt><dd>${escape(d.store)}</dd>
  <dt>Category</dt><dd>${escape(d.category)}</dd>
  <dt>Sale price</dt><dd>${usd(d.price)}</dd>
  <dt>Usual price</dt><dd>${usd(d.was)}</dd>
  <dt>You save</dt><dd>${usd(saved(d))} (${percentOff(d)}% off)</dd>
  <dt>Price checked</dt><dd>${day(d.checked)}</dd>
  <dt>Read in</dt><dd>${escape(d.source)}</dd>
</dl>
<p><a class="buy" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)} →</a></p>
<h2>Same product at other stores</h2>
${elsewhere}
<h2>How the verdict works</h2>
<p>50% off or more is a true deal, 30–49% a good deal, 20–29% a fair deal, under 20% a modest cut. The verdict comes from the two prices alone — never from the store's own sale badge.</p>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
