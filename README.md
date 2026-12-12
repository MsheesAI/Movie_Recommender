# 🎬 CineFlix — Movie Recommender

A content-based movie recommendation system built on the **TMDB 5000** dataset. It combines a
Python data/ML pipeline (Jupyter notebooks + a reusable workflow module) with a **FastAPI** backend,
**MLflow** experiment tracking, and a Netflix-style vanilla HTML/CSS/JS frontend.

Given a movie title, the engine recommends similar films using a **hybrid TF-IDF cosine-similarity**
model over plot text, genres, keywords, top-billed cast, and directors.

---
Screen shot:
<img width="945" height="445" alt="Screenshot 2026-12-12 123104" src="https://github.com/user-attachments/assets/e48020e7-1d4c-49fa-94b7-8f7c57ce6e1e" />


## Table of Contents

- [Features](#features)
- [How It Works](#how-it-works)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Running the App](#running-the-app)
- [API Reference](#api-reference)
- [Example Requests](#example-requests)
- [MLflow Tracking](#mlflow-tracking)
- [Frontend](#frontend)
- [Model Evaluation](#model-evaluation)
- [Configuration & Notes](#configuration--notes)
- [Troubleshooting](#troubleshooting)

---

## Features

- **Hybrid content-based recommender** — weighted blend of TF-IDF similarity over tags and structured metadata.
- **Rich feature engineering** — parsed genres, keywords, cast, crew, production data, release dates, and IMDB-style weighted ratings.
- **Quality re-ranking** — optional `rating_weight` blends normalized `weighted_rating` into similarity scores.
- **Filtering** — filter recommendations by genre and disambiguate duplicate titles with `release_year`.
- **FastAPI REST API** — typed Pydantic request/response models, automatic Swagger docs, and CORS enabled.
- **MLflow tracking** — startup model metadata plus one run per recommendation request (latency, scores, parameters).
- **CineFlix frontend** — hero billboard, search with live dropdown, recommendation grid, genre chips, top-rated rows, rating slider, and movie detail modal.
- **Real movie posters** — fetched keylessly from the Wikipedia/Wikimedia API, batched and cached in `localStorage`.
- **Single-call pipeline** — `pipeline/complete_workflow.py` executes both notebooks once and caches the similarity matrices in memory.

---

## How It Works

```
TMDB CSVs (data/)
      │
      ▼
EDA_data.ipynb ──────────────► cleaning, parsing JSON columns,
      │                         weighted ratings, tags & metadata soup
      ▼
model_training.ipynb ─────────► CountVectorizer / TF-IDF matrices
      │                         + cosine similarity + hybrid matrix
      ▼
complete_workflow.py ─────────► recommend_movie(title, top_n)  (cached)
      │
      ▼
main.py (FastAPI) ────────────► REST endpoints + MLflow logging
      │
      ▼
frontend/ (CineFlix) ─────────► browser UI
```

### 1. Data preparation (`pipeline/EDA_data.ipynb`)

- Merges `tmdb_5000_movies (1).csv` with `tmdb_5000_credits.csv` on `id == movie_id` (not on title, because titles are not unique).
- Audits explicit nulls, hidden zeros (`budget`, `revenue`, `runtime`, `vote_*`), and empty JSON fields (`"[]"`).
- Parses nested JSON strings with safe `ast.literal_eval` helpers into `genres_list`, `keywords_list`, `cast_top5`, `directors`, etc.
- Cleans/imputes runtime, flags released/English movies, and builds:
  - **`weighted_rating`** — IMDB-style Bayesian shrink toward the global mean using the 80th-percentile vote count.
  - **`metadata_soup`** — normalized genres + keywords + top-5 cast + directors.
  - **`tags`** / **`tags_stemmed`** — overview + tagline + metadata, cleaned and Porter-stemmed.
- Produces `df_selected` with the final modelling columns.

### 2. Model training (`pipeline/model_training.ipynb`)

- Filters to released movies and resets the index so positional indices align with the matrices.
- Builds four similarity representations:

| Representation | Vectorizer | Notes |
|---|---|---|
| `sim_bow` | `CountVectorizer` | Baseline bag-of-words on `tags_stemmed` |
| `sim_tfidf_tags` | `TfidfVectorizer` | Unigrams + bigrams, `sublinear_tf=True`, `min_df=2` |
| `sim_tfidf_meta` | `TfidfVectorizer` | Structured metadata only (`metadata_soup`) |
| `sim_hybrid` | Weighted blend | `0.55 * sim_tfidf_tags + 0.45 * sim_tfidf_meta` |

- Defines `resolve_movie_index()` (case-insensitive lookup with suggestions, year disambiguation, and popularity-based tie-breaking) and `recommend()` (top-N, optional year/genre filters and rating re-ranking).
- Compares strategies offline and builds a compact top-30 neighbour index.

### 3. Workflow wrapper (`pipeline/complete_workflow.py`)

`recommend_movie(movie_name, top_n=10)` executes both notebooks' code cells inside a shared namespace,
silences notebook output/plots, and caches the resulting namespace (including `df`, `sim_hybrid`, and `recommend`)
so later calls are instant. It can also be run directly from the command line.

### 4. API layer (`main.py`)

Wraps the cached workflow in FastAPI, validates inputs with Pydantic, serves the static frontend,
and records every request in MLflow (SQLite backend at `mlflow.db`).

---

## Project Structure

```
Movie_Recommender/
├── main.py                        # FastAPI app, endpoints, Pydantic schemas, MLflow logging
├── pipeline/
│   ├── EDA_data.ipynb             # Data audit, cleaning, feature engineering
│   ├── model_training.ipynb       # Vectorizers, similarity matrices, recommend(), evaluation
│   └── complete_workflow.py       # Executes notebooks once and exposes recommend_movie()
├── frontend/
│   ├── index.html                 # CineFlix single-page UI
│   ├── app.js                     # API calls, rendering, search, posters, modal
│   └── styles.css                 # Styling and responsive layout
├── data/
│   ├── tmdb_5000_movies (1).csv   # TMDB movie metadata
│   └── tmdb_5000_credits.csv      # TMDB cast & crew
├── pyproject.toml                 # Project metadata and dependencies
├── uv.lock                        # Locked dependency versions
├── .python-version                # Python 3.12
├── mlflow.db                      # Local MLflow tracking store (generated, gitignored)
└── README.md
```

---

## Tech Stack

| Layer | Tools |
|---|---|
| Language | Python 3.12 |
| Package manager | [uv](https://docs.astral.sh/uv/) |
| API | FastAPI, Uvicorn, Pydantic |
| Data / ML | pandas, NumPy, scikit-learn, SciPy, NLTK (PorterStemmer) |
| Experiment tracking | MLflow (SQLite backend) |
| Notebooks | Jupyter, ipykernel, matplotlib, seaborn, Plotly |
| Frontend | Vanilla HTML5, CSS3, JavaScript (ES2020+) |

---

## Getting Started

### Prerequisites

- Python **3.12+**
- [uv](https://docs.astral.sh/uv/getting-started/installation/) installed
- The two CSV files present in `data/`

### Install

```bash
uv sync
```

This creates `.venv` and installs all dependencies from `pyproject.toml` / `uv.lock`.

> Without `uv`, you can use `pip install -e .` or install the dependencies listed in `pyproject.toml` manually.

---

## Running the App

### Start the API + frontend

```bash
uv run python main.py
```

or with auto-reload:

```bash
uv run uvicorn main:app --reload
```

Then open:

| URL | Description |
|---|---|
| <http://127.0.0.1:8000/> | CineFlix frontend |
| <http://127.0.0.1:8000/docs> | Interactive Swagger UI |
| <http://127.0.0.1:8000/redoc> | ReDoc API docs |
| <http://127.0.0.1:8000/api> | Service info and endpoint list |

> **First request is slow.** On startup the app executes both notebooks and builds the similarity
> matrices (roughly a few thousand × a few thousand dense float matrices), so expect a delay before
> `/health` reports ready. Results are cached in memory for subsequent requests.

### Run the pipeline from the command line

```bash
uv run python pipeline/complete_workflow.py
```

You will be prompted for a movie name and the top-10 recommendations are printed.

### Explore the notebooks

```bash
uv run jupyter notebook
```

Open `pipeline/EDA_data.ipynb` and `pipeline/model_training.ipynb`.

---

## API Reference

Base URL: `http://127.0.0.1:8000`

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api` | Service metadata and endpoint list |
| `GET` | `/health` | Health/readiness, catalog size, MLflow info |
| `GET` | `/recommend` | Recommendations via query parameters |
| `POST` | `/recommend` | Recommendations via JSON body |
| `GET` | `/movies` | Paginated movie list, optional `q` title search |
| `GET` | `/movies/{movie_id}` | Single movie by TMDB id |
| `GET` | `/top-rated` | Top movies by `weighted_rating`, optional genre |
| `GET` | `/genres` | Genre list with movie counts |
| `GET` | `/mlflow/runs` | Recent MLflow runs for the experiment |

### `GET /recommend` parameters

| Parameter | Type | Default | Description |
|---|---|---|---|
| `title` | string (required) | — | Movie title to base recommendations on |
| `top_n` | int | `10` | Number of results (1–50) |
| `release_year` | int | `null` | Disambiguate duplicate titles (1900–2030) |
| `rating_weight` | float | `0.0` | Blend weight for `weighted_rating` (0–1) |
| `genre_filter` | string | `null` | Keep only this genre, e.g. `Action` |

### `POST /recommend` body

```json
{
  "title": "Inception",
  "top_n": 10,
  "release_year": 2010,
  "rating_weight": 0.15,
  "genre_filter": "Science Fiction"
}
```

### Response shape

```json
{
  "query": "Inception",
  "top_n": 10,
  "latency_ms": 42.7,
  "mlflow_run_id": "…",
  "recommendations": [
    {
      "id": 27205,
      "title": "Inception",
      "year": 2010,
      "score": 0.9123,
      "weighted_rating": 8.21,
      "genres": "Action, Science Fiction, Adventure",
      "director": "Christopher Nolan"
    }
  ]
}
```

### Other useful parameters

- `GET /movies?q=batman&limit=8&offset=0`
- `GET /top-rated?top_n=15&genre=Drama`
- `GET /mlflow/runs?limit=10`

---

## Example Requests

```bash
# GET recommendations
curl "http://127.0.0.1:8000/recommend?title=Inception&top_n=5"

# With filters and quality re-ranking
curl "http://127.0.0.1:8000/recommend?title=The%20Dark%20Knight&top_n=10&genre_filter=Action&rating_weight=0.2"

# POST recommendations
curl -X POST "http://127.0.0.1:8000/recommend" \
  -H "Content-Type: application/json" \
  -d '{"title": "Toy Story", "top_n": 5}'

# Search the catalog
curl "http://127.0.0.1:8000/movies?q=batman&limit=5"

# Health check
curl "http://127.0.0.1:8000/health"
```

---

## MLflow Tracking

- **Tracking URI:** `sqlite:///mlflow.db` (in the project root)
- **Experiment:** `movie_recommender_api`

Two kinds of runs are recorded:

1. **`api_model_startup`** — model type, hybrid weights, vocabulary sizes, and catalog size (tagged `component=fastapi_startup`).
2. **`rec:<query>`** — one run per recommendation request with parameters (`query_title`, `top_n`, `release_year`, `rating_weight`, `genre_filter`) and metrics (`latency_ms`, `num_returned`, `top_score`, `mean_score`, `mean_weighted_rating`), tagged `component=recommendation_request`.

Open the MLflow UI:

```bash
uv run mlflow ui --backend-store-uri sqlite:///mlflow.db
```

Then visit <http://127.0.0.1:5000>. You can also inspect runs through `GET /mlflow/runs`.

> MLflow logging is best-effort: if tracking fails, the API still returns recommendations and logs a warning.

---

## Frontend

The CineFlix UI is a single-page app served by FastAPI from `/` (via `StaticFiles`).

Highlights:

- **Hero billboard** with backdrop, poster, weighted rating, genres, and overview.
- **Live search** (`/movies?q=…`) with a debounced dropdown.
- **"Because You Watched …"** recommendation grid with match percentages and per-card metadata.
- **Genre filter** and **rating-weight slider** that re-query the API.
- **Top Rated** row with genre chips (Action, Science Fiction, Drama, etc.).
- **Movie detail modal** with director, genres, overview, and a "More Like This" action.
- **API status indicator** and offline banner with retry.
- **Poster resolution:** real posters come from Wikipedia/Wikimedia (no API key), requested in batches of 12 with rate-limit handling and 2–30 day `localStorage` caching. When no poster is found, a generated genre-themed artwork is shown.

API base URL logic: same-origin on port `8000`, otherwise `http://127.0.0.1:8000/`. Override it by setting `window.CINEFLIX_API_BASE` before `app.js` loads.

---

## Model Evaluation

`model_training.ipynb` compares strategies on a fixed random sample of 400 movies (seed 42) using proxy relevance metrics at `k=10`:

| Metric | Meaning |
|---|---|
| `genre_jaccard@10` | Average genre-set Jaccard overlap between query and recommendations |
| `avg_shared_keywords@10` | Average number of shared keywords |
| `director_hit_rate@10` | Share of queries with at least one same-director recommendation |
| `coverage_pct@10` | Percentage of the catalog surfaced across all queries |
| `mean_weighted_rating` | Average quality of recommended movies |

Benchmarked models: BoW, TF-IDF (1–2 grams), metadata-only TF-IDF, the hybrid blend, and the hybrid with 15% weighted-rating re-ranking. The notebook also runs qualitative benchmarks on titles such as *The Dark Knight*, *Inception*, *Toy Story*, *The Godfather*, and *Avatar*.

> These are offline proxy metrics — there is no ground-truth relevance set or user interaction data.

---

## Configuration & Notes

- **Catalog:** ~4,800 movies after merging, restricted to `status == "Released"` in the model notebook.
- **Data filename:** the movies CSV is literally named `tmdb_5000_movies (1).csv` (with a space and parentheses); keep the name or update the notebook paths.
- **Optional feature cache:** `pipeline/model_training.ipynb` first looks for `data/movies_features.pkl`; if absent, it builds features from the raw CSVs. Pickle files are gitignored.
- **Memory:** the full dense similarity matrices are large; the app keeps the hybrid matrix and dataframe in memory for the lifetime of the process.
- **CORS:** open to all origins (`*`) for local development — tighten this for production.
- **Persistence:** models are rebuilt at startup; nothing is serialized to disk except MLflow runs.
- **Not implemented:** collaborative filtering, user accounts, personalization from watch history, and persistent recommendation caching.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Frontend shows **Offline** | Start the backend on port 8000 with `uv run python main.py`. |
| `Movie '…' not found` (404) | Check spelling; the API returns title suggestions in the error detail. |
| Duplicate titles resolve to the wrong film | Pass `release_year` (e.g. `Batman` with `1966` vs `1989`). |
| First request takes a long time | Expected: the pipeline builds TF-IDF matrices on first use. |
| `FileNotFoundError` for CSVs | Ensure both files exist in `data/` and the movies file keeps its original name. |
| MLflow UI shows no runs | Run the app at least once; `mlflow.db` is created on startup. |
| Port 8000 already in use | Stop the other process or run `uvicorn main:app --port 8001`. |
| Missing posters | Wikipedia may rate-limit or have no image; the UI falls back to generated artwork. |

---

## License

No license file is included in this repository. Add one before redistributing.

Dataset credit: [TMDB 5000 Movie Dataset](https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata) (TMDB metadata; follow TMDB's terms of use).
