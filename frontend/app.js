const API_BASE =
  window.CINEFLIX_API_BASE ||
  (window.location.port === "8000" ? "" : "http://127.0.0.1:8000/");

const state = {
  activeMovie: { title: "The Dark Knight", year: 2008, id: 155 },
  dialogMovie: null,
  selectedGenreChip: "",
  searchTimer: null,
};

const GENRE_PALETTES = {
  Action: ["#991b1b", "#18181b", "#ef4444"],
  Adventure: ["#9a3412", "#1e3a5f", "#f97316"],
  Animation: ["#1d4ed8", "#6b21a8", "#60a5fa"],
  Comedy: ["#b45309", "#1f2937", "#fbbf24"],
  Crime: ["#334155", "#09090b", "#94a3b8"],
  Documentary: ["#065f46", "#1f2937", "#34d399"],
  Drama: ["#5b21b6", "#1e1b4b", "#a78bfa"],
  Family: ["#0f766e", "#1e3a8a", "#2dd4bf"],
  Fantasy: ["#6d28d9", "#831843", "#c084fc"],
  History: ["#78350f", "#292524", "#d97706"],
  Horror: ["#450a0a", "#09090b", "#dc2626"],
  Music: ["#9d174d", "#1e1b4b", "#f472b6"],
  Mystery: ["#1e293b", "#312e81", "#818cf8"],
  Romance: ["#9f1239", "#3b0764", "#fb7185"],
  "Science Fiction": ["#0369a1", "#1e1b4b", "#38bdf8"],
  Thriller: ["#1f2937", "#450a0a", "#f87171"],
  War: ["#3f6212", "#1c1917", "#a3e635"],
  Western: ["#92400e", "#292524", "#f59e0b"],
};

function getGenrePalette(genres = []) {
  const firstGenre = Array.isArray(genres) ? genres[0] : String(genres).split(",")[0].trim();
  return GENRE_PALETTES[firstGenre] || ["#334155", "#0f172a", "#e50914"];
}

function getBannerMonogram(title) {
  const words = String(title || "M")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w && !["the", "a", "an", "of"].includes(w.toLowerCase()));
  if (!words.length) return String(title || "M").slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function createBannerSvg(primaryGenre) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("class", "banner-svg");
  svg.setAttribute("aria-hidden", "true");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute("fill", "currentColor");

  // Clean thematic silhouette icon per genre
  const icons = {
    Action: "M35 4 12 36h18l-3 24 25-34H34l1-22z",
    "Science Fiction": "M32 6a26 26 0 1 0 0 52 26 26 0 0 0 0-52zm0 6a20 20 0 0 1 17 9.5L19 42a20 20 0 0 1 13-30zm0 40a20 20 0 0 1-11.2-3.4L50 28.1A20 20 0 0 1 32 52z",
    Horror: "M32 6C19 6 12 16 12 28c0 9 5 15 10 18v8h20v-8c5-3 10-9 10-18C52 16 45 6 32 6zm-8 24a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm16 0a4 4 0 1 1 0-8 4 4 0 0 1 0 8z",
    Romance: "M32 54s-22-13.5-22-28a12 12 0 0 1 22-6.7A12 12 0 0 1 54 26c0 14.5-22 28-22 28z",
    Drama: "M10 12h44v32c0 8-10 12-22 12S10 52 10 44V12zm12 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm20 0a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm-18 14c3 4 13 4 16 0H24z",
    Comedy: "M32 6a26 26 0 1 0 0 52 26 26 0 0 0 0-52zm-9 18a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm18 0a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm-19 14h20c-1.8 6.5-5.8 10-10 10s-8.2-3.5-10-10z",
    Animation: "M32 6l7.5 15.2L56 23.6 44 35.3l2.8 16.5L32 44l-14.8 7.8L20 35.3 8 23.6l16.5-2.4L32 6z",
    Adventure: "M32 4L4 56h56L32 4zm0 16l16 30H16l16-30z",
    Crime: "M32 6L10 16v14c0 14 9.5 25.5 22 28 12.5-2.5 22-14 22-28V16L32 6z",
    Thriller: "M32 6L6 54h52L32 6zm-3 18h6v14h-6V24zm0 18h6v6h-6v-6z",
    Fantasy: "M32 4l4 18 18 4-18 4-4 18-4-18-18-4 18-4 4-18z",
    Documentary:
      "M32 14C18.7 14 8 22.1 8 32s10.7 18 24 18 24-8.1 24-18S45.3 14 32 14zm0 6c8.8 0 16.3 5 19.4 12-3.1 7-10.6 12-19.4 12S15.7 39 12.6 32C15.7 25 23.2 20 32 20zm0 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z",
    Family: "M32 8 8 30h8v24h32V30h8L32 8zM22 34h8v12h-8V34zm12 0h8v12h-8V34z",
    History:
      "M8 18h48L32 6 8 18zm8 6h6v20h-6V24zm10 0h6v20h-6V24zm10 0h6v20h-6V24zm10 0h6v20h-6V24zM10 50h44v8H10v-8z",
    Music: "M44 8v24.4A10 10 0 1 0 52 42V20h8V8H44zM22 26v20.4A10 10 0 1 0 30 56V38h8V26H22z",
    Mystery:
      "M40 8a16 16 0 1 0 9.9 28.6L60 46.7 55 52 44.6 41.6A16 16 0 0 0 40 8zm0 6a10 10 0 1 1 0 20 10 10 0 0 1 0-20z",
    War: "M32 8C19 8 10 17.6 10 30v10h10v-9c0-6.6 5.4-12 12-12s12 5.4 12 12v9h10V30C54 17.6 45 8 32 8zM20 44h24v12H20V44z",
    Western:
      "M8 40c8-8 16-11 24-11s16 3 24 11c-2 3.5-6 5-10 5H18c-4 0-8-1.5-10-5zm12-6c1.5-9 6-18 12-18s10.5 9 12 18c-4-2-8-3-12-3s-8 1-12 3z",
  };
  path.setAttribute("d", icons[primaryGenre] || "M10 10h44v44H10V10zm12 10v24l20-12-20-12z");
  svg.appendChild(path);
  return svg;
}

