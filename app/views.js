// HTML for each page, built from the deal data. Every value is escaped before it goes
// into the page. The verdict is the "is it really a deal" signal: it is computed from
// the discount alone, so a deal cannot talk its way into a better grade than its price
// earns. A deep cut on a genuine usual price is a true deal; a small cut is a modest
// one, however loud the sale banner is. The "New low" tag is different: it appears
// only where the deal's cited source itself calls the price a lowest or all-time low.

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

const shortDay = (iso) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "UTC" }) + " UTC";

export function row(d) {
  const v = verdict(d);
  const low = d.newLow ? `<span class="newlow">★ New low</span>` : "";
  return `<article class="row">
  <div class="r-main">
    <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
    <p class="r-meta"><span class="store">${escape(d.store)}</span> · ${escape(d.category)}</p>
    <p class="r-checked">Checked ${shortDay(d.checked)} · read in ${escape(d.source)}</p>
  </div>
  <p class="r-price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <div class="r-mid">
    <p class="save">You save ${usd(saved(d))}</p>
    <span class="verdict ${v.cls}">${v.label}</span>${low}
  </div>
  <div class="r-buy"><a class="buy" href="${escape(d.url)}" rel="noopener">Find it at ${escape(d.store)} →</a></div>
</article>`;
}

export function rows(deals) {
  if (deals.length === 0) return '<p class="empty">No deal matches those filters. Loosen the discount or clear the search.</p>';
  return `<div class="rows">${deals.map(row).join("")}</div>`;
}

function options(values, current, allLabel) {
  return [`<option value="" ${current === "" ? "selected" : ""}>${allLabel}</option>`]
    .concat(values.map((v) => `<option value="${escape(v)}" ${current === v ? "selected" : ""}>${escape(v)}</option>`))
    .join("");
}

export function list(state, counts) {
  const catOpts = options(counts.categories, state.category, "All categories");
  const storeOpts = options(counts.stores, state.store, "All stores");
  const minOpts = [
    ["0", "Any discount"],
    ["20", "20% off or more"],
    ["40", "40% off or more"],
    ["50", "50% off or more"],
  ]
    .map(([v, label]) => `<option value="${v}" ${String(state.minOff) === v ? "selected" : ""}>${label}</option>`)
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
<p class="lede">${counts.total} real deals from ${counts.stores.length} stores, every price checked ${day(counts.checked)}.</p>
<section class="stats" aria-label="Sale totals">
  <div class="stat"><b>${counts.total}</b><span>deals checked</span></div>
  <div class="stat"><b>${counts.stores.length}</b><span>stores</span></div>
  <div class="stat"><b>${counts.newLows}</b><span>new lows</span></div>
  <div class="stat"><b>${usd(counts.totalSaved)}</b><span>total you could save</span></div>
  <div class="stat"><b>${usd(counts.biggestSave)}</b><span>biggest single saving</span></div>
</section>
<section class="filters" aria-label="Search and filters">
  <div class="frow">
    <input type="search" id="q" value="${escape(state.q)}" placeholder="Search deals — try “headphones” or “TV”" aria-label="Search deals">
    <label>Sort <select id="sort">${sorts}</select></label>
  </div>
  <div class="frow">
    <label>Category <select id="cat">${catOpts}</select></label>
    <label>Store <select id="store">${storeOpts}</select></label>
    <label>Discount <select id="min">${minOpts}</select></label>
    <span class="count" id="count">${counts.shown} of ${counts.total} deals</span>
  </div>
</section>
<section aria-label="All deals">
  <div id="results">${rows(counts.shownDeals)}</div>
</section>`;
}

export function deal(d, others, more) {
  const v = verdict(d);
  const low = d.newLow ? `<span class="newlow">★ New low</span>` : "";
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
<p><span class="verdict ${v.cls}">${v.label}</span>${low} <span class="off">${percentOff(d)}% off</span></p>
<p class="detail-price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> · You save ${usd(saved(d))}</p>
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
<p>50% off or more is a true deal, 30–49% a good deal, 20–29% a fair deal, under 20% a modest cut. The verdict comes from the two prices alone — never from the store's own sale badge. A “New low” tag means the cited source itself calls the price a lowest or all-time low.</p>
<h2>More deals to check</h2>
<div class="rows">${more.map(row).join("")}</div>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
