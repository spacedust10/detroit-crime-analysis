# Detroit crime analysis

Where and when is crime reported in Detroit, which hot spots hold up to a statistical test, and can next month be forecast? This project answers those questions with 750,650 police reports from August 2016 to October 2025.

**[Open the live dashboard](https://spacedust10.github.io/detroit-crime-analysis/)**. It runs in the browser, with nothing to install.

[![Heat map of property crime reports in Detroit, drawn as a 3D map of hexagons with the tallest ones downtown](docs/preview.jpg)](https://spacedust10.github.io/detroit-crime-analysis/#/place/night)

## What we found

- Real hot spots are rare. Of 1,639 city squares, 31 pass the Getis-Ord Gi\* test, and 27 of those are downtown or in Midtown.
- A tenth of the street corners hold 37% of all reports.
- Reports peak every July or August. By weekday they differ by only about 4%.
- From 2017 to 2024, burglary reports fell by a third and robbery by half. Weapons reports rose 74%.
- Liquor licenses explain less than they seem to. The correlation with reports is 0.50, and it drops to 0.35 without the ten squares that have the most licenses.
- Ten of the eleven precincts had fewer reports in the last 12 months than in the 12 before, though the last month is incomplete.

## Can it be forecast?

Month by month, yes, within limits. Week by week, our neural network did not earn its place.

Both models were scored on periods they were not fitted on, next to the simplest possible guess for the same periods.

| Forecast | Average miss (MAE) | In percent (MAPE) | R² | Right direction |
|---|---|---|---|---|
| SARIMAX, 34 months ahead in one go | 403 reports a month | 6.3% | 0.28 | 79% |
| Guess: same month last year | 513 | 7.7% | 0.14 | 76% |
| LSTM, one week ahead | 94 reports a week | 6.5% | 0.47 | 48% |
| Guess: same as last week | 83 | 5.6% | 0.62 | 45% |

SARIMAX misses by about a fifth less than last year's number, and it gets the seasons right. The LSTM does worse than repeating last week. Asked for a whole year, it settles on a flat line, so it should not be used for planning.

`python3 tools/baseline.py` reproduces this table.

## How it was done

| Question | Method | Libraries |
|---|---|---|
| Is the data usable? | Missing values, duplicate columns, position checks | pandas, seaborn |
| Where are reports dense? | Kernel density, heat maps, counts per precinct and neighborhood | SciPy, Folium, Plotly |
| Which hot spots are real? | Getis-Ord Gi\*, global and local Moran's I with 999 permutations | PySAL, GeoPandas |
| Do reports form clusters? | DBSCAN on 20,000 sampled reports | scikit-learn |
| Do liquor licenses matter? | Nearest-neighbor distance, Pearson and Spearman correlation | SciPy |
| What comes next? | SARIMAX (1,1,1)(1,1,1,12) per month and per precinct, LSTM per week | statsmodels, Keras |

The dashboard shows the results in 25 figures. Each one explains how to read it, which method and settings are behind it, and what to be careful about. It is a single HTML file in plain JavaScript, SVG, canvas and WebGL, without a chart library.

## What to be careful about

- These are reports, not crimes. Busy places and places with more police produce more of them, and the counts are not adjusted for population.
- Published positions are moved to the nearest intersection, so nothing can be said about a single address.
- The Gi\* test was run 1,639 times without correcting for it, so a few of the 31 hot spots may be false alarms.
- DBSCAN depends on one setting. At the 330 meters we used, the largest cluster holds about half the sample, so we do not count its clusters as evidence of hot spots.
- The LSTM stopped training based on the same weeks it was scored on, which makes its score slightly too good.
- The first five months and the last month of the data are incomplete.

The project began with the question of where police might be needed. We do not recommend using these forecasts to decide that: more patrols lead to more reports, and the next forecast would then point to the same places.

## Run it yourself

The dashboard needs only a browser: download [`docs/index.html`](docs/index.html) and open it.

The notebook and the data are stored with [Git LFS](https://git-lfs.com), and the crime data alone is 284 MB. The notebook was run with Python 3.13.

```bash
git lfs install
git clone https://github.com/spacedust10/detroit-crime-analysis.git
cd detroit-crime-analysis
pip install jupyterlab pandas geopandas scipy scikit-learn statsmodels tensorflow \
  esda libpysal splot matplotlib seaborn plotly folium dash ipywidgets
jupyter lab analysis.ipynb
```

The exact versions are in [`requirements.txt`](requirements.txt), which lists the whole environment, including packages this project does not use.

To change the dashboard, edit the files in [`dashboard/`](dashboard) and run `python3 dashboard/build.py`. To test it, open the page with reduced motion turned on and paste [`dashboard/check.js`](dashboard/check.js) into the browser console. It draws every figure in every setting and lists what is wrong.

## What is where

| Path | Content |
|---|---|
| [`analysis.ipynb`](analysis.ipynb) | The full analysis, from cleaning to forecasts |
| [`docs/index.html`](docs/index.html) | The live dashboard, as built |
| [`dashboard/`](dashboard) | Source of the dashboard |
| [`data/`](data) | Crime reports, liquor licenses, precinct borders |
| [`reports/`](reports) | Project proposal and progress report |
| [`tools/`](tools) | Data export and the forecast baseline |

## Team and data

Course project for IMSE 586, Big Data Analytics and Visualization, fall 2025, by Aditya Sreenath, Sruthy Rajesh Bindhu and Vinit Gunaki.

The data comes from the City of Detroit: [police incident reports](https://data.detroitmi.gov/datasets/detroitmi::rms-crime-incidents/explore) and liquor licenses.