const els = {
  navbar: document.getElementById("navbar"),
  statusDot: document.getElementById("statusDot"),
  statusLabel: document.getElementById("statusLabel"),
  apiStatus: document.getElementById("apiStatus"),
  offlineBanner: document.getElementById("offlineBanner"),
  apiBaseText: document.getElementById("apiBaseText"),
  retryBtn: document.getElementById("retryBtn"),
  searchForm: document.getElementById("searchForm"),
  searchInput: document.getElementById("searchInput"),
  searchDropdown: document.getElementById("searchDropdown"),
  heroBackdrop: document.getElementById("heroBackdrop"),
  heroPhoto: document.getElementById("heroPhoto"),
  heroPoster: document.getElementById("heroPoster"),
  heroYear: document.getElementById("heroYear"),
  heroRating: document.getElementById("heroRating"),
  heroTitle: document.getElementById("heroTitle"),
  heroGenres: document.getElementById("heroGenres"),
  heroOverview: document.getElementById("heroOverview"),
  heroRecommendBtn: document.getElementById("heroRecommendBtn"),
  heroInfoBtn: document.getElementById("heroInfoBtn"),
  recTitle: document.getElementById("recTitle"),
  recMeta: document.getElementById("recMeta"),
  recGrid: document.getElementById("recGrid"),
  recGenreFilter: document.getElementById("recGenreFilter"),
  ratingWeightSlider: document.getElementById("ratingWeightSlider"),
  ratingWeightValue: document.getElementById("ratingWeightValue"),
  genreChips: document.getElementById("genreChips"),
  topRatedTitle: document.getElementById("topRatedTitle"),
  topRatedRow: document.getElementById("topRatedRow"),
  actionRow: document.getElementById("actionRow"),
  scifiRow: document.getElementById("scifiRow"),
  dramaRow: document.getElementById("dramaRow"),
  dialog: document.getElementById("movieDialog"),
  dialogHero: document.getElementById("dialogHero"),
  dialogPhoto: document.getElementById("dialogPhoto"),
  dialogPoster: document.getElementById("dialogPoster"),
  dialogTitle: document.getElementById("dialogTitle"),
  dialogMeta: document.getElementById("dialogMeta"),
  dialogOverview: document.getElementById("dialogOverview"),
  dialogDirector: document.getElementById("dialogDirector"),
  dialogGenres: document.getElementById("dialogGenres"),
  dialogCloseBtn: document.getElementById("dialogCloseBtn"),
  dialogCancelBtn: document.getElementById("dialogCancelBtn"),
  dialogRecommendBtn: document.getElementById("dialogRecommendBtn"),
  footerStats: document.getElementById("footerStats"),
  toast: document.getElementById("toast"),
};

