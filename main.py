"""FastAPI service wrapping pipeline/complete_workflow.py with MLflow tracking.

Run with:
    uvicorn main:app --reload
"""

from __future__ import annotations

import os
import logging
import time
from collections import Counter
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import mlflow
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from pipeline.complete_workflow import recommend_movie

logger = logging.getLogger(__name__)

ROOT_DIR = Path(__file__).resolve().parent
MLFLOW_EXPERIMENT = "movie_recommender_api"
MLFLOW_TRACKING_URI = f"sqlite:///{(ROOT_DIR / 'mlflow.db').as_posix()}"

# Shared runtime cache populated on startup (or lazily on first request)
_STATE: dict[str, Any] = {
    "ready": False,
    "startup_run_id": None,
}


# ---------------------------------------------------------------------------
# Pydantic Schemas
# ---------------------------------------------------------------------------
class RecommendationRequest(BaseModel):
    title: str = Field(..., min_length=1, examples=["Inception"])
    top_n: int = Field(default=10, ge=1, le=50)
    release_year: int | None = Field(default=None, ge=1900, le=2030)
    rating_weight: float = Field(default=0.0, ge=0.0, le=1.0)
    genre_filter: str | None = Field(default=None, examples=["Action"])


class MovieRecommendation(BaseModel):
    id: int
    title: str
    year: int | None = None
    score: float
    weighted_rating: float
    genres: str
    director: str


class RecommendationResponse(BaseModel):
    query: str
    top_n: int
    latency_ms: float
    mlflow_run_id: str | None = None
    recommendations: list[MovieRecommendation]


class MovieSummary(BaseModel):
    id: int
    title: str
    year: int | None = None
    weighted_rating: float
    genres: list[str]
    director: str | None = None
    overview: str = ""


# ---------------------------------------------------------------------------
# Internal Helpers (Workflow Cache + MLflow Logging)
# ---------------------------------------------------------------------------
def _get_workflow_cache() -> dict[str, Any]:
    """Access the in-memory cache populated by recommend_movie()."""
    cache = recommend_movie.__defaults__[1]
    if not cache:
        # Trigger one-time initialization via complete_workflow.recommend_movie
        recommend_movie("Inception", top_n=1)
        cache = recommend_movie.__defaults__[1]
    return cache


def _setup_mlflow() -> None:
    mlflow.set_tracking_uri(MLFLOW_TRACKING_URI)
    mlflow.set_experiment(MLFLOW_EXPERIMENT)


def _log_startup_run(cache: dict[str, Any]) -> str | None:
    try:
        df = cache["df"]
        with mlflow.start_run(run_name="api_model_startup") as run:
            mlflow.set_tag("component", "fastapi_startup")
            mlflow.log_params(
                {
                    "model_type": "Hybrid TF-IDF Cosine Similarity",
                    "w_tags": float(cache.get("W_TAGS", 0.55)),
                    "w_meta": float(cache.get("W_META", 0.45)),
                    "min_df": 2,
                    "num_movies": int(len(df)),
                    "tags_vocab_size": int(cache["mat_tfidf_tags"].shape[1]),
                    "meta_vocab_size": int(cache["mat_tfidf_meta"].shape[1]),
                }
            )
            return run.info.run_id
    except Exception as exc:
        logger.warning("MLflow startup logging failed: %s", exc)
        return None


def _log_recommendation_run(
    query: str,
    top_n: int,
    release_year: int | None,
    rating_weight: float,
    genre_filter: str | None,
    recs_df: pd.DataFrame,
    latency_ms: float,
) -> str | None:
    try:
        with mlflow.start_run(run_name=f"rec:{query[:40]}") as run:
            mlflow.set_tag("component", "recommendation_request")
            mlflow.log_params(
                {
                    "query_title": query,
                    "top_n": top_n,
                    "release_year": str(release_year) if release_year is not None else "None",
                    "rating_weight": rating_weight,
                    "genre_filter": genre_filter or "None",
                }
            )
            mlflow.log_metrics(
                {
                    "latency_ms": round(latency_ms, 2),
                    "num_returned": int(len(recs_df)),
                    "top_score": float(recs_df["score"].max()) if not recs_df.empty else 0.0,
                    "mean_score": float(recs_df["score"].mean()) if not recs_df.empty else 0.0,
                    "mean_weighted_rating": (
                        float(recs_df["weighted_rating"].mean()) if not recs_df.empty else 0.0
                    ),
                }
            )
            return run.info.run_id
    except Exception as exc:
        logger.warning("MLflow request logging failed: %s", exc)
        return None


