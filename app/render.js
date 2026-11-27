// Rendering for the deal board: one deal card for the grid and one full
// detail page. All money is US dollars; every price pair is shown with its
// discount so a shopper can check the maths at a glance.

import { discountPct, savedUsd, VERDICT_LABEL } from "./deals.js";

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function checkedLine(deal) {
  const when = new Date(deal.checked).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
  return `Checked ${when} UTC · ${deal.source}`;
}

export function cardHtml(deal) {
  const pct = discountPct(deal);
  return `<article class="card" data-id="${deal.id}">
    <div class="card-top">
      <span class="store">${deal.store}</span>
      <span class="verdict verdict-${deal.verdict}">${VERDICT_LABEL[deal.verdict]}</span>
    </div>
    <h3 class="card-title"><a href="#/deal/${deal.id}">${deal.title}</a></h3>
    <p class="card-cat">${deal.category}</p>
    <div class="price-row">
      <span class="price">${money(deal.price)}</span>
      <span class="was">${money(deal.was)}</span>
      <span class="pct">−${pct}%</span>
    </div>
    <p class="save">Save ${money(savedUsd(deal))}</p>
    <p class="note">${deal.verdictNote}</p>
    <div class="card-foot">
      <a class="deal-link" href="#/deal/${deal.id}">Details</a>
      <a class="store-link" href="${deal.url}" target="_blank" rel="noopener">View at ${deal.store} ↗</a>
    </div>
    <p class="checked">${checkedLine(deal)}</p>
  </article>`;
}

export function detailHtml(deal, related) {
  const pct = discountPct(deal);
  const rel = related
    .map(
      (r) =>
        `<li><a href="#/deal/${r.id}">${r.title}</a> — <b>${money(r.price)}</b> <s>${money(r.was)}</s> at ${r.store}</li>`,
    )
    .join("");
  return `<div class="detail">
    <p class="back"><a href="#/">← All deals</a></p>
    <div class="detail-head">
      <div>
        <span class="store">${deal.store}</span>
        <span class="verdict verdict-${deal.verdict}">${VERDICT_LABEL[deal.verdict]}</span>
        <h2>${deal.title}</h2>
        <p class="card-cat">${deal.category}</p>
      </div>
      <div class="detail-price">
        <span class="price big">${money(deal.price)}</span>
        <span class="was">${money(deal.was)}</span>
        <span class="pct">−${pct}%</span>
        <p class="save">You save ${money(savedUsd(deal))}</p>
      </div>
    </div>
    <div class="detail-body">
      <h3>Is it really a deal?</h3>
      <p>${deal.verdictNote}</p>
      <h3>How it was checked</h3>
      <p>${checkedLine(deal)}. The price was read at the store or in a deals
      roundup that names the store; the discount is the sale price against the
      usual price shown with it, so the maths can be checked.</p>
      <p><a class="store-link big-link" href="${deal.url}" target="_blank" rel="noopener">View this deal at ${deal.store} ↗</a></p>
      <h3>More in ${deal.category}</h3>
      <ul class="related">${rel}</ul>
    </div>
  </div>`;
}

export function emptyHtml() {
  return `<p class="empty">No deals match those filters. Clear the search or
  widen the discount to see the full board again.</p>`;
}