function hashText(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function getPosterGradient(title, genres = []) {
  const [c1, c2, accent] = getGenrePalette(genres);
  const seed = hashText(title || "movie");
  const angle = 110 + (seed % 110);
  const spotX = 18 + (seed % 65);
  const spotY = 12 + ((seed >> 3) % 45);
  return `radial-gradient(circle at ${spotX}% ${spotY}%, ${accent}55, transparent 48%), linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
}

// --- Real movie artwork -----------------------------------------------------
// Wikipedia/Wikimedia exposes film poster images through a keyless, CORS-safe
// API. Visible cards are batched into title lookups (up to 50 titles per call),
// cached locally, and retried politely when the API is rate-limited.
const POSTER_CACHE_PREFIX = "cineflix:poster:v2:";
const POSTER_BATCH_SIZE = 12;
const POSTER_REQUEST_GAP = 700;
const posterMemory = new Map();
const posterWaiters = new Map();
const posterPendingMovies = new Map();
const posterAttempts = new Map();
let posterFlushTimer = null;
let posterFlushActive = false;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function normalizePosterTitle(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizePageTitle(value) {
  return String(value || "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function buildPosterCandidates(movie) {
  const title = String(movie?.title || "").trim();
  if (!title) return [];
  const year = movie?.year ? String(movie.year) : "";
  const candidates = [];
  if (year) candidates.push(`${title} (${year} film)`);
  candidates.push(`${title} (film)`);
  candidates.push(title);
  if (year) candidates.push(`${title} (${year})`);
  return [...new Set(candidates)];
}

function getPosterKey(movie) {
  if (movie?.id != null) return `id:${movie.id}`;
  const title = normalizePosterTitle(movie?.title);
  if (!title) return "";
  return `title:${title}:${movie?.year || ""}`;
}

function readStoredPoster(key) {
  try {
    const raw = localStorage.getItem(POSTER_CACHE_PREFIX + key);
    if (!raw) return undefined;
    const entry = JSON.parse(raw);
    if (!entry || typeof entry.t !== "number") return undefined;
    const maxAge = entry.u
      ? 1000 * 60 * 60 * 24 * 30
      : 1000 * 60 * 60 * 24 * 2;
    if (Date.now() - entry.t > maxAge) return undefined;
    return entry.u || null;
  } catch {
    return undefined;
  }
}

function storePoster(key, url) {
  try {
    localStorage.setItem(
      POSTER_CACHE_PREFIX + key,
      JSON.stringify({ u: url, t: Date.now() })
    );
  } catch {
    // Storage can be unavailable (private mode); memory cache still works.
  }
}

async function resolvePosterBatch(batch) {
  const candidateMap = new Map();
  const titles = [];

  batch.forEach(({ key, movie }) => {
    buildPosterCandidates(movie).forEach((title, rank) => {
      const normalized = normalizePageTitle(title);
      if (!normalized) return;
      titles.push(title);
      const existing = candidateMap.get(normalized);
      if (!existing || rank < existing.rank) {
        candidateMap.set(normalized, { key, rank });
      }
    });
  });

  if (!titles.length) return new Map();

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    redirects: "1",
    prop: "pageimages|extracts",
    piprop: "thumbnail",
    pithumbsize: "500",
    pilicense: "any",
    exintro: "1",
    explaintext: "1",
    exsentences: "1",
    titles: titles.join("|"),
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let data;
  try {
    const res = await fetch(
      `https://en.wikipedia.org/w/api.php?${params.toString()}`,
      { signal: controller.signal, headers: { Accept: "application/json" } }
    );
    if (!res.ok) {
      const error = new Error(`Wikipedia request failed (${res.status})`);
      error.status = res.status;
      error.retryAfter = Number(res.headers.get("Retry-After")) || 0;
      throw error;
    }
    data = await res.json();
  } finally {
    clearTimeout(timer);
  }

  const titleToCandidate = new Map(candidateMap);

  const applyAlias = (from, to) => {
    const entry = candidateMap.get(normalizePageTitle(from));
    if (entry) titleToCandidate.set(normalizePageTitle(to), entry);
  };
  (data?.query?.normalized || []).forEach((item) => applyAlias(item.from, item.to));
  (data?.query?.redirects || []).forEach((item) => applyAlias(item.from, item.to));

  const bestByKey = new Map();
  Object.values(data?.query?.pages || {}).forEach((page) => {
    if (!page?.thumbnail?.source) return;
    const pageKey = normalizePageTitle(page.title);
    let entry = titleToCandidate.get(pageKey);

    if (!entry) {
      for (const [candidate, candidateEntry] of candidateMap) {
        if (pageKey.startsWith(`${candidate} `)) {
          entry = candidateEntry;
          break;
        }
      }
    }
    if (!entry) return;

    const extract = String(page.extract || "");
    const year = String(batch.find(({ key }) => key === entry.key)?.movie?.year || "");
    const extractYears = extract.match(/\b(?:19|20)\d{2}\b/g) || [];
    const isFilm =
      /\b(film|movie)\b/i.test(extract) ||
      /\(film\)/i.test(page.title) ||
      entry.rank <= 1;
    const yearMatches =
      !year ||
      entry.rank <= 1 ||
      !extractYears.length ||
      extractYears.includes(year);

    if (!isFilm || !yearMatches) return;

    const current = bestByKey.get(entry.key);
    if (!current || entry.rank < current.rank) {
      bestByKey.set(entry.key, {
        rank: entry.rank,
        url: String(page.thumbnail.source).split("?")[0],
      });
    }
  });

  const results = new Map();
  batch.forEach(({ key }) => {
    results.set(key, bestByKey.get(key)?.url || null);
  });
  return results;
}

