// DealSleuth boot: wires the controls, the hash router and the board.
// Routes: "#/" is the board, "#/deal/<id>" is one deal's page. Filtering
// never leaves the page — the grid re-renders in place.

import { deals, CATEGORIES, STORES, CHECKED_AT } from "./deals.js";
import { applyFilters, boardStats, SORTS } from "./filters.js";
import { cardHtml, detailHtml, emptyHtml } from "./render.js";

const state = { query: "", category: "all", store: "all", minDiscount: 0, sort: "discount" };

const $ = (sel) => document.querySelector(sel);

function optionList(values, allLabel) {
  return [`<option value="all">${allLabel}</option>`]
    .concat(values.map((v) => `<option value="${v}">${v}</option>`))
    .join("");
}

function buildControls() {
  $("#category").innerHTML = optionList(CATEGORIES, "All categories");
  $("#store").innerHTML = optionList(STORES, "All stores");
  $("#sort").innerHTML = Object.entries(SORTS)
    .map(([k, label]) => `<option value="${k}">${label}</option>`)
    .join("");
  $("#sort").value = state.sort;
}

function renderStats() {
  const s = boardStats(deals);
  $("#stat-deals").textContent = s.total;
  $("#stat-stores").textContent = s.stores;
  $("#stat-avg").textContent = s.avgDiscount + "%";
  $("#stat-saved").textContent = "$" + s.totalSaved.toLocaleString("en-US");
  $("#stat-lows").textContent = s.newLows;
}

function renderBoard() {
  const list = applyFilters(deals, state);
  $("#count").textContent =
    list.length === deals.length
      ? `${list.length} deals`
      : `${list.length} of ${deals.length} deals`;
  $("#grid").innerHTML = list.length ? list.map(cardHtml).join("") : emptyHtml();
  $("#board").hidden = false;
  $("#detail").hidden = true;
  $("#detail").innerHTML = "";
  document.title = "DealSleuth — Black Friday 2026 deal finder";
}

function renderDetail(id) {
  const deal = deals.find((d) => d.id === id);
  if (!deal) {
    renderBoard();
    return;
  }
  const related = deals
    .filter((d) => d.category === deal.category && d.id !== deal.id)
    .slice(0, 4);
  $("#detail").innerHTML = detailHtml(deal, related);
  $("#board").hidden = true;
  $("#detail").hidden = false;
  document.title = `${deal.title} — DealSleuth`;
  window.scrollTo(0, 0);
}

function route() {
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/([\w-]+)$/);
  if (m) renderDetail(m[1]);
  else renderBoard();
}

function bindControls() {
  $("#search").addEventListener("input", (e) => {
    state.query = e.target.value;
    renderBoard();
  });
  $("#category").addEventListener("change", (e) => {
    state.category = e.target.value;
    renderBoard();
  });
  $("#store").addEventListener("change", (e) => {
    state.store = e.target.value;
    renderBoard();
  });
  $("#discount").addEventListener("change", (e) => {
    state.minDiscount = Number(e.target.value);
    renderBoard();
  });
  $("#sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderBoard();
  });
  $("#clear").addEventListener("click", () => {
    Object.assign(state, { query: "", category: "all", store: "all", minDiscount: 0, sort: "discount" });
    $("#search").value = "";
    $("#category").value = "all";
    $("#store").value = "all";
    $("#discount").value = "0";
    $("#sort").value = "discount";
    renderBoard();
  });
  window.addEventListener("hashchange", route);
}

function stampChecked() {
  const when = new Date(CHECKED_AT).toLocaleString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
  document.querySelectorAll("[data-checked]").forEach((el) => {
    el.textContent = `All ${deals.length} deals checked ${when} UTC`;
  });
}

buildControls();
bindControls();
renderStats();
stampChecked();
route();
