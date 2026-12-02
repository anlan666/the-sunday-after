"use strict";

const teams = {
  ARI:"Arizona Cardinals", ATL:"Atlanta Falcons", BAL:"Baltimore Ravens", BUF:"Buffalo Bills",
  CAR:"Carolina Panthers", CHI:"Chicago Bears", CIN:"Cincinnati Bengals", CLE:"Cleveland Browns",
  DAL:"Dallas Cowboys", DEN:"Denver Broncos", DET:"Detroit Lions", GB:"Green Bay Packers",
  HOU:"Houston Texans", IND:"Indianapolis Colts", JAX:"Jacksonville Jaguars", KC:"Kansas City Chiefs",
  LA:"Los Angeles Rams", LAC:"Los Angeles Chargers", LV:"Las Vegas Raiders", MIA:"Miami Dolphins",
  MIN:"Minnesota Vikings", NE:"New England Patriots", NO:"New Orleans Saints", NYG:"New York Giants",
  NYJ:"New York Jets", PHI:"Philadelphia Eagles", PIT:"Pittsburgh Steelers", SEA:"Seattle Seahawks",
  SF:"San Francisco 49ers", TB:"Tampa Bay Buccaneers", TEN:"Tennessee Titans", WAS:"Washington Commanders"
};
const rounds = {WC:"Wild card", DIV:"Divisional", CON:"Conference final", SB:"Super Bowl"};
const data = window.PLAYOFF_DATA;
const get = id => document.getElementById(id);
const winner = game => game.h > game.a ? game.home : game.away;
const involves = (game, team) => game.home === team || game.away === team;
const pct = (n, d) => d ? Math.round(100 * n / d) + "%" : "—";
const count = (rows, fn) => rows.filter(fn).length;
const displayName = (team, year) => {
  if (team === "LA" && year <= 2015) return "St. Louis Rams";
  if (team === "LAC" && year <= 2016) return "San Diego Chargers";
  if (team === "LV" && year <= 2019) return "Oakland Raiders";
  if (team === "WAS" && year <= 2021) return "Washington";
  return teams[team];
};
function box(tag, className, message) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (message !== undefined) el.textContent = message;
  return el;
}
function seasonResult(team, season) {
  if (!season.regular[team]) return null;
  const games = season.games.filter(game => involves(game, team));
  const loss = games.find(game => winner(game) !== team);
  let run = [];
  let foe = null;
  if (loss) {
    foe = winner(loss);
    const index = season.games.indexOf(loss);
    run = season.games.slice(index + 1).filter(game => involves(game, foe));
  }
  return {year:season.year, regular:season.regular[team], games, loss, foe, run,
    missed:games.length === 0, won:games.length > 0 && !loss,
    nextLoss:run.length > 0 && winner(run[0]) !== foe,
    toChampion:!!loss && winner(season.games.at(-1)) === foe};
}
const league = Object.fromEntries(Object.keys(teams).map(team =>
  [team, data.seasons.map(season => seasonResult(team, season)).filter(Boolean)]));