function schedulePosterFlush() {
  if (posterFlushTimer || posterFlushActive) return;
  posterFlushTimer = setTimeout(() => {
    posterFlushTimer = null;
    flushPosterBatches();
  }, 90);
}

async function flushPosterBatches() {
  if (posterFlushActive) return;
  posterFlushActive = true;

  try {
    while (posterPendingMovies.size) {
      const batch = [];
      for (const [key, movie] of posterPendingMovies) {
        batch.push({ key, movie });
        if (batch.length >= POSTER_BATCH_SIZE) break;
      }
      batch.forEach(({ key }) => posterPendingMovies.delete(key));

      try {
        const results = await resolvePosterBatch(batch);

        batch.forEach(({ key }) => {
          const url = results.get(key) || null;
          posterMemory.set(key, url);
          storePoster(key, url);
          posterAttempts.delete(key);

          const waiters = posterWaiters.get(key) || [];
          posterWaiters.delete(key);
          waiters.forEach((apply) => apply(url));
        });
      } catch (error) {
        // Rate limits and network hiccups are transient: retry the batch later
        // instead of caching a miss for days.
        let retryDelay = 1600;
        batch.forEach(({ key, movie }) => {
          const attempts = (posterAttempts.get(key) || 0) + 1;
          posterAttempts.set(key, attempts);
          if (attempts < 3) {
            posterPendingMovies.set(key, movie);
          } else {
            posterAttempts.delete(key);
            const waiters = posterWaiters.get(key) || [];
            posterWaiters.delete(key);
            waiters.forEach((apply) => apply(null));
          }
        });
        if (error?.status === 429) {
          retryDelay = Math.max(2500, (error.retryAfter || 0) * 1000);
        }
        await delay(retryDelay);
      }

      if (posterPendingMovies.size) await delay(POSTER_REQUEST_GAP);
    }
  } finally {
    posterFlushActive = false;
    if (posterPendingMovies.size) schedulePosterFlush();
  }
}

function paintPoster(poster, url) {
  if (!url || !poster || !poster.isConnected || poster.dataset.posterApplied) {
    return;
  }
  poster.dataset.posterApplied = "1";

  const backdrop = document.createElement("img");
  backdrop.className = "banner-photo";
  backdrop.alt = "";
  backdrop.decoding = "async";
  backdrop.addEventListener(
    "load",
    () => poster.classList.add("has-photo"),
    { once: true }
  );
  backdrop.addEventListener("error", () => backdrop.remove(), { once: true });

  const print = document.createElement("img");
  print.className = "banner-poster";
  print.alt = `${poster.dataset.movieTitle || "Movie"} poster`;
  print.decoding = "async";
  print.addEventListener(
    "load",
    () => poster.classList.add("has-poster"),
    { once: true }
  );
  print.addEventListener("error", () => print.remove(), { once: true });

  backdrop.src = url;
  print.src = url;
  poster.prepend(backdrop);
  poster.appendChild(print);
}

function requestRealPoster(movie, apply) {
  const key = getPosterKey(movie);
  if (!key) return;

  if (posterMemory.has(key)) {
    apply(posterMemory.get(key));
    return;
  }

  const stored = readStoredPoster(key);
  if (stored !== undefined) {
    posterMemory.set(key, stored);
    apply(stored);
    return;
  }

  const waiters = posterWaiters.get(key);
  if (waiters) waiters.push(apply);
  else posterWaiters.set(key, [apply]);

  if (!posterPendingMovies.has(key)) posterPendingMovies.set(key, movie);
  schedulePosterFlush();
}

function queueRealPoster(poster, movie) {
  requestRealPoster(movie, (url) => paintPoster(poster, url));
}

let heroPosterToken = 0;
let dialogPosterToken = 0;

