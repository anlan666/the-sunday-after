# The Sunday After

The team that beat Dallas lost its next playoff game six times in ten tries between the 2000 and 2025 NFL seasons. Only the 2007 Giants went on to win the Super Bowl. Green Bay sent Dallas home three times and lost its next game every time.

The app lets the reader follow every postseason opponent that knocked out Dallas or any other NFL franchise. Select a team and season to see its regular-season record, the game it lost, the winner’s remaining playoff path and the individual box scores. Compare all 32 franchises by next-game exits, opponents who went on to win a championship, one-score eliminations or missing the postseason.

## Open the app

Open `index.html` in a modern browser. All data and fonts are bundled, and the page works offline. The game-record and source links use the internet. To deploy on GitHub Pages, select the repository’s main branch and the `/(root)` folder as the publishing source. Other static hosts can serve the same folder.

## Reproduce the numbers

Run `python3 build_data.py` to download the pinned nflverse schedule and regenerate `data.js`. The script needs only the Python standard library. For a local copy, run `python3 build_data.py --csv /path/to/games.csv`. It checks the number of teams each season, playoff-round sizes, duplicate games and postseason ties.

The input snapshot has SHA-256 `1bcbe039057ce97373acea1eeba886eeca02ae5c841e26e02e23832eaf1c661d`. It covers 298 playoff games from 26 completed seasons. The [pinned nflverse schedule](https://github.com/nflverse/nfldata/blob/b1fe30c5b6b5a19cbf51a228a1fea2fa480281f4/data/games.csv) contains game IDs used for box-score links. The results follow franchises across moves, and the Texans enter in 2002. A season is named for the year it began.

Dallas had four wild-card and six divisional exits. Among all other franchises, 75 of 112 wild-card eliminators and 48 of 98 divisional eliminators lost their next game. Weighting these rates by the Dallas split gives 56.2%, compared with 60% for Dallas. The dashboard rounds both values to whole percentages. The small Dallas sample allows individual games to shift the result considerably.

## Credits

The original code is available under the MIT License. Barlow and Barlow Condensed are bundled under their own SIL Open Font Licenses alongside the font files. Scores and identifiers come from nflverse. This fan-made app is independent of the NFL and its clubs. It was created for the [Dallas Cowboys poidh challenge](https://poidh.xyz/base/bounty/1571).
