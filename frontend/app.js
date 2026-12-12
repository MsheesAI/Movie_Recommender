const API_BASE =
  window.CINEFLIX_API_BASE ||
  (window.location.port === "8000" ? "" : "http://127.0.0.1:8000");

const state = {
  activeMovie: { title: "The Dark Knight", year: 2008, id: 155 },
  dialogMovie: null,
  selectedGenreChip: "",
  searchTimer: null,
};

const GENRE_PALETTES = {
  Action: ["#7f1d1d", "#1f2937"],
  Adventure: ["#7c2d12", "#1e3a5f"],
  Animation: ["#1d4ed8", "#7e22ce"],
  Comedy: ["#b45309", "#1f2937"],
  Crime: ["#374151", "#111827"],
  Documentary: ["#065f46", "#1f2937"],
  Drama: ["#4c1d95", "#1e1b4b"],
  Family: ["#0f766e", "#1e3a8a"],
  Fantasy: ["#6d28d9", "#831843"],
  History: ["#78350f", "#292524"],
  Horror: ["#450a0a", "#09090b"],
  Music: ["#9d174d", "#1e1b4b"],
  Mystery: ["#1e293b", "#312e81"],
  Romance: ["#9f1239", "#3b0764"],
  "Science Fiction": ["#0369a1", "#1e1b4b"],
  Thriller: ["#1f2937", "#450a0a"],
  War: ["#3f6212", "#1c1917"],
  Western: ["#92400e", "#292524"],
};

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
  const firstGenre = Array.isArray(genres) ? genres[0] : String(genres).split(",")[0].trim();
  const [c1, c2] = GENRE_PALETTES[firstGenre] || ["#334155", "#111827"];
  const angle = 115 + (hashText(title || "movie") % 90);
  return `radial-gradient(circle at 80% 18%, rgba(255,255,255,0.16), transparent 46%), linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
}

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

  const poster = document.createElement("div");
  poster.className = "poster-art";
  poster.style.background = getPosterGradient(movie.title, genresArray);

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

  const posterTitle = document.createElement("h3");
  posterTitle.className = "poster-title";
  posterTitle.textContent = movie.title;

  poster.append(posterTop, posterTitle);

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