function resetPosterArt(photo, poster) {
  if (photo) {
    photo.onload = null;
    photo.onerror = null;
    photo.classList.remove("visible");
    photo.removeAttribute("src");
  }
  if (poster) {
    poster.onload = null;
    poster.onerror = null;
    poster.classList.remove("visible");
    poster.removeAttribute("src");
  }
}

function revealPosterArt(photo, poster, url, onReady) {
  if (!url || !photo || !poster) return;
  photo.onload = () => photo.classList.add("visible");
  photo.onerror = () => photo.classList.remove("visible");
  poster.onload = () => {
    poster.classList.add("visible");
    if (onReady) onReady(true);
  };
  poster.onerror = () => {
    poster.classList.remove("visible");
    if (onReady) onReady(false);
  };
  photo.src = url;
  poster.src = url;
}

const cardPosterMovies = new WeakMap();
const posterObserver =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            observer.unobserve(entry.target);
            const movie = cardPosterMovies.get(entry.target);
            if (movie) queueRealPoster(entry.target, movie);
          });
        },
        { rootMargin: "360px 0px" }
      )
    : null;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    els.toast.hidden = true;
  }, 3200);
}

async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data.detail) detail = data.detail;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(detail);
  }
  return res.json();
}

function setStatus(online, text) {
  els.statusDot.classList.remove("online", "offline");
  els.statusDot.classList.add(online ? "online" : "offline");
  els.statusLabel.textContent = text;
  els.apiStatus.title = online
    ? "Connected to FastAPI Movie Recommender"
    : "Backend offline — run: uv run python main.py";
  els.offlineBanner.hidden = online;
}

function renderSkeletons(container, count = 10) {
  container.replaceChildren();
  for (let i = 0; i < count; i += 1) {
    const sk = document.createElement("div");
    sk.className = "skeleton";
    container.appendChild(sk);
  }
}

function createMovieCard(movie, { rank = null, showMatch = false } = {}) {
  const genresArray = Array.isArray(movie.genres)
    ? movie.genres
    : String(movie.genres || "")
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);

  const card = document.createElement("button");
  card.type = "button";
  card.className = "movie-card";
  card.addEventListener("click", () => openMovieModal(movie.id, movie));

  const [ , , accentColor] = getGenrePalette(genresArray);
  const primaryGenre = genresArray[0] || "Movie";
  const seed = hashText(movie.title || "movie");

  const poster = document.createElement("div");
  poster.className = "poster-art";
  poster.style.background = getPosterGradient(movie.title, genresArray);
  poster.style.setProperty("--banner-accent", accentColor);
  poster.style.setProperty("--orb-x", `${18 + (seed % 64)}%`);
  poster.style.setProperty("--orb-y", `${8 + ((seed >> 3) % 42)}%`);
  poster.style.setProperty("--shard-angle", `${-16 + (seed % 33)}deg`);
  poster.style.setProperty("--horizon-y", `${34 + ((seed >> 5) % 34)}%`);

  const art = document.createElement("div");
  art.className = "banner-art";

  const shard = document.createElement("span");
  shard.className = "banner-shard";

  const orb = document.createElement("span");
  orb.className = "banner-orb";

  const horizon = document.createElement("span");
  horizon.className = "banner-horizon";

  art.append(shard, orb, horizon);

  const emblem = document.createElement("div");
  emblem.className = "banner-emblem";
  emblem.appendChild(createBannerSvg(primaryGenre));

  const watermark = document.createElement("span");
  watermark.className = "banner-watermark";
  watermark.textContent = getBannerMonogram(movie.title);

  const accentBar = document.createElement("span");
  accentBar.className = "banner-accent-bar";
  accentBar.style.background = `linear-gradient(90deg, ${accentColor}, transparent)`;

  const sweep = document.createElement("span");
  sweep.className = "banner-sweep";

  const posterTop = document.createElement("div");
  posterTop.className = "poster-top";

  if (rank !== null) {
    const rankEl = document.createElement("span");
    rankEl.className = "rank-tag";
    rankEl.textContent = `#${rank}`;
    posterTop.appendChild(rankEl);
  } else {
    const spacer = document.createElement("span");
    posterTop.appendChild(spacer);
  }

  if (showMatch && typeof movie.score === "number") {
    const matchEl = document.createElement("span");
    matchEl.className = "match-tag";
    matchEl.textContent = `${Math.round(movie.score * 100)}% Match`;
    posterTop.appendChild(matchEl);
  }

  const posterBottom = document.createElement("div");
  posterBottom.className = "poster-bottom";

  const kicker = document.createElement("span");
  kicker.className = "poster-kicker";
  kicker.textContent = movie.year ? `${primaryGenre} · ${movie.year}` : primaryGenre;

  const posterTitle = document.createElement("h3");
  posterTitle.className = "poster-title";
  const titleLength = String(movie.title || "").length;
  if (titleLength > 30) posterTitle.classList.add("poster-title--xlong");
  else if (titleLength > 20) posterTitle.classList.add("poster-title--long");
  posterTitle.textContent = movie.title;

  posterBottom.append(kicker, posterTitle);
  poster.append(art, emblem, watermark, posterTop, posterBottom, sweep, accentBar);

  poster.dataset.movieTitle = movie.title || "Movie";
  cardPosterMovies.set(poster, movie);
  if (posterObserver) posterObserver.observe(poster);
  else queueRealPoster(poster, movie);

  const body = document.createElement("div");
  body.className = "card-body";

  const meta = document.createElement("div");
  meta.className = "card-meta";
  const yearEl = document.createElement("span");
  yearEl.textContent = movie.year || "N/A";
  const ratingEl = document.createElement("span");
  ratingEl.className = "card-rating";
  ratingEl.textContent = `★ ${Number(movie.weighted_rating || 0).toFixed(2)}`;
  meta.append(yearEl, ratingEl);

  const genreEl = document.createElement("div");
  genreEl.className = "card-genres";
  genreEl.textContent = genresArray.slice(0, 3).join(" · ") || "Movie";

  const dirEl = document.createElement("div");
  dirEl.className = "card-director";
  dirEl.textContent = movie.director ? `Dir: ${movie.director}` : "";

  body.append(meta, genreEl, dirEl);
  card.append(poster, body);
  return card;
}

