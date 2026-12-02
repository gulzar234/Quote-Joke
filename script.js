// APIs (both are free, need no API key, and support CORS)
const QUOTE_API = "https://dummyjson.com/quotes/random";
const JOKE_API = "https://v2.jokeapi.dev/joke/Any?safe-mode&blacklistFlags=nsfw,religious,political,racist,sexist,explicit";

const els = {
  tabs: document.querySelectorAll(".tab"),
  text: document.getElementById("text"),
  author: document.getElementById("author"),
  loader: document.getElementById("loader"),
  error: document.getElementById("error"),
  generate: document.getElementById("generate"),
  copy: document.getElementById("copy"),
  favorite: document.getElementById("favorite"),
  clear: document.getElementById("clear"),
  favList: document.getElementById("fav-list"),
};

let mode = "quote";
let current = null; // { type, text, author }
let favorites = [];

try {
  favorites = JSON.parse(localStorage.getItem("favorites")) || [];
} catch {
  favorites = [];
}

function setLoading(isLoading) {
  els.loader.classList.toggle("hidden", !isLoading);
  els.generate.disabled = isLoading;
  if (isLoading) {
    els.text.textContent = "";
    els.author.textContent = "";
    els.error.classList.add("hidden");
  }
}

function showError(message) {
  els.text.textContent = "";
  els.error.textContent = message;
  els.error.classList.remove("hidden");
}

async function fetchQuote() {
  const res = await fetch(QUOTE_API);
  if (!res.ok) throw new Error(`Quote API error (${res.status})`);
  const data = await res.json();
  return { type: "quote", text: `“${data.quote}”`, author: `— ${data.author}` };
}

async function fetchJoke() {
  const res = await fetch(JOKE_API);
  if (!res.ok) throw new Error(`Joke API error (${res.status})`);
  const data = await res.json();
  if (data.error) throw new Error(data.message || "Joke API returned an error");
  const text = data.type === "twopart" ? `${data.setup}\n\n${data.delivery}` : data.joke;
  return { type: "joke", text, author: `Category: ${data.category}` };
}

async function generate() {
  setLoading(true);
  try {
    current = mode === "quote" ? await fetchQuote() : await fetchJoke();
    els.text.textContent = current.text;
    els.author.textContent = current.author;
  } catch (err) {
    current = null;
    showError(navigator.onLine
      ? "Could not load content. Please try again."
      : "You appear to be offline. Check your connection.");
    console.error(err);
  } finally {
    setLoading(false);
  }
}

function switchMode(newMode) {
  mode = newMode;
  els.tabs.forEach((t) => {
    const active = t.dataset.mode === mode;
    t.classList.toggle("active", active);
    t.setAttribute("aria-selected", active);
  });
  generate();
}

async function copyCurrent() {
  if (!current) return;
  const original = els.copy.textContent;
  try {
    await navigator.clipboard.writeText(`${current.text}\n${current.author}`);
    els.copy.textContent = "Copied!";
  } catch {
    els.copy.textContent = "Failed";
  }
  setTimeout(() => (els.copy.textContent = original), 1200);
}

function saveFavorites() {
  localStorage.setItem("favorites", JSON.stringify(favorites));
}

function addFavorite() {
  if (!current) return;
  if (favorites.some((f) => f.text === current.text)) return;
  favorites.unshift(current);
  saveFavorites();
  renderFavorites();
}

function removeFavorite(index) {
  favorites.splice(index, 1);
  saveFavorites();
  renderFavorites();
}

function renderFavorites() {
  els.favList.innerHTML = "";
  if (!favorites.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No favorites yet.";
    els.favList.appendChild(li);
    return;
  }
  favorites.forEach((item, i) => {
    const li = document.createElement("li");
    const box = document.createElement("div");
    const t = document.createElement("div");
    t.className = "fav-text";
    t.textContent = item.text;
    const small = document.createElement("small");
    small.textContent = item.author;
    box.append(t, small);
    const del = document.createElement("button");
    del.textContent = "✕";
    del.setAttribute("aria-label", "Remove favorite");
    del.addEventListener("click", () => removeFavorite(i));
    li.append(box, del);
    els.favList.appendChild(li);
  });
}

els.tabs.forEach((t) => t.addEventListener("click", () => switchMode(t.dataset.mode)));
els.generate.addEventListener("click", generate);
els.copy.addEventListener("click", copyCurrent);
els.favorite.addEventListener("click", addFavorite);
els.clear.addEventListener("click", () => {
  favorites = [];
  saveFavorites();
  renderFavorites();
});

renderFavorites();
generate();