const metricNames = {
  next:"Share of eligible playoff exits in which the opponent lost its next game. Super Bowl exits have no following game.",
  champ:"Share of all playoff exits in which the opponent went on to win that season’s Super Bowl.",
  close:"Share of all playoff exits decided by eight points or fewer, the maximum value of one touchdown and conversion.",
  miss:"Share of played NFL seasons that ended without a postseason appearance."
};
function measure(rows, mode) {
  if (mode === "miss") return [count(rows, r => r.missed), rows.length];
  const losses = rows.filter(r => r.loss);
  if (mode === "champ") return [count(losses, r => r.toChampion), losses.length];
  if (mode === "close") return [count(losses, r => Math.abs(r.loss.h-r.loss.a) <= 8), losses.length];
  return [count(losses, r => r.nextLoss), count(losses, r => r.run.length > 0)];
}
function populateHeadline() {
  const rows = league.DAL;
  const [immediate, eligible] = measure(rows, "next");
  get("next-score").textContent = immediate;
  get("exit-score").textContent = eligible;
  get("champ-score").textContent = measure(rows, "champ")[0];
  const playoffGames = rows.flatMap(r => r.games);
  get("dal-record").textContent = count(playoffGames, g => winner(g) === "DAL") + "–" + count(rows, r => r.loss);
  get("dal-missed").textContent = measure(rows, "miss")[0];
  const rest = Object.entries(league).filter(([t]) => t !== "DAL").flatMap(([,rows]) => rows);
  let matched = 0;
  for (const round of ["WC","DIV","CON"]) {
    const others = rest.filter(r => r.loss?.round === round);
    const sample = count(rows, r => r.loss?.round === round);
    if (sample) matched += sample * count(others, r => r.nextLoss) / others.length;
  }
  get("dal-league").textContent = pct(matched, eligible);
}
let team = "DAL";
let selectedYear = 2023;
let expanded = false;
function gameCard(game, year, first) {
  const card = box("div", "game");
  card.append(box("span","round-tag", (first ? "Exit · " : "") + rounds[game.round]));
  const away = displayName(game.away, year).split(" ").at(-1);
  const home = displayName(game.home, year).split(" ").at(-1);
  card.append(box("b", "", away + " " + game.a + " · " + home + " " + game.h));
  const date = new Intl.DateTimeFormat("en-US", {month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}).format(new Date(game.date+"T12:00:00Z"));
  if (game.espn) {
    const a = box("a", "", date + " box score");
    a.href = "https://www.espn.com/nfl/game/_/gameId/" + encodeURIComponent(game.espn);
    card.append(a);
  } else card.append(box("span", "", date));
  return card;
}
function drawSeason() {
  const chosen = league[team].find(x => x.year === selectedYear);
  const timeline = get("timeline");
  timeline.replaceChildren();
  for (const s of league[team]) {
    const css = s.missed ? "miss" : s.won ? "champ" : "exit";
    const label = s.missed ? "missed playoffs" : s.won ? "won the Super Bowl" : rounds[s.loss.round] + " loss";
    const button = box("button", css, String(s.year));
    button.type = "button";
    button.title = s.year + " · " + label;
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", String(s.year === selectedYear));
    button.addEventListener("click", () => {
      selectedYear = s.year;
      drawSeason();
      get("timeline").querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    });
    timeline.append(button);
  }
  const panel = get("season-detail");
  panel.replaceChildren(box("p","case-title", selectedYear+" season · "+displayName(team, selectedYear)));
  const record = chosen.regular.slice(0, chosen.regular[2] ? 3 : 2).join("–");
  if (chosen.missed) {
    panel.append(box("h3","","Missed the playoffs"),box("p","", "The regular season finished "+record+". There was no postseason game to follow."));
    return;
  }
  if (chosen.won) {
    panel.append(box("h3","","Super Bowl champions"),box("p","", "After a "+record+" regular season, the team won every game on this route."));
  } else {
    panel.append(box("h3","","Out in the "+rounds[chosen.loss.round].toLowerCase()+" against "+displayName(chosen.foe, selectedYear)));
    let after;
    if (chosen.run.length === 0) after = "That loss decided the Super Bowl.";
    else if (chosen.nextLoss) after = "The team that beat them lost its next game.";
    else if (chosen.toChampion) after = "The team that beat them went on to win the Super Bowl.";
    else after = "The team that beat them won "+count(chosen.run, g => winner(g) === chosen.foe)+" more playoff game"+(count(chosen.run, g => winner(g) === chosen.foe) === 1 ? "" : "s")+" before losing.";
    panel.append(box("p","", "Regular-season record "+record+". "+after));
  }
  const line = box("div","games");
  const shown = chosen.won ? chosen.games : [chosen.loss,...chosen.run];
  shown.forEach((g,i) => line.append(gameCard(g, selectedYear, !chosen.won && i === 0)));
  panel.append(line);
}
function chooseTeam(nextTeam) {
  team = nextTeam;
  const lastExit = league[team].filter(r => r.loss).at(-1);
  selectedYear = lastExit ? lastExit.year : league[team].at(-1).year;
  get("team").value = team;
  drawSeason();
  drawRanking();
}
function drawRanking() {
  const metric = get("metric").value;
  get("ranking-note").textContent = metricNames[metric] + " Select a franchise to replay its seasons.";
  const sorted = Object.keys(teams).map(t => {
    const [yes, total] = measure(league[t], metric);
    return {team:t, yes, total, share:total ? yes / total : -1};
  }).sort((a,b) => b.share-a.share || b.total-a.total || teams[a.team].localeCompare(teams[b.team]));
  sorted.forEach((row,idx) => row.rank = idx && row.share === sorted[idx-1].share ? sorted[idx-1].rank : idx+1);
  const rows = expanded ? sorted : sorted.filter((r,i) => i < 5 || r.team === team);
  const wrap = get("ranking");
  wrap.replaceChildren();
  for (const row of rows) {
    const b = box("button","rank-row"+(row.team===team ? " current" : ""));
    b.type = "button";
    b.setAttribute("aria-label","Replay "+teams[row.team]+", "+row.yes+" of "+row.total);
    const track = box("span","track");
    const bar = box("span");
    bar.style.width = Math.max(0,100*row.share)+"%";
    track.append(bar);
    b.append(box("span","rank-no",row.total ? "#"+row.rank : "—"),box("span","",teams[row.team]),track,box("span","rank-num",row.yes+" / "+row.total),box("span","rate",pct(row.yes,row.total)));
    b.addEventListener("click", () => {
      chooseTeam(row.team);
      get("team").focus({preventScroll:true});
      get("replay").scrollIntoView({block:"start"});
    });
    wrap.append(b);
  }
  get("expand").textContent = expanded ? "Show leaders and selected team" : "Show all 32 franchises";
  get("expand").setAttribute("aria-expanded", String(expanded));
}
for (const t of Object.keys(teams).sort((a,b) => teams[a].localeCompare(teams[b]))) {
  get("team").add(new Option(teams[t],t));
}
get("team").value = team;
get("team").addEventListener("change", e => chooseTeam(e.target.value));
get("metric").addEventListener("change",drawRanking);
get("expand").addEventListener("click", () => {expanded = !expanded; drawRanking();});
get("packers-link").addEventListener("click",() => {chooseTeam("DAL");selectedYear=2023;drawSeason();});
populateHeadline();
drawSeason();
drawRanking();