function updateHero(movie) {
  state.activeMovie = movie;
  const genres = Array.isArray(movie.genres)
    ? movie.genres
    : String(movie.genres || "")
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);

  els.heroTitle.textContent = movie.title;
  els.heroYear.textContent = movie.year ? String(movie.year) : "";
  els.heroRating.textContent = movie.weighted_rating
    ? `★ ${Number(movie.weighted_rating).toFixed(2)} Weighted Rating`
    : "";
  els.heroOverview.textContent = movie.overview || "Explore movies with similar themes, cast, and direction.";
  els.heroBackdrop.style.background = getPosterGradient(movie.title, genres);

  heroPosterToken += 1;
  const posterToken = heroPosterToken;
  resetPosterArt(els.heroPhoto, els.heroPoster);
  requestRealPoster(movie, (url) => {
    if (posterToken !== heroPosterToken) return;
    revealPosterArt(els.heroPhoto, els.heroPoster, url);
  });

  els.heroGenres.replaceChildren();
  genres.slice(0, 4).forEach((g) => {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = g;
    els.heroGenres.appendChild(pill);
  });
}

async function loadRecommendations(title, releaseYear = null) {
  renderSkeletons(els.recGrid, 10);

  const genre = els.recGenreFilter.value;
  const ratingWeight = Number(els.ratingWeightSlider.value);
  const params = new URLSearchParams({ title, top_n: "10" });
  if (releaseYear) params.set("release_year", String(releaseYear));
  if (genre) params.set("genre_filter", genre);
  if (ratingWeight > 0) params.set("rating_weight", String(ratingWeight));

  els.recTitle.replaceChildren();
  els.recTitle.append("Because You Watched ");
  const span = document.createElement("span");
  span.className = "accent";
  span.textContent = releaseYear ? `${title} (${releaseYear})` : title;
  els.recTitle.appendChild(span);

  try {
    const data = await apiGet(`/recommend?${params.toString()}`);
    els.recMeta.textContent = `${data.top_n} recommendations · ${data.latency_ms.toFixed(1)} ms · MLflow run ${
      data.mlflow_run_id ? data.mlflow_run_id.slice(0, 8) : "local"
    }`;

    els.recGrid.replaceChildren();
    if (!data.recommendations.length) {
      const empty = document.createElement("p");
      empty.className = "section-subtitle";
      empty.textContent = "No movies matched the selected genre filter.";
      els.recGrid.appendChild(empty);
      return;
    }

    data.recommendations.forEach((movie, idx) => {
      els.recGrid.appendChild(createMovieCard(movie, { rank: idx + 1, showMatch: true }));
    });
  } catch (err) {
    els.recGrid.replaceChildren();
    const msg = document.createElement("p");
    msg.className = "section-subtitle";
    msg.textContent = err.message;
    els.recGrid.appendChild(msg);
    showToast(err.message);
  }
}

