"""Download the FDIC BankFind data behind the bank branch map into a raw folder.

Usage: python3 fetch.py RAW_DIR
Source: https://api.fdic.gov/banks (sod, locations, history). No key needed.
"""
import json, pathlib, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = "https://api.fdic.gov/banks/"
COUNTIES = ["51013", "51059", "51107", "51153", "51179", "51510", "51600", "51610",
            "51683", "51685", "11001", "24003", "24005", "24027", "24031", "24033", "24510"]
PAGE = 5000


def pull(endpoint, filters):
    rows, offset = [], 0
    while True:
        q = urllib.parse.urlencode({"filters": filters, "limit": PAGE, "offset": offset, "sort_by": "ID"})
        with urllib.request.urlopen(f"{BASE}{endpoint}?{q}", timeout=90) as r:
            d = json.load(r)
        rows += [x["data"] for x in d["data"]]
        offset += PAGE
        if offset >= d["meta"]["total"]:
            assert len(rows) == d["meta"]["total"], (endpoint, filters, len(rows), d["meta"]["total"])
            return {"index": d["meta"]["index"], "rows": rows}


def jobs(c):
    st, cn = c[:2], int(c[2:])
    return {
        f"sod_{c}": ("sod", f"STCNTYBR:{int(c)} AND YEAR:[2017 TO 2030]"),
        f"loc_{c}": ("locations", f"STCNTY:{c}"),
        f"hist_{c}": ("history", f"OFF_PSTNUM:{int(st)} AND OFF_CNTYNUM:{cn} AND EFFYEAR:[2016 TO 2030]"),
    }


if __name__ == "__main__":
    out = pathlib.Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    todo = {k: v for c in COUNTIES for k, v in jobs(c).items()}
    with ThreadPoolExecutor(6) as ex:
        for name, res in zip(todo, ex.map(lambda v: pull(*v), todo.values())):
            (out / f"{name}.json").write_text(json.dumps(res))
            print(name, len(res["rows"]), res["index"]["name"])
