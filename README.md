# Nogueiredo Study

Website of the working paper **“Geogenic arsenic in a small schist-hosted stream: multi-element, seasonal and ⁸⁷Sr/⁸⁶Sr evidence from Nogueiredo (NW Spain)”** — Xoel López Vázquez, Universidade de Vigo.

Live site: https://xlopvaz.github.io/nogueiredo-study/

## What is here

| Path | Content |
| --- | --- |
| `index.html` | The article (static HTML, no build step) |
| `assets/css/` | Editorial stylesheet and self-hosted font declarations |
| `assets/js/figures.js` | All figures (D3) and the map (Leaflet), drawn from `data/data.json` |
| `assets/js/main.js` | Reading progress, contents tracking, reveal on scroll |
| `assets/vendor/` | D3 7.9.0 and Leaflet 1.9.4 (vendored) |
| `assets/fonts/` | Newsreader and IBM Plex (SIL Open Font License) |
| `data/data.json` | All results shown on the site |

## Data

`data/data.json` was generated from the laboratory workbooks of the three campaigns (2 and 12 March, 9 September 2026) and the MC-ICP-MS Sr isotope summary. It holds the measured concentrations, LODs, coordinates of points m1–m25 and the derived results (seasonal ratios, regression, Cook's distance, PCA, z-scores, Spearman correlations, isotope mixing). Waters are in µg/L and solids in µg/g dry mass.

## Local preview

```
python3 -m http.server 8000
```
then open http://localhost:8000.

The earlier thesis website is at https://xlopvaz.github.io/environmental_study/.
