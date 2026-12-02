"""Rebuild the static game's data from nflverse's pinned public schedule."""

import argparse
import csv
import hashlib
import io
import json
from collections import Counter
from pathlib import Path
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parent
COMMIT = "b1fe30c5b6b5a19cbf51a228a1fea2fa480281f4"
SOURCE = f"https://raw.githubusercontent.com/nflverse/nfldata/{COMMIT}/data/games.csv"
FIRST, LAST = 2000, 2025
ALIASES = {"SD": "LAC", "STL": "LA", "OAK": "LV"}
PLAYOFFS = ("WC", "DIV", "CON", "SB")


def franchise(team):
    return ALIASES.get(team, team)


def game_row(row):
    return {
        "id": row["game_id"],
        "date": row["gameday"],
        "round": row["game_type"],
        "away": franchise(row["away_team"]),
        "home": franchise(row["home_team"]),
        "a": int(row["away_score"]),
        "h": int(row["home_score"]),
        "neutral": row["location"] == "Neutral",
        "espn": row["espn"],
    }


def build(raw):
    source = list(csv.DictReader(io.StringIO(raw.decode())))
    seasons = []
    for year in range(FIRST, LAST + 1):
        rows = [r for r in source if int(r["season"]) == year and r["home_score"] and r["away_score"]]
        reg = [game_row(r) for r in rows if r["game_type"] == "REG"]
        post = sorted((game_row(r) for r in rows if r["game_type"] in PLAYOFFS), key=lambda r: r["date"])
        counts = Counter(g["round"] for g in post)
        assert counts == {"WC": 4 if year < 2020 else 6, "DIV": 4, "CON": 2, "SB": 1}, (year, counts)
        assert len({g["id"] for g in post}) == len(post)
        assert all(g["h"] != g["a"] for g in post)
        teams = sorted({g[key] for g in reg for key in ("home", "away")})
        assert len(teams) == (31 if year < 2002 else 32)
        records = {t: [0, 0, 0] for t in teams}
        for g in reg:
            if g["a"] == g["h"]:
                records[g["away"]][2] += 1
                records[g["home"]][2] += 1
            else:
                winner, loser = (g["home"], g["away"]) if g["h"] > g["a"] else (g["away"], g["home"])
                records[winner][0] += 1
                records[loser][1] += 1
        seasons.append({"year": year, "regular": records, "games": post})
    return {"first": FIRST, "last": LAST, "commit": COMMIT, "sourceSha256": hashlib.sha256(raw).hexdigest(), "seasons": seasons}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", type=Path, help="Use an already downloaded copy of the pinned games.csv.")
    args = parser.parse_args()
    raw = args.csv.read_bytes() if args.csv else urlopen(SOURCE, timeout=45).read()
    built = build(raw)
    payload = json.dumps(built, ensure_ascii=False, separators=(",", ":"))
    (ROOT / "data.js").write_text("window.PLAYOFF_DATA=" + payload + ";\n")
    print(f"{len(built['seasons'])} complete postseasons, {sum(len(x['games']) for x in built['seasons'])} playoff games.")
