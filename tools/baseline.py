"""Compare both forecasts with a naive one, on the same test periods.

Usage: python3 tools/baseline.py  (reads dashboard/data.json)
"""
import json
from pathlib import Path

D = json.loads((Path(__file__).parents[1] / "dashboard/data.json").read_text())


def score(true, guess):
    n, mean = len(true), sum(true) / len(true)
    miss = [t - g for t, g in zip(true, guess)]
    same_way = sum((true[i] > true[i - 1]) == (guess[i] > guess[i - 1]) for i in range(1, n))
    return (sum(map(abs, miss)) / n, 100 * sum(abs(m / t) for m, t in zip(miss, true)) / n,
            1 - sum(m * m for m in miss) / sum((t - mean) ** 2 for t in true), 100 * same_way / (n - 1))


def compare(model, series, errors, lag, naive):
    n = len(errors)
    true = series[-n:]
    for name, guess in ((model, [t - e for t, e in zip(true, errors)]), (naive, series[-n - lag:-lag])):
        print("%-28s MAE %4.0f  MAPE %.1f%%  R2 %.2f  direction %.0f%%" % (name, *score(true, guess)))


compare("SARIMAX, monthly", D["monthly"], D["errM"], 12, "  same month last year")
compare("LSTM, weekly", D["weekly"], D["errW"], 1, "  same as last week")
