import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import {
  ListOrdered,
  Trophy,
  BookOpen,
  ChartColumn,
  Settings,
  RefreshCw,
  Plus,
  Pin,
  ChevronDown,
  ChevronsUpDown,
  Search,
  X,
  Check,
  Star,
  ArrowUp,
  Copy,
} from "lucide-react";
import { initial, local, update } from "./data.mjs";
import records from "./records.json";
import "./style.css";
const names = [
  "Premier League",
  "Bundesliga",
  "La Liga",
  "Serie A",
  "Champions League",
  "FA Cup",
  "Carabao Cup",
  "Emirates Cup",
  "Community Shield",
  "DFB-Pokal",
  "German Supercup",
  "Copa del Rey",
  "Supercopa de España",
  "Coppa Italia",
  "Supercoppa Italiana",
];
const pages = ["Leagues", "Cups", "Learn", "Stats"],
  icons = [ListOrdered, Trophy, BookOpen, ChartColumn];
const ordinal = (n) =>
  n + ([, "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "th");
const date = (d, o = { weekday: "short", month: "short", day: "numeric" }) =>
  new Date(d).toLocaleString("en-US", o);
const time = (d) =>
  new Date(d).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
const fields = ["#", "P", "W", "D", "L", "GF", "GA", "GD", "Pts"];
const desc = [
  "Position in the table",
  "Matches played",
  "Won",
  "Drawn",
  "Lost",
  "Goals scored",
  "Goals conceded",
  "Goal difference (GF − GA)",
  "Points · 3 for a win, 1 for a draw",
];
const color = (z) =>
  !z
    ? "transparent"
    : /unseeded/.test(z)
      ? "#8b5cf6"
      : /seeded/.test(z)
        ? "#38bdf8"
        : /Relegation play/.test(z)
          ? "#ffa000"
          : /Releg|Elimin/.test(z)
            ? "#fa2635"
            : /Europa/.test(z)
              ? "#f97316"
              : /Conference/.test(z)
                ? "#16bc60"
                : "#367aff";
function Logo({ t, size = 24 }) {
  return (
    <img
      key={t.id}
      loading="lazy"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      alt=""
      src={"./crests/" + t.id + ".png"}
      onError={(e) => {
        if (t.logo && e.target.src !== t.logo) e.target.src = t.logo;
        else e.target.style.visibility = "hidden";
      }}
    />
  );
}
function Form({ t }) {
  return (
    <span className="form">
      {t.form.map((x, i) => (
        <i key={i} className={x}>
          {x}
        </i>
      ))}
    </span>
  );
}
function SearchBox({ q, set, label = "Find a team" }) {
  return (
    <label className="search flex items-center gap-2">
      <Search size={16} />
      <input
        placeholder={label}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {q && (
        <button onClick={() => set("")}>
          <X />
        </button>
      )}
    </label>
  );
}
function Tabs({ items, value, on, cls = "" }) {
  return (
    <div className={"tabs " + cls}>
      {items.map((x, i) => (
        <button
          key={x}
          className={value === i ? "on" : ""}
          onClick={() => on(i)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
function Selector({ title, sub, click }) {
  return (
    <button className="card select" onClick={click}>
      <div>
        <h2>{title}</h2>
        <small>{sub}</small>
      </div>
      <span className="circle">
        <ChevronsUpDown size={17} />
      </span>
    </button>
  );
}
function Sheet({ title, close, children }) {
  effect(() => {
    let key = (e) => e.key === "Escape" && close();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <div className="shade" onClick={close}>
      <section
        role="dialog"
        aria-label={title}
        className="sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h3>{title}</h3>
          <button className="circle" onClick={close}>
            <X size={16} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
function Choice({ title, sub, selected, click, t }) {
  return (
    <button className={"choice " + (selected ? "chosen" : "")} onClick={click}>
      {t && <Logo t={t} />}
      <div>
        {title}
        {sub && <small>{sub}</small>}
      </div>
      {selected && (
        <span className="circle on">
          <Check size={15} />
        </span>
      )}
    </button>
  );
}
function Club({ teams, remove }) {
  const [open, set] = state(false),
    t = teams[0],
    p = t.id === "132",
    m = t.next;
  return (
    <div className={"club " + (open ? "open" : "")}>
      <button
        className="flex items-center gap-3 w-full text-left"
        onClick={() => set(!open)}
      >
        <Logo t={t} size={28} />
        <div className="grow">
          <strong>{t.name}</strong>
          {p && <Pin className="mobile inline ml-1" size={13} />}
          <small className="mobile">
            {teams
              .map(
                (a) =>
                  (a.i === 4 ? "UCL" : names[a.i]) + " " + ordinal(a.stats[0]),
              )
              .join(" · ")}
          </small>
        </div>
        <ChevronDown className="mobile" size={16} />
        {p && (
          <small className="desktop badge">
            <Pin size={12} /> Pinned
          </small>
        )}
      </button>
      {!p && (
        <button
          className="desktop remove"
          aria-label={"Remove " + t.name}
          onClick={remove}
        >
          <X size={15} />
        </button>
      )}
      <div className="details">
        {teams.map((a) => (
          <div className="flex items-center gap-2" key={a.i}>
            <small className="grow">{names[a.i]}</small>
            <b>
              {ordinal(a.stats[0])} · {a.stats[8]} pts
            </b>
            <Form t={a} />
          </div>
        ))}
        {m && (
          <small>
            Next: vs {m.teams.find((x) => x.id !== t.id)?.name} · {date(m.date)}
            , {time(m.date)}
          </small>
        )}
        {!p && (
          <button className="mobile" onClick={remove}>
            Stop tracking
          </button>
        )}
      </div>
    </div>
  );
}
function Row({ t, tracked }) {
  let [open, set] = state(false);
  return (
    <button
      className={
        "row " + (t.id === "132" ? "bayern " : "") + (tracked ? "tracked" : "")
      }
      onClick={() => set(!open)}
      aria-expanded={open}
    >
      <div className="columns">
        <span className="position">
          <em style={{ background: color(t.zone) }} />
          {t.stats[0]}
        </span>
        <div className="team">
          <Logo t={t} />
          <div>
            {t.name}
            {tracked && (
              <Star size={13} fill="currentColor" className="inline ml-1" />
            )}
            <span className="mobile">
              <Form t={t} />
            </span>
          </div>
        </div>
        {t.stats.slice(1, 8).map((x, i) => (
          <span key={i} className="desktop">
            {x}
          </span>
        ))}
        <strong>{t.stats[8]}</strong>
        <span className="desktop">
          <Form t={t} />
        </span>
        <ChevronDown
          size={16}
          style={{ transform: open ? "rotate(180deg)" : "" }}
        />
      </div>
      {open && (
        <div className="expanded">
          {t.stats.slice(1).map((x, i) => (
            <div key={i}>
              <small>{fields[i + 1]}</small>
              {x}
            </div>
          ))}
        </div>
      )}
    </button>
  );
}
function Legend({ table, places }) {
  return (
    <div className="legend">
      {[...new Set(table.map((t) => t.zone).filter(Boolean))].map((z) => (
        <span key={z}>
          <em style={{ background: color(z) }} />
          {z}
          {places &&
            " · " +
              table
                .filter((t) => t.zone === z)
                .map((t) => t.stats[0])
                .join(", ")}
        </span>
      ))}
      {!places && (
        <>
          <span>
            <i />
            Bayern
          </span>
          <span>
            <Star size={13} fill="currentColor" />
            Tracked
          </span>
        </>
      )}
    </div>
  );
}
function Games({ games, future }) {
  let list = games.filter((g) => g.done !== future);
  if (!future) list.reverse();
  return (
    <section>
      <h3 className="desktop">{future ? "Fixtures" : "Results"}</h3>
      <div className="card">
        {list.length === 0 && <p>No matches available yet.</p>}
        {list.map((m, i) => (
          <div className="match" key={i}>
            <div className="flex items-center gap-2">
              {m.teams.map((t, j) => (
                <React.Fragment key={j}>
                  {j === 1 && (
                    <b className="score on">
                      {future
                        ? time(m.date)
                        : m.teams.map((x) => x.score).join(":")}
                    </b>
                  )}
                  <div
                    className={
                      "side " + (t.win ? "font-bold" : m.done ? "muted" : "")
                    }
                  >
                    <span className="truncate">{t.name}</span>
                    <Logo t={t} />
                  </div>
                </React.Fragment>
              ))}
            </div>
            <small>{date(m.date)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
const stages = [
  "Knockout Round Playoffs",
  "Round of 16",
  "Quarter-finals",
  "Semi-finals",
  "Final",
];
const round = (s) =>
  ({
    "round-of-16": stages[1],
    quarterfinals: stages[2],
    semifinals: stages[3],
    final: stages[4],
  })[s] ||
  (/playoff/.test(s)
    ? stages[0]
    : /^20/.test(s)
      ? "Final"
      : s
          .replaceAll("-", " ")
          .replace(/\b\w/g, (l) => l.toUpperCase())
          .replace(" Of ", " of "));
function rounds(d) {
  return Object.groupBy(
    d?.games.filter((g) => g.round !== "league-phase") || [],
    (g) => round(g.round),
  );
}
function progress(d) {
  let r = rounds(d),
    winner = r.Final?.find((m) => m.done)?.teams.find((t) => t.win);
  return winner
    ? "Winners: " + winner.name
    : Object.keys(r).at(-1) || "Knockout Round Playoffs to come";
}
function Explain({ b }) {
  return (
    <>
      <div className="card explainer">
        {[
          [
            "1st–8th",
            "Straight through",
            "The top eight skip a round and go directly into the round of 16.",
          ],
          [
            "9th–24th",
            "Knockout play-offs",
            "Sixteen teams play two legs for the other eight round-of-16 places — 9th to 16th seeded, 17th to 24th unseeded.",
          ],
          [
            "25th–36th",
            "Eliminated",
            "The bottom twelve are out of Europe entirely.",
          ],
        ].map(([x, y, z], i) => (
          <div key={x}>
            <em style={{ background: ["#367aff", "#57cbff", "#fa2635"][i] }} />
            <h3>{x}</h3> <b>{y}</b>
            <p>{z}</p>
          </div>
        ))}
      </div>
      {b && (
        <div className="callout on">
          <Logo t={b} size={17} />
          As it stands, Bayern are {ordinal(b.stats[0])} · {b.zone}
        </div>
      )}
    </>
  );
}
function Tie({ m }) {
  return (
    <div className="card tie">
      {m ? (
        <>
          <small>
            {date(m.date)}{" "}
            {m.teams.some((t) => t.id === "132") && (
              <span className="badge">Bayern</span>
            )}
          </small>
          {m.teams.map((t) => (
            <div
              key={t.id}
              className={
                "flex items-center gap-3 " + (m.done && !t.win ? "muted" : "")
              }
            >
              <Logo t={t} size={22} />
              <span className="grow">{t.name}</span>
              {t.win && <Check size={15} />}
              {m.done && (
                <b>
                  {t.score}
                  {!m.note && t.pens != null ? " (" + t.pens + ")" : ""}
                </b>
              )}
            </div>
          ))}
          {m.note && <small>{m.note}</small>}
        </>
      ) : (
        <>
          TBD
          <br />
          TBD
        </>
      )}
    </div>
  );
}
function range(games) {
  const a = new Date(games[0].date),
    b = new Date(games.at(-1).date);
  const first = date(a, { month: "short", day: "numeric" });
  return a.toDateString() === b.toDateString()
    ? first
    : first +
        "–" +
        (a.getMonth() === b.getMonth()
          ? b.getDate()
          : date(b, { month: "short", day: "numeric" }));
}
function Bracket({ d, cl }) {
  let r = rounds(d),
    keys = Object.keys(r),
    cols = cl
      ? stages
      : keys.length === 1 && keys[0] === "Final"
        ? ["Final"]
        : stages.slice(
            keys.includes("Semi-finals") && !keys.includes("Quarter-finals")
              ? 3
              : 1,
          );
  let all = [...new Set([...keys, ...cols])],
    [tab, set] = state(0),
    [sel, choose] = state(keys.at(-1) || all[0]),
    [sheet, show] = state(false),
    [focus, go] = state(-1);
  return (
    <>
      <Tabs items={["Bracket", "All rounds"]} value={tab} on={set} />
      {cl && <Explain b={d.table.find((t) => t.id === "132")} />}
      {progress(d).startsWith("Winners") && <h3>{progress(d)}</h3>}
      {tab ? (
        <>
          <Selector
            title={sel}
            sub={r[sel] ? date(r[sel][0].date) : "Not drawn yet"}
            click={() => show(true)}
          />
          {r[sel]?.map((m, i) => <Tie key={i} m={m} />) || (
            <p className="card">Not drawn yet — this round is still to come.</p>
          )}
          {sheet && (
            <Sheet title="Choose a round" close={() => show(false)}>
              {all.map((s) => (
                <Choice
                  key={s}
                  title={s}
                  selected={s === sel}
                  click={() => {
                    choose(s);
                    show(false);
                  }}
                />
              ))}
            </Sheet>
          )}
        </>
      ) : (
        <>
          <Tabs
            items={cols}
            value={focus}
            cls="chips"
            on={(i) => {
              go(i);
              document
                .getElementById("round" + i)
                .scrollIntoView({
                  behavior: "smooth",
                  inline: "start",
                  block: "nearest",
                });
            }}
          />
          <div className="bracket">
            {cols.map((s, i) => (
              <section id={"round" + i} key={s}>
                <b>{s}</b>
                <small>{r[s] ? range(r[s]) : "Not drawn yet"}</small>
                <div className="ties">
                  {(
                    r[s] || Array.from({ length: 2 ** (cols.length - i - 1) })
                  ).map((m, j) => (
                    <Tie key={j} m={m} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
function Learn({ data }) {
  return (
    <>
      <h1>How it all works</h1>
      <p>
        The reference for when a column, a colour or a competition slips your
        mind. The places under each league are read from the live table, so they
        are this season’s lines, not a textbook’s.
      </p>
      <h2>Reading a table</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {fields.map((x, i) => (
          <div className="card pad" key={x}>
            <h1>{x}</h1>
            <p>{desc[i]}</p>
          </div>
        ))}
      </div>
      <h2>Qualification colours</h2>
      <p>
        Blue sends clubs to the Champions League, orange to the Europa League
        and green to the Conference League. Amber means a relegation play-off.
        Red means relegation. Cup winners and extra European places can shift
        these lines during the season.
      </p>
      {data.slice(0, 4).map((d, i) => (
        <div className="card pad" key={i}>
          <h3>{names[i]}</h3>
          <p>
            {d.table.length} clubs · Each club plays the others home and away.
            The most points wins the title.
          </p>
          <Legend table={d.table} places />
        </div>
      ))}
      <h2>Champions League</h2>
      <p>
        36 teams play eight league-phase matches each. Sky blue marks seeded
        play-off teams and violet marks unseeded teams.
      </p>
      <Explain />
      <h2>Cups vs leagues</h2>
      <p>
        In a league, points accumulate across the season. In a cup, the winner
        of each tie advances. Two-legged ties use the combined score. Extra time
        and penalties can decide a draw. The last two teams play the final.
      </p>
    </>
  );
}
const sources = [
  "SK_Slavia_Prague",
  "ŠK_Slovan_Bratislava",
  "Sabah_FC_(Azerbaijan)",
  "List_of_English_football_champions",
  "List_of_German_football_champions",
  "List_of_Spanish_football_champions",
  "List_of_Italian_football_champions",
  "List_of_FA_Cup_finals",
  "DFB-Pokal",
  "Copa_del_Rey",
  "Coppa_Italia",
  "List_of_European_Cup_and_UEFA_Champions_League_finals",
  "List_of_UEFA_Cup_and_Europa_League_finals",
  ...[
    "Austrian",
    "Belgian",
    "Dutch",
    "French",
    "Greek",
    "Norwegian",
    "Portuguese",
    "Turkish",
    "Ukrainian",
  ].map((s) => "List_of_" + s + "_football_champions"),
];
function Stats({ clubs }) {
  let [q, set] = state(""),
    [sort, by] = state(0),
    [id, pick] = state("132"),
    teams = clubs[id] || Object.values(clubs)[0],
    t = teams[0],
    nums = records[t.id] || [null, null, null, null];
  return (
    <>
      <h1>Trophy counts</h1>
      <p>
        Every club in these tables, and how often it has won the big ones.
        Checked 15 December 2026.
      </p>
      <div className="card pad">
        <div className="flex gap-3 items-center">
          <Logo t={t} size={52} />
          <div>
            <h1>{t.name}</h1>
            <small>
              {teams
                .map(
                  (a) =>
                    ordinal(a.stats[0]) +
                    " in the " +
                    names[a.i] +
                    " · " +
                    a.stats[8] +
                    " pts",
                )
                .join(" · ")}
            </small>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 my-5">
          {nums.map((n, i) => (
            <div className="stat" key={i}>
              <h1>{n ?? "—"}</h1>
              <div className="flex gap-2">
                <Trophy size={15} />
                {
                  [
                    t.i === 1 ? "German championships" : "League titles",
                    [
                      "FA Cup",
                      "DFB-Pokal",
                      "Copa del Rey",
                      "Coppa Italia",
                      "Domestic cups",
                    ][t.i],
                    "European Cup / Champions League",
                    "UEFA Cup / Europa League",
                  ][i]
                }
              </div>
            </div>
          ))}
        </div>
        <p>
          {nums.reduce((a, b) => a + b, 0)} across the competitions listed here
          {t.id === "132"
            ? ", 35 German championships, 34 of them in the Bundesliga"
            : ""}
          . Supercups and smaller cups are not counted.
        </p>
      </div>
      <SearchBox q={q} set={set} label="Find a club" />
      <Tabs
        cls="chips"
        items={["League titles", "Champions Leagues", "A–Z"]}
        value={sort}
        on={by}
      />
      <div className="card">
        {Object.values(clubs)
          .map((a) => a[0])
          .filter((a) => matches(a, q))
          .sort(
            (a, b) =>
              (sort === 2
                ? 0
                : (records[b.id]?.[sort * 2] ?? -1) -
                  (records[a.id]?.[sort * 2] ?? -1)) ||
              a.name.localeCompare(b.name),
          )
          .map((a) => (
            <Choice
              key={a.id}
              t={a}
              title={a.name}
              sub={
                (records[a.id]?.[0] ?? "—") +
                " league titles · " +
                (records[a.id]?.[2] ?? "—") +
                " Champions Leagues"
              }
              selected={id === a.id}
              click={() => {
                pick(a.id);
                topPage();
              }}
            />
          ))}
      </div>
      <h3>Sources</h3>
      {sources.map((s) => (
        <a key={s} href={"https://en.wikipedia.org/wiki/" + s}>
          {s.replaceAll("_", " ")}
        </a>
      ))}
    </>
  );
}
function SettingsPanel({ theme, setTheme }) {
  let [files, load] = state(null),
    [f, pick] = state("main.jsx"),
    [copied, copy] = state(false);
  return (
    <div className="pad">
      <Tabs items={["System", "Light", "Dark"]} value={theme} on={setTheme} />
      <button
        className="pill"
        onClick={async () => load(await (await fetch("./source.json")).json())}
      >
        View source code
      </button>
      {files && (
        <>
          <div className="flex items-center justify-between my-4">
            <select value={f} onChange={(e) => pick(e.target.value)}>
              {Object.keys(files).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(files[f]);
                copy(true);
                setTimeout(() => copy(false), 1500);
              }}
            >
              <Copy size={16} />
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <pre>
            {files[f].split("\n").map((s, i) => (
              <div key={i}>
                {i + 1} {s}
              </div>
            ))}
          </pre>
        </>
      )}
    </div>
  );
}
const matches = (t, q) => t.name.toLowerCase().includes(q.trim().toLowerCase()),
  topPage = () => window.scrollTo({ top: 0, behavior: "smooth" });
function App() {
  const [wide, resize] = state(innerWidth >= 800);
  effect(() => {
    const sync = () => resize(innerWidth >= 800);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);
  const [data, save] = state(() =>
      initial.map((d, i) => {
        const cache = JSON.parse(
          localStorage.getItem("snapshot" + i) || "null",
        );
        return cache?.updated > d?.updated ? cache : d;
      }),
    ),
    [page, nav] = state(0),
    [league, L] = state(1),
    [cup, C] = state(9),
    [tab, T] = state(0),
    [q, Q] = state(""),
    [modal, M] = state(""),
    [find, F] = state(""),
    [ids, I] = state(JSON.parse(localStorage.clubs || '["132","360","244"]')),
    [theme, mode] = state(+localStorage.theme || 0),
    [mini, shrink] = state(false),
    [top, up] = state(false),
    [busy, spin] = state(false),
    [notice, say] = state("");
  const clubs = Object.groupBy(
    data.slice(0, 5).flatMap((d, i) => d.table.map((t) => ({ ...t, i }))),
    (t) => t.id,
  );
  const idx = page === 1 ? cup : league,
    d = data[idx],
    close = () => {
      M("");
      F("");
    };
  function track(id) {
    if (id === "132") return;
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    I(next);
    localStorage.clubs = JSON.stringify(next);
    if (local)
      fetch("/api/clubs", { method: "POST", body: localStorage.clubs });
  }
  async function refresh() {
    if (busy) return;
    spin(true);
    let failed = false;
    let jobs = data.map((d, i) => (d ? i : null)).filter((i) => i != null);
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        while (jobs.length) {
          let i = jobs.shift();
          try {
            let res = await update(i);
            try {
              localStorage.setItem("snapshot" + i, JSON.stringify(res));
            } catch {}
            save((old) => old.map((d, j) => (i === j ? res : d)));
          } catch {
            failed = true;
          }
        }
      }),
    );
    spin(false);
    say(failed ? "Some feeds unavailable. Kept saved data." : "Updated");
    setTimeout(() => say(""), 5000);
  }
  effect(() => {
    document.documentElement.dataset.theme = ["system", "light", "dark"][theme];
    localStorage.theme = theme;
  }, [theme]);
  effect(() => {
    let last = 0;
    function scroll() {
      let y = scrollY;
      if (Math.abs(y - last) > 5 || y < 60) {
        shrink(y > 90 && y > last);
        last = y;
      }
      up(y > 450);
    }
    window.addEventListener("scroll", scroll);
    if (local)
      fetch("/api/clubs")
        .then((x) => x.json())
        .then(I);
    if (data.some((d) => d && Date.now() - d.updated > 604800000)) refresh();
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  const select = (i) => {
    if (page === 1) C(i);
    else {
      L(i);
      Q("");
      T(0);
    }
    close();
  };
  return (
    <main className={page > 1 ? "narrow" : ""}>
      <nav className={mini ? "mini" : ""}>
        {mini ? (
          <button onClick={() => shrink(false)}>
            <span className="circle on">
              {React.createElement(icons[page], { size: 15 })}
            </span>
            {pages[page]}
            {page < 2 && <span className="truncate"> · {names[idx]}</span>}
            <ChevronDown size={14} />
          </button>
        ) : (
          <>
            {pages.map((x, i) => (
              <button
                key={x}
                className={page === i ? "on" : ""}
                onClick={() => {
                  nav(i);
                  topPage();
                }}
              >
                {React.createElement(icons[i], {
                  size: 15,
                  className: "desktop",
                })}
                {x}
              </button>
            ))}
            <button
              aria-label="Settings"
              className="circle"
              onClick={() => M("Settings")}
            >
              <Settings size={17} />
            </button>
            <button
              aria-label="Refresh"
              className="circle on"
              onClick={refresh}
            >
              <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
            </button>
          </>
        )}
      </nav>
      <small className="updated">
        {busy
          ? "Refreshing…"
          : notice ||
            "Updated " +
              new Date(d.updated)
                .toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
                .replace(",", "")}
      </small>
      {page === 0 && (
        <>
          <div className="flex justify-between items-center mb-3">
            <h3>My clubs</h3>
            <button className="pill" onClick={() => M("Track a club")}>
              <Plus size={15} /> Track a club
            </button>
          </div>
          <div className="clubs">
            {ids.map(
              (id) =>
                clubs[id] && (
                  <Club key={id} teams={clubs[id]} remove={() => track(id)} />
                ),
            )}
          </div>
          <Tabs
            cls="chips desktop"
            items={names.slice(0, 5)}
            value={league}
            on={select}
          />
        </>
      )}
      {page < 2 && (
        <div className={page === 0 ? "mobile" : ""}>
          <Selector
            title={
              idx === 4 && page === 1 ? "Champions League knockout" : names[idx]
            }
            sub={d.season}
            click={() => M(page ? "Choose a cup" : "Choose a league")}
          />
        </div>
      )}
      {page === 0 && (
        <>
          <Tabs
            cls="mobile"
            items={["Table", "Results", "Fixtures"]}
            value={tab}
            on={T}
          />
          <div className={tab ? "desktop" : ""}>
            <div className="heading">
              <h1 className="desktop">{names[league]}</h1>
              <small className="desktop grow">{d.season}</small>
              <SearchBox q={q} set={Q} />
            </div>
            <div className="card">
              <div className="columns labels">
                <span>#</span>
                <span>Team</span>
                {fields.slice(1, 8).map((f) => (
                  <span className="desktop" key={f}>
                    {f}
                  </span>
                ))}
                <span>Pts</span>
                <span className="desktop">Form</span>
              </div>
              {d.table
                .filter((t) => matches(t, q))
                .map((t) => (
                  <Row
                    key={t.id}
                    t={t}
                    tracked={ids.includes(t.id) && t.id !== "132"}
                  />
                ))}
              {!d.table.some((t) => matches(t, q)) && <p>No matching teams.</p>}
            </div>
            <Legend table={d.table} />
            {league === 4 && (
              <>
                <h2>Champions League knockout</h2>
                <Bracket d={d} cl />
              </>
            )}
          </div>
          <div className="games">
            {[1, 2]
              .filter((i) => wide || tab === i)
              .map((i) => (
                <div key={i} className={tab === i ? "" : "desktop"}>
                  <Games games={d.games} future={i === 2} />
                </div>
              ))}
          </div>
        </>
      )}
      {page === 1 && <Bracket key={cup} d={d} cl={cup === 4} />}
      {page === 2 && <Learn data={data} />}
      {page === 3 && <Stats clubs={clubs} />}
      <footer>
        Tables, cups, results and fixtures from ESPN. Refreshes weekly, whenever
        you hit Refresh, and when the page opens on stale data. Kickoffs in your
        timezone, 24-hour clock.
      </footer>
      {top && (
        <button className="on pill top" onClick={topPage}>
          <ArrowUp size={16} />
          Top
        </button>
      )}
      {modal && (
        <Sheet title={modal} close={close}>
          {modal === "Settings" ? (
            <SettingsPanel theme={theme} setTheme={mode} />
          ) : modal === "Track a club" ? (
            <>
              <SearchBox q={find} set={F} label="Find a club" />
              {Object.values(clubs)
                .map((a) => a[0])
                .filter((t) => matches(t, find))
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((t) => (
                  <Choice
                    key={t.id}
                    t={t}
                    title={t.name}
                    selected={ids.includes(t.id)}
                    click={() => track(t.id)}
                  />
                ))}
            </>
          ) : (
            names.map((x, i) => {
              if (!data[i] || (page === 0 ? i > 4 : i < 4)) return null;
              let leader = data[i].table?.[0],
                group =
                  page === 1 &&
                  {
                    4: "Europe",
                    5: "England",
                    9: "Germany",
                    11: "Spain",
                    13: "Italy",
                  }[i];
              return (
                <React.Fragment key={i}>
                  {group && <h4>{group}</h4>}
                  <Choice
                    title={
                      i === 4 && page === 1 ? "Champions League knockout" : x
                    }
                    sub={
                      page === 1
                        ? progress(data[i])
                        : leader.name + " lead · " + leader.stats[8] + " pts"
                    }
                    selected={idx === i}
                    click={() => select(i)}
                  />
                </React.Fragment>
              );
            })
          )}
        </Sheet>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
