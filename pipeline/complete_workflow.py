"""Single-function workflow that runs EDA_data.ipynb & model_training.ipynb and returns 10 recommendations."""

import contextlib
import io
import json
import os
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


def recommend_movie(movie_name: str, top_n: int = 10, _cache: dict = {}):
    """Run EDA_data.ipynb and model_training.ipynb (cached) and return top_n recommendations."""
    if not _cache:
        pipeline_dir = Path(__file__).resolve().parent
        prev_cwd = Path.cwd()
        os.chdir(pipeline_dir)

        orig_show = plt.show
        plt.show = lambda *args, **kwargs: plt.close("all")

        ns = {"display": lambda *args, **kwargs: None}
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                for nb_name in ("EDA_data.ipynb", "model_training.ipynb"):
                    nb = json.loads((pipeline_dir / nb_name).read_text(encoding="utf-8"))
                    for cell in nb["cells"]:
                        if cell["cell_type"] == "code":
                            src = "".join(cell["source"])
                            exec(compile(src, nb_name, "exec"), ns)
            _cache.update(ns)
        finally:
            plt.show = orig_show
            os.chdir(prev_cwd)

    return _cache["recommend"](
        movie_name,
        _cache["sim_hybrid"],
        top_n=top_n,
        data=_cache["df"],
    )


if __name__ == "__main__":
    movie = input("Enter a movie name: ").strip()
    print(recommend_movie(movie, top_n=10).to_string(index=False))
