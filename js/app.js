import { LEVELS, DECK_SIZE } from "./words.js";

const $ = (sel) => document.querySelector(sel);
const views = [...document.querySelectorAll(".view")];

const state = {
  level: null,
  deck: [],        // [{ hanzi, pinyin, english, status: null | "known" | "learning" }]
  index: 0,
};

/* ---------- Helpers ---------- */

// Fisher–Yates on a copy, then take the first n.
function sample(arr, n) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

function showView(name) {
  views.forEach((v) => (v.hidden = v.dataset.view !== name));
  document.dispatchEvent(new CustomEvent("viewchange", { detail: name }));
  window.scrollTo({ top: 0 });
}

/* ---------- Levels ---------- */

const tones = ["tone-green", "tone-orange", "tone-cream"];

function renderLevels() {
  const grid = $("#level-grid");
  grid.innerHTML = "";
  LEVELS.forEach((lvl, i) => {
    const btn = document.createElement("button");
    btn.className = `level-card ${tones[i % 3]}`;
    btn.innerHTML = `
      <span class="level-tag">${lvl.tag}</span>
      <span class="level-name">${lvl.name}</span>
      <p class="level-blurb">${lvl.blurb}</p>
      <span class="level-go">Study 15 words →</span>
      <span class="level-numeral" aria-hidden="true">${lvl.numeral}</span>`;
    btn.addEventListener("click", () => (location.hash = `#/study/${lvl.id}`));
    grid.appendChild(btn);
  });
}

/* ---------- Study ---------- */

const card = $("#card");

function newDeck(words) {
  state.deck = words.map(([hanzi, pinyin, english]) => ({ hanzi, pinyin, english, status: null }));
  state.index = 0;
}

function startLevel(id) {
  const lvl = LEVELS.find((l) => l.id === id);
  if (!lvl) return (location.hash = "#/levels");
  state.level = lvl;
  newDeck(sample(lvl.words, DECK_SIZE));
  $("#study-title").textContent = lvl.name;
  showView("study");
  renderCard(false);
}

function renderCard(animate = true) {
  const item = state.deck[state.index];
  const paint = () => {
    card.classList.remove("is-flipped", "state-known", "state-learning");
    if (item.status) card.classList.add(`state-${item.status}`);
    const hz = $("#hanzi");
    hz.textContent = item.hanzi;
    hz.classList.toggle("long", item.hanzi.length >= 4);
    $("#pinyin").textContent = item.pinyin;
    $("#english").textContent = item.english;
    const back = $("#back-hanzi");
    back.textContent = `${item.hanzi} · `;
    const py = document.createElement("span");
    py.className = "py";
    py.textContent = item.pinyin;
    back.appendChild(py);
    $("#counter").textContent = `${state.index + 1} / ${state.deck.length}`;
    $("#progress-bar").style.width = `${((state.index + 1) / state.deck.length) * 100}%`;
  };

  if (!animate) return paint();
  card.classList.add("slide-out");
  setTimeout(() => {
    card.classList.remove("slide-out");
    paint();
    card.classList.add("slide-in");
    setTimeout(() => card.classList.remove("slide-in"), 300);
  }, 180);
}

function flip() {
  card.classList.toggle("is-flipped");
}

function go(delta) {
  const next = state.index + delta;
  if (next < 0) return;
  if (next >= state.deck.length) return showResults();
  state.index = next;
  renderCard();
}

function mark(status) {
  state.deck[state.index].status = status;
  go(1);
}

/* ---------- Results ---------- */

function showResults() {
  const known = state.deck.filter((w) => w.status === "known").length;
  $("#known-count").textContent = known;
  $("#results-title").textContent =
    known === state.deck.length ? "太棒了!" : known >= state.deck.length / 2 ? "很好!" : "加油!";
  $(".results-score").innerHTML = `<strong>${known}</strong> of ${state.deck.length} known`;

  const list = $("#results-list");
  list.innerHTML = "";
  state.deck.forEach((w) => {
    const chip = document.createElement("div");
    chip.className = `result-chip ${w.status === "known" ? "known" : "learning"}`;
    chip.innerHTML = `<span class="zh"></span><span class="en"></span>`;
    chip.querySelector(".zh").textContent = w.hanzi;
    chip.querySelector(".en").textContent = `${w.pinyin} — ${w.english}`;
    list.appendChild(chip);
  });

  $("#review-missed").hidden = known === state.deck.length;
  showView("results");
}

/* ---------- Events ---------- */

card.addEventListener("click", flip);
$("#prev").addEventListener("click", () => go(-1));
$("#next").addEventListener("click", () => go(1));
$("#mark-known").addEventListener("click", () => mark("known"));
$("#mark-learning").addEventListener("click", () => mark("learning"));
$("#reshuffle").addEventListener("click", () => state.level && startLevel(state.level.id));
$("#again").addEventListener("click", () => state.level && startLevel(state.level.id));
$("#review-missed").addEventListener("click", () => {
  const missed = state.deck.filter((w) => w.status !== "known");
  newDeck(sample(missed.map((w) => [w.hanzi, w.pinyin, w.english]), missed.length));
  showView("study");
  renderCard(false);
});

document.addEventListener("keydown", (e) => {
  if ($(".view-study").hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === " ") {
    e.preventDefault(); // stop a focused button from also "clicking"
    document.activeElement?.blur();
    flip();
  }
  else if (e.key === "ArrowRight") go(1);
  else if (e.key === "ArrowLeft") go(-1);
  else if (e.key === "1") mark("learning");
  else if (e.key === "2") mark("known");
});

/* ---------- Router ---------- */

function route() {
  const hash = location.hash || "#/";
  const study = hash.match(/^#\/study\/(\d+)/);
  if (study) startLevel(Number(study[1]));
  else if (hash.startsWith("#/levels")) showView("levels");
  else showView("landing");
}

renderLevels();
window.addEventListener("hashchange", route);
route();
