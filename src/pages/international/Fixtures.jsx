import { useState, lazy, Suspense } from "react";
import { Action, Loading } from "@anish-thapa4/forma";
import { CountryFlag } from "../../components/CountryFlag.jsx";
import { ChevronDown } from "lucide-react";
const GameSheet = lazy(() => import("./GameSheet.jsx"));
const Report = lazy(() =>
  import("./Report.jsx").then((m) => ({ default: m.Report })),
);
import { tr } from "../../utils/i18n.js";
import { date, time } from "../../utils/football.js";
import { Reminder } from "../../components/Reminder.jsx";
import { local, sides } from "./names.js";
export { local, sides };
export const groupTitle = (id) =>
  id === "CONMEBOL"
    ? id
    : id.includes(" · ")
      ? tr("Round") +
        " " +
        id.split(" · ")[0] +
        " · " +
        tr("Group") +
        " " +
        id.split(" · ")[1]
      : tr("Group") + " " + id;
const renderScore = (pair) => pair.join(" – ");
export function Fixtures({
  games,
  hour12,
  name,
  rounds,
  edition,
  expanded = false,
}) {
  const [selected, select] = useState(null);
  const [detail, show] = useState(null);
  return (
    <div className="national-games">
      {detail && (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <GameSheet
            game={detail}
            close={() => show(null)}
            edition={detail.edition ?? edition}
            {...{ name, rounds, hour12 }}
          />
        </Suspense>
      )}
      {games.map((g) => {
        const open = expanded || g.id === selected;
        const day = g.date.length === 10 ? g.date + "T12:00:00" : g.date;
        return (
          <div className="national-game" key={g.date + g.home + g.away}>
            <small>
              {g.competition && tr(g.competition) + " · "}
              {g.group
                ? groupTitle(g.group)
                : local(rounds[g.stage] ?? [g.stage])}{" "}
              · {date(day, { day: "numeric", month: "short", year: "numeric" })}
              {g.venue && " · " + g.venue}
            </small>
            <Action
              className="intl-score"
              aria-expanded={open}
              aria-disabled={expanded}
              onClick={
                expanded
                  ? undefined
                  : (event) => {
                      if (event.currentTarget.closest("dialog"))
                        select(open ? null : g.id);
                      else show(g);
                    }
              }
            >
              <span>
                {name(g.home)}{" "}
                <CountryFlag code={g.home} size={expanded ? 44 : 19} />
              </span>
              <b>
                {g.result
                  ? renderScore(g.result)
                  : g.date.length === 10
                    ? tr("TBD")
                    : time(g.date, hour12)}
              </b>
              <span>
                <CountryFlag code={g.away} size={expanded ? 44 : 19} />{" "}
                {name(g.away)}
              </span>
              {!expanded && <ChevronDown size={14} />}
            </Action>
            {g.aggregate && (
              <small>
                {tr("Aggregate")} · {renderScore(g.aggregate)}
              </small>
            )}
            {g.pen && (
              <small>
                {tr("Penalties")} · {renderScore(g.pen)}
              </small>
            )}
            {(g.competition || open) &&
              !g.result &&
              g.date.length > 10 &&
              sides(g).every((code) => /^[A-Z]{3}$/.test(code)) && (
                <Reminder
                  competition={
                    g.competition ??
                    (edition === "euro-2028" ? "EURO 2028" : "Nations League")
                  }
                  game={{
                    date: g.date,
                    teams: sides(g).map((id) => ({ id, name: name(id) })),
                  }}
                />
              )}
            {open && (
              <Suspense fallback={<Loading label={tr("Loading…")} />}>
                <Report game={g} name={name} edition={g.edition ?? edition} />
              </Suspense>
            )}
            {g.awarded && <small>{tr("Awarded result")}</small>}
          </div>
        );
      })}
    </div>
  );
}