async function loadHeroMovie(movieIdOrTitle) {
  try {
    if (typeof movieIdOrTitle === "number") {
      const movie = await apiGet(`/movies/${movieIdOrTitle}`);
      updateHero(movie);
    } else {
      const matches = await apiGet(`/movies?q=${encodeURIComponent(movieIdOrTitle)}&limit=1`);
      if (matches.length) updateHero(matches[0]);
    }
  } catch {
    // keep fallback hero copy
  }
}

async function loadRow(container, path, { rank = false } = {}) {
  renderSkeletons(container, 7);
  try {
    const movies = await apiGet(path);
    container.replaceChildren();
    movies.forEach((movie, idx) => {
      container.appendChild(createMovieCard(movie, { rank: rank ? idx + 1 : null }));
    });
  } catch {
    container.replaceChildren();
  }
}

async function loadGenres() {
  try {
    const genres = await apiGet("/genres");
    els.recGenreFilter.replaceChildren();
    const allOpt = document.createElement("option");
    allOpt.value = "";
    allOpt.textContent = "All Genres";
    els.recGenreFilter.appendChild(allOpt);

    els.genreChips.replaceChildren();
    const allChip = document.createElement("button");
    allChip.type = "button";
    allChip.className = "genre-chip active";
    allChip.textContent = "All";
    allChip.addEventListener("click", () => selectGenreChip("", allChip));
    els.genreChips.appendChild(allChip);

    genres.forEach(({ genre, count }) => {
      const opt = document.createElement("option");
      opt.value = genre;
      opt.textContent = genre;
      els.recGenreFilter.appendChild(opt);

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "genre-chip";
      chip.append(genre);
      const countEl = document.createElement("span");
      countEl.className = "genre-count";
      countEl.textContent = String(count);
      chip.appendChild(countEl);
      chip.addEventListener("click", () => selectGenreChip(genre, chip));
      els.genreChips.appendChild(chip);
    });
  } catch {
    // ignore
  }
}

function selectGenreChip(genre, activeBtn) {
  state.selectedGenreChip = genre;
  els.genreChips.querySelectorAll(".genre-chip").forEach((b) => b.classList.remove("active"));
  activeBtn.classList.add("active");

  els.topRatedTitle.textContent = genre ? `Top Rated in ${genre}` : "Top Rated on CineFlix";
  const path = genre
    ? `/top-rated?top_n=15&genre=${encodeURIComponent(genre)}`
    : "/top-rated?top_n=15";
  loadRow(els.topRatedRow, path, { rank: true });
}

async function openMovieModal(movieId, fallbackMovie = null) {
  let movie = fallbackMovie;
  try {
    movie = await apiGet(`/movies/${movieId}`);
  } catch {
    // use fallback metadata from card
  }
  if (!movie) return;

  state.dialogMovie = movie;
  const genres = Array.isArray(movie.genres)
    ? movie.genres
    : String(movie.genres || "")
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);

  els.dialogHero.style.background = getPosterGradient(movie.title, genres);

  dialogPosterToken += 1;
  const posterToken = dialogPosterToken;
  els.dialogHero.classList.remove("has-poster");
  resetPosterArt(els.dialogPhoto, els.dialogPoster);
  requestRealPoster(movie, (url) => {
    if (posterToken !== dialogPosterToken) return;
    revealPosterArt(els.dialogPhoto, els.dialogPoster, url, (hasPoster) => {
      els.dialogHero.classList.toggle("has-poster", hasPoster);
    });
  });

  els.dialogTitle.textContent = movie.title;
  els.dialogMeta.replaceChildren();

  const y = document.createElement("span");
  y.textContent = movie.year || "N/A";
  const r = document.createElement("span");
  r.style.color = "#46d369";
  r.style.fontWeight = "700";
  r.textContent = `★ ${Number(movie.weighted_rating || 0).toFixed(2)}`;
  els.dialogMeta.append(y, r);

  els.dialogOverview.textContent = movie.overview || "No plot overview available.";
  els.dialogDirector.textContent = movie.director || "Unknown";
  els.dialogGenres.textContent = genres.join(", ") || "N/A";

  els.dialog.showModal();
}

function hideSearchDropdown() {
  els.searchDropdown.hidden = true;
  els.searchInput.setAttribute("aria-expanded", "false");
}

