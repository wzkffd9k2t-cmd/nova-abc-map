# NoVA ABC Store Sales Explorer

Live at kgretail.com/abc-nova/ (Cloudflare Worker `kgretail-abc-nova`, static assets, route `kgretail.com/abc-nova*`).

Map of the 100 open Virginia ABC stores in Northern Virginia (Arlington, Fairfax, Loudoun, Prince William, Alexandria, Fairfax City, Falls Church, Manassas, Manassas Park) plus Stafford, with every store's sales for FY2004 through FY2025. Same stack as RB parking: MapLibre 4.7.1, OpenFreeMap tiles, uPlot.

## Layout
- `public/abc-nova/index.html`: the page
- `public/abc-nova/data.json`: stores. `y[FY] = [gross sales, gallons, spirits & wine taxes, net sales, net store profit, adjusted net profit, store expenses, rate of return %, PDF page]`
- `public/abc-nova/counties.json`: jurisdiction outlines
- `pipeline/`: scripts that built data.json from the ABC annual report PDFs

## Data
Source: the "Analysis of Store Performance" table in each Virginia ABC annual report (General Assembly reports, rga.lis.virginia.gov). For every fiscal year the parsed store rows sum to ABC's Northern Virginia subtotal within $7 of rounding. Closed stores are left off the map. Relocated stores keep their ABC store number, so the history is continuous.

## Deploy
Push to `main` (anything under `public/`) runs `.github/workflows/deploy.yml`, which runs `wrangler deploy`. It needs two repo secrets: `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Annual update
When ABC publishes the FY2026 annual report, download it into `pipeline/raw/` and rerun the pipeline (parse2.py, build.py, events.py, final.py, geocode steps, data.py), then copy the new data.json into `public/abc-nova/`.
