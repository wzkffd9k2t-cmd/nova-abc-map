# NoVA ABC Store Sales Explorer

Live at kgretail.com/abc-nova/ (Cloudflare Worker `kgretail-abc-nova`, static assets, route `kgretail.com/abc-nova*`).

Map and analysis of all 114 Virginia ABC store entities (100 open, 10 closed, 4 pop-ups) in Northern Virginia (Arlington, Fairfax, Loudoun, Prince William, Alexandria, Fairfax City, Falls Church, Manassas, Manassas Park) plus Stafford, with every store's sales for FY2004 through FY2025. Same stack as RB parking: MapLibre 4.7.1, OpenFreeMap tiles, uPlot.

## Layout
- `public/abc-nova/index.html`: the page
- `public/abc-nova/data.json` (v2): `stores[]` (one per ABC store number; reused numbers get a `c` suffix key for the closed predecessor), `locs[]` (one per physical address with pin and method), `leases[]` (ABC Board lease records), `meta`.
  - `y[FY] = [gross sales, gallons, spirits & wine taxes, net sales, net store profit, adjusted net profit, store expenses, rate of return %, PDF page, text line]`
  - `L[FY]` = index into `locs` for that FY, or -1 for a split (relocation) year with `S[FY] = [old, new]`
  - `F[FY]` = flags: o opened, c closed, r relocated (ABC record), u address changed without ABC record, t temporarily closed, z no sales, i first year with unpublished opening date, p pop-up
  - `dist[FY]` = N (ABC Northern Virginia district) or F (Fredericksburg district, Stafford rows)
- `web-src/`: page source split into parts; `build.sh` concatenates them into `public/abc-nova/index.html`
- `web-src/themes/yellow.py`: builds the yellow and navy color test at `public/abc-nova/test/yellow/` (noindex) from the same source parts; rerun it after any change in `web-src/`. The live page is not affected
- `public/abc-nova/counties.json`: jurisdiction outlines
- `public/abc-nova/lib/`: self-hosted MapLibre GL 4.7.1 and uPlot 1.6.32 (with licenses); `fonts/`: Inter and JetBrains Mono latin subsets (OFL); `og-darkmap-1200x630.jpg`: social preview image (use a new file name when it changes and update `web-src/head.html`, so phones and apps don't show a cached copy); `og-1200x630.png`: the earlier preview
- `public/_headers`: security headers, no-cache HTML, long cache for versioned lib/ and fonts/
- `pipeline/`: scripts that built data.json from the ABC annual report PDFs

## Data
Source: the "Analysis of Store Performance" table in each Virginia ABC annual report (General Assembly reports, rga.lis.virginia.gov). For every fiscal year the parsed store rows sum to ABC's Northern Virginia subtotal within $7 of rounding. Closed stores are kept (no survivor bias); the page filters them. Relocations, openings and closures come from ABC's dated store-activity tables, curated in `pipeline/v2/curated.py` with the report each comes from. Same-store growth requires full operating years at the same location in every FY compared.

## Lease records (ingestion)
Lease terms come from Virginia ABC Board materials (abc.virginia.gov board meeting pages: "board meeting materials" and "Reports from Chiefs"). To add records: read the document, add an `L(...)` entry in the LEASES list of `pipeline/v2/build_v2.py` with store, SF, rate, escalation, term, options, TI, transaction type, status (REC recommendation / Board approved / Executed), REC and Board dates, document URL and page or slide, and confidence. Leave anything the document does not state as None; never infer commencement or expiration from approval dates. Mark warehouse space `space='warehouse'`. Rerun `python3 build_v2.py` and copy `data_v2.json` to `public/abc-nova/data.json`, bump the `data.json?v=` query in `web-src/js7.js`, run `web-src/build.sh`, push. abc.virginia.gov serves a Cloudflare challenge to scripts, so documents are read in a browser.

## Deploy
Push to `main` (anything under `public/`) runs `.github/workflows/deploy.yml`, which runs `wrangler deploy`. It needs two repo secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Annual update
When ABC publishes the FY2026 annual report, download it into `pipeline/raw/` and rerun the pipeline (parse2.py, build.py, events.py, final.py, geocode steps, data.py), then copy the new data.json into `public/abc-nova/`. For v2: add the year's store-activity events to `pipeline/v2/curated.py` (moves, closures) and `OPEN` in `build_v2.py`, run `geo_old.py` for any new addresses, then `build_v2.py`.

## Lease metrics rule
Lease records are dated by the fiscal year of their earliest REC or Board action. Sales/SF and rent % of sales are computed only for that FY or later, only while the store is at the same premises, and are labeled indicative (start dates not published). Earlier years show N/A.

## QA hook
Appending `?qa=1` exposes `window.__qa` (state and render functions) for automated browser tests. It changes nothing else.

# Bank Branch Explorer

`public/bank-branches/`, served at kgretail.com/bank-branches/ by the same Worker once merged to `main`. It shares the map library and fonts in `public/abc-nova/`.

Shows every FDIC-insured bank office in NoVA, Stafford, DC, Montgomery, Prince George's, Howard, Anne Arundel, Baltimore County and Baltimore City: June 30 deposits for 2017 to 2026, plus dated openings and closings.

- `index.html`, `app.css`, `app.js`: the page (edited directly, no build step)
- `data.json`: one record per FDIC office number. `d` = deposits in $000 per June 30 survey, `b` = bank per survey (index into `banks`), `o`/`x` = opened/closed date, `w` = current or last owner (index into `owners`), `mv` = earlier addresses, `jy` = years the FDIC coded a different jurisdiction, `ap` = approximate pin
- `geo.json`: jurisdiction outlines and highways (Census)

Refresh (openings and closings change weekly, deposits each September):

```
pip install pyshp shapely
python3 pipeline/banks/fetch.py /tmp/fdic
python3 pipeline/banks/build.py /tmp/fdic cb_2023_us_county_500k.zip public/bank-branches/data.json
```

When a new survey year is out, raise `Y1` in `build.py`. The build stops if a year's branch count or deposit total differs from the FDIC rows. The rules for what counts as an opening, a closing and an owner are at the top of `build.py`.

# Landing page

`landing/public/index.html` is kgretail.com itself (Worker `kgretail-landing`). A push to `main` under `landing/` deploys it through `.github/workflows/deploy-landing.yml`. This copy was taken from the live page on Dec 23, 2026; edit it here from now on, because deploying an older copy from elsewhere would overwrite it.