def _run_recommendation(
    title: str,
    top_n: int = 10,
    release_year: int | None = None,
    rating_weight: float = 0.0,
    genre_filter: str | None = None,
) -> RecommendationResponse:
    cache = _get_workflow_cache()
    t0 = time.perf_counter()

    try:
        if release_year is None and rating_weight == 0.0 and not genre_filter:
            # Direct call to complete_workflow.recommend_movie
            recs_df = recommend_movie(title, top_n=top_n)
        else:
            recs_df = cache["recommend"](
                title,
                cache["sim_hybrid"],
                top_n=top_n,
                release_year=release_year,
                rating_weight=rating_weight,
                genre_filter=genre_filter,
                data=cache["df"],
            )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    latency_ms = (time.perf_counter() - t0) * 1000.0
    run_id = _log_recommendation_run(
        query=title,
        top_n=top_n,
        release_year=release_year,
        rating_weight=rating_weight,
        genre_filter=genre_filter,
        recs_df=recs_df,
        latency_ms=latency_ms,
    )

    items = [
        MovieRecommendation(
            id=int(row["id"]),
            title=str(row["title"]),
            year=int(row["year"]) if pd.notna(row["year"]) else None,
            score=float(row["score"]),
            weighted_rating=float(row["weighted_rating"]),
            genres=str(row["genres"]),
            director=str(row["director"]),
        )
        for _, row in recs_df.iterrows()
    ]

    return RecommendationResponse(
        query=title,
        top_n=len(items),
        latency_ms=round(latency_ms, 2),
        mlflow_run_id=run_id,
        recommendations=items,
    )


def _row_to_summary(row: pd.Series) -> MovieSummary:
    return MovieSummary(
        id=int(row["id"]),
        title=str(row["title"]),
        year=int(row["release_year"]) if pd.notna(row["release_year"]) else None,
        weighted_rating=round(float(row["weighted_rating"]), 3),
        genres=list(row["genres_list"]),
        director=row["directors"][0] if row["directors"] else None,
        overview=str(row.get("overview", "")),
    )


# ---------------------------------------------------------------------------
# FastAPI App & Lifespan
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(_app: FastAPI):
    _setup_mlflow()
    cache = _get_workflow_cache()
    _STATE["startup_run_id"] = _log_startup_run(cache)
    _STATE["ready"] = True
    yield