async function handleSearchInput() {
  const q = els.searchInput.value.trim();
  if (q.length < 2) {
    hideSearchDropdown();
    return;
  }

  try {
    const matches = await apiGet(`/movies?q=${encodeURIComponent(q)}&limit=8`);
    els.searchDropdown.replaceChildren();
    if (!matches.length) {
      const empty = document.createElement("div");
      empty.className = "search-item";
      empty.textContent = "No matching movies found";
      els.searchDropdown.appendChild(empty);
    } else {
      matches.forEach((m) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "search-item";
        item.setAttribute("role", "option");

        const t = document.createElement("span");
        t.className = "search-item-title";
        t.textContent = m.title;

        const meta = document.createElement("span");
        meta.className = "search-item-meta";
        meta.textContent = `${m.year || "N/A"} · ★ ${Number(m.weighted_rating || 0).toFixed(1)}`;

        item.append(t, meta);
        item.addEventListener("click", () => {
          hideSearchDropdown();
          els.searchInput.value = m.title;
          updateHero(m);
          loadRecommendations(m.title, m.year);
          document.getElementById("recommendationsSection").scrollIntoView({ behavior: "smooth" });
        });
        els.searchDropdown.appendChild(item);
      });
    }
    els.searchDropdown.hidden = false;
    els.searchInput.setAttribute("aria-expanded", "true");
  } catch {
    hideSearchDropdown();
  }
}

async function init() {
  els.apiBaseText.textContent = API_BASE || window.location.origin;

  try {
    const health = await apiGet("/health");
    setStatus(true, `${health.num_movies.toLocaleString()} movies`);
    els.footerStats.textContent = `Catalog: ${health.num_movies.toLocaleString()} released movies · MLflow experiment: ${health.mlflow_experiment}`;

    await Promise.all([
      loadHeroMovie(155),
      loadGenres(),
      loadRecommendations("The Dark Knight", 2008),
      loadRow(els.topRatedRow, "/top-rated?top_n=15", { rank: true }),
      loadRow(els.actionRow, "/top-rated?top_n=15&genre=Action"),
      loadRow(els.scifiRow, "/top-rated?top_n=15&genre=Science%20Fiction"),
      loadRow(els.dramaRow, "/top-rated?top_n=15&genre=Drama"),
    ]);
  } catch {
    setStatus(false, "Offline");
    renderSkeletons(els.recGrid, 5);
  }
}

// Event Listeners
window.addEventListener("scroll", () => {
  els.navbar.classList.toggle("scrolled", window.scrollY > 36);
});

els.searchInput.addEventListener("input", () => {
  clearTimeout(state.searchTimer);
  state.searchTimer = setTimeout(handleSearchInput, 220);
});

els.searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = els.searchInput.value.trim();
  if (!q) return;
  hideSearchDropdown();
  await loadHeroMovie(q);
  await loadRecommendations(q);
  document.getElementById("recommendationsSection").scrollIntoView({ behavior: "smooth" });
});

document.addEventListener("click", (e) => {
  if (!els.searchForm.contains(e.target)) hideSearchDropdown();
});

els.heroRecommendBtn.addEventListener("click", () => {
  loadRecommendations(state.activeMovie.title, state.activeMovie.year || null);
  document.getElementById("recommendationsSection").scrollIntoView({ behavior: "smooth" });
});

els.heroInfoBtn.addEventListener("click", () => {
  if (state.activeMovie?.id) openMovieModal(state.activeMovie.id, state.activeMovie);
});

els.recGenreFilter.addEventListener("change", () => {
  loadRecommendations(state.activeMovie.title, state.activeMovie.year || null);
});

els.ratingWeightSlider.addEventListener("input", () => {
  els.ratingWeightValue.textContent = `${Math.round(Number(els.ratingWeightSlider.value) * 100)}%`;
});

els.ratingWeightSlider.addEventListener("change", () => {
  loadRecommendations(state.activeMovie.title, state.activeMovie.year || null);
});

document.querySelectorAll(".arrow-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const row = document.getElementById(btn.dataset.target);
    const dir = Number(btn.dataset.dir);
    if (row) row.scrollBy({ left: dir * 680, behavior: "smooth" });
  });
});

els.dialogCloseBtn.addEventListener("click", () => els.dialog.close());
els.dialogCancelBtn.addEventListener("click", () => els.dialog.close());
els.dialog.addEventListener("click", (e) => {
  if (e.target === els.dialog) els.dialog.close();
});

els.dialogRecommendBtn.addEventListener("click", () => {
  if (!state.dialogMovie) return;
  const movie = state.dialogMovie;
  els.dialog.close();
  updateHero(movie);
  loadRecommendations(movie.title, movie.year || null);
  document.getElementById("recommendationsSection").scrollIntoView({ behavior: "smooth" });
});

els.retryBtn.addEventListener("click", init);

init();
