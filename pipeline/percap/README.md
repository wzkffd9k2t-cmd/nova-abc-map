# Per-capita test page data

`public/abc-nova/test/percap.json` is built from:

1. `extract_abc_by_jur.js`: loads the explorer locally with `?qa=1` and sums gross sales, gallons and operating stores by jurisdiction and FY, using the explorer's own `mktSet`/`jurAt` logic (FY2025 total $404,627,372).
2. Census Population Estimates Program county files (July 1 estimates):
   - 2003-2009: `datasets/2000-2010/intercensal/county/co-est00int-tot.csv`
   - 2010-2019: `datasets/2010-2020/intercensal/county/asrh/cc-est2020int-alldata-51.csv` (AGEGRP 0, YEAR 2-11)
   - 2020-2025: `datasets/2020-2025/counties/totals/co-est2025-alldata.csv` (Vintage 2025)
   all under https://www2.census.gov/programs-surveys/popest/

Run: `python3 build_percap.py <dir with co00.csv cc10.csv co25.csv abc_by_jur.json> ../../public/abc-nova/test/percap.json`

FY population = mean of July 1 (FY-1) and July 1 (FY).