app = FastAPI(
    title="Movie Recommender API",
    description=(
        "Content-based Hybrid Movie Recommendation API powered by "
        "`pipeline/complete_workflow.py` with MLflow experiment tracking."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5500,http://127.0.0.1:5500,http://127.0.0.1:8000",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/")
def root():
    return {
        "service": "Movie Recommender API",
        "docs": "/docs",
        "health": "/health",
        "endpoints": [
            "GET /health",
            "GET /movies",
            "GET /movies/{movie_id}",
            "GET /recommend?title=Inception&top_n=10",
            "POST /recommend",
            "GET /top-rated",
            "GET /genres",
            "GET /mlflow/runs",
        ],
    }


@app.get("/health")
def health():
    cache = _get_workflow_cache()
    return {
        "status": "ok",
        "model_ready": bool(cache),
        "num_movies": int(len(cache["df"])),
        "mlflow_experiment": MLFLOW_EXPERIMENT,
        "mlflow_backend": "sqlite",
        "startup_run_id": _STATE["startup_run_id"],
    }


@app.get("/recommend", response_model=RecommendationResponse)
def recommend_get(
    title: str = Query(..., min_length=1, description="Movie title to get recommendations for"),
    top_n: int = Query(10, ge=1, le=50, description="Number of recommendations to return"),
    release_year: int | None = Query(None, ge=1900, le=2030, description="Optional year for duplicate titles"),
    rating_weight: float = Query(0.0, ge=0.0, le=1.0, description="Optional blend weight for weighted_rating"),
    genre_filter: str | None = Query(None, description="Optional genre filter, e.g. Action"),
):
    return _run_recommendation(
        title=title,
        top_n=top_n,
        release_year=release_year,
        rating_weight=rating_weight,
        genre_filter=genre_filter,
    )


@app.post("/recommend", response_model=RecommendationResponse)
def recommend_post(payload: RecommendationRequest):
    return _run_recommendation(
        title=payload.title,
        top_n=payload.top_n,
        release_year=payload.release_year,
        rating_weight=payload.rating_weight,
        genre_filter=payload.genre_filter,
    )


@app.get("/movies", response_model=list[MovieSummary])
def list_movies(
    q: str | None = Query(None, description="Optional case-insensitive title search"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    df = _get_workflow_cache()["df"]
    if q:
        df = df[df["title"].str.lower().str.contains(q.strip().lower(), na=False, regex=False)]
    page = df.iloc[offset : offset + limit]
    return [_row_to_summary(row) for _, row in page.iterrows()]


@app.get("/movies/{movie_id}", response_model=MovieSummary)
def get_movie_by_id(movie_id: int):
    df = _get_workflow_cache()["df"]
    matches = df[df["id"] == movie_id]
    if matches.empty:
        raise HTTPException(status_code=404, detail=f"Movie with id={movie_id} not found.")
    return _row_to_summary(matches.iloc[0])


@app.get("/top-rated", response_model=list[MovieSummary])
def top_rated_movies(
    top_n: int = Query(10, ge=1, le=50),
    genre: str | None = Query(None, description="Optional genre filter"),
):
    df = _get_workflow_cache()["df"]
    if genre:
        target = genre.strip().lower()
        df = df[df["genres_list"].apply(lambda gs: any(g.lower() == target for g in gs))]
    top = df.sort_values("weighted_rating", ascending=False).head(top_n)
    return [_row_to_summary(row) for _, row in top.iterrows()]


@app.get("/genres")
def list_genres():
    df = _get_workflow_cache()["df"]
    counts = Counter(g for gs in df["genres_list"] for g in gs)
    return [{"genre": g, "count": c} for g, c in counts.most_common()]


@app.get("/mlflow/runs")
def list_mlflow_runs(limit: int = Query(10, ge=1, le=50)):
    _setup_mlflow()
    exp = mlflow.get_experiment_by_name(MLFLOW_EXPERIMENT)
    if exp is None:
        return {"experiment": MLFLOW_EXPERIMENT, "runs": []}

    runs_df = mlflow.search_runs(
        experiment_ids=[exp.experiment_id],
        max_results=limit,
        order_by=["start_time DESC"],
    )
    records = []
    for _, row in runs_df.iterrows():
        records.append(
            {
                "run_id": str(row["run_id"]) if pd.notna(row.get("run_id")) else None,
                "status": str(row["status"]) if pd.notna(row.get("status")) else None,
                "run_name": str(row["tags.mlflow.runName"]) if pd.notna(row.get("tags.mlflow.runName")) else None,
                "component": str(row["tags.component"]) if pd.notna(row.get("tags.component")) else None,
                "query_title": str(row["params.query_title"]) if pd.notna(row.get("params.query_title")) else None,
                "latency_ms": (
                    float(row["metrics.latency_ms"])
                    if pd.notna(row.get("metrics.latency_ms"))
                    else None
                ),
                "top_score": (
                    float(row["metrics.top_score"])
                    if pd.notna(row.get("metrics.top_score"))
                    else None
                ),
            }
        )
    return {"experiment": MLFLOW_EXPERIMENT, "runs": records}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
