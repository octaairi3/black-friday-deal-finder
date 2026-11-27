// Filtering and sorting for the deal board. Pure functions over the deals
// array so the board and the detail view always agree on what "filtered"
// means. All comparisons are case-insensitive; a deal matches the search
// text when its title, store or category contains it.

import { discountPct } from "./deals.js";

export const SORTS = {
  discount: "Biggest discount",
  priceAsc: "Lowest price",
  priceDesc: "Highest price",
  savings: "Most saved ($)",
  verdict: "Best verdict first",
};

const VERDICT_RANK = { "new-low": 0, strong: 1, routine: 2 };

export function applyFilters(deals, { query, category, store, minDiscount, sort }) {
  const q = (query || "").trim().toLowerCase();
  let out = deals.filter((d) => {
    if (q && ![d.title, d.store, d.category].join(" ").toLowerCase().includes(q)) return false;
    if (category && category !== "all" && d.category !== category) return false;
    if (store && store !== "all" && d.store !== store) return false;
    if (minDiscount && discountPct(d) < minDiscount) return false;
    return true;
  });
  const by = {
    discount: (a, b) => discountPct(b) - discountPct(a) || a.price - b.price,
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
    savings: (a, b) => (b.was - b.price) - (a.was - a.price),
    verdict: (a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || discountPct(b) - discountPct(a),
  };
  return [...out].sort(by[sort] || by.discount);
}

export function boardStats(deals) {
  const total = deals.length;
  const stores = new Set(deals.map((d) => d.store)).size;
  const avgDiscount = total
    ? Math.round(deals.reduce((s, d) => s + discountPct(d), 0) / total)
    : 0;
  const totalSaved = deals.reduce((s, d) => s + (d.was - d.price), 0);
  const newLows = deals.filter((d) => d.verdict === "new-low").length;
  return { total, stores, avgDiscount, totalSaved: +totalSaved.toFixed(2), newLows };
}
