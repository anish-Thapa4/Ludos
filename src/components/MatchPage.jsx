// Resolve shared match IDs against local fixtures and request extra detail only while the sheet is open.
import { summaryUrl } from "../data/provider.mjs";
import { HeadToHead } from "./HeadToHead.jsx";
import { useEffect, useState } from "react";
import { codes, competitionNames } from "../data/competitions.mjs";
import { Sheet } from "./Sheet.jsx";
import { Share } from "./Season.jsx";
import { FixtureCalendar } from "./CalendarExport.jsx";
import { matchLabel, score, scored } from "../utils/matchday.mjs";
import { date } from "../utils/football.js";

const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
/**
 * Lazily fetches ESPN match summary data (goals, cards, lineups, venue) while the match sheet is open.
 * @param props
 */
function Details({ code, id }) {
  const [summary, set] = useState(undefined);
  useEffect(() => {
    if (!id) return;
    const abort = new AbortController();
    fetch(summaryUrl(code, id), { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(set)
      .catch(() => {
        if (!abort.signal.aborted) set(null);
      });
    return () => abort.abort();
  }, [code, id]);
  if (id && summary === undefined) return <p>Loading match…</p>;
  const events = list(summary?.keyEvents).filter((e) =>
    /goal|yellow-card|red-card|penalty/i.test(
      e.type?.type || e.type?.text || "",
    ),
  );
  const teams = list(summary?.rosters).filter((t) => list(t.roster).length);
  const venue = summary?.gameInfo?.venue?.fullName;
  if (!events.length && !teams.length && !venue)
    return <p>Match details unavailable for this game.</p>;
  return (
    <>
      {events.length > 0 && <h3>Goals and cards</h3>}
      {events.map((e, i) => (
        <p key={i}>
          {e.clock?.displayValue}{" "}
          {String(e.text || e.type?.text || e.type?.type)}
        </p>
      ))}
      {teams.map((t, i) => (
        <section key={i} className="my-4">
          <h3>{t.team?.displayName || t.team?.name}</h3>
          {[true, false].map((start) => {
            const players = list(t.roster).filter(
              (p) => !!p.starter === start && p.athlete?.displayName,
            );
            return (
              players.length > 0 && (
                <div key={String(start)}>
                  <b>{start ? "Starting lineup" : "Substitutes"}</b>
                  <p>
                    {players
                      .map((p) =>
                        [p.jersey || p.athlete.jersey, p.athlete.displayName]
                          .filter(Boolean)
                          .join(" "),
                      )
                      .join(" · ")}
                  </p>
                </div>
              )
            );
          })}
        </section>
      ))}
      {venue && <p>Venue · {venue}</p>}
    </>
  );
}
/**
 * Match detail modal syncing `?match=code:id` with the URL and combining summary events, head-to-head, share, and `.ics` export.
 * @param props
 */
export default function MatchPage({ match, data, hour12, onClose }) {
  const linked = typeof match === "string";
  const [code, id] = linked
    ? match.split(":")
    : [codes[match.index], match.game.eventId];
  const feed = data[codes.indexOf(code)];
  const game = linked
    ? /^\d+$/.test(id) &&
      match === code + ":" + id &&
      feed?.games.find((g) => String(g.eventId) === id)
    : match.game;
  useEffect(() => {
    const url = new URL(location.href);
    if (linked || !id) url.searchParams.delete("match");
    else url.searchParams.set("match", code + ":" + id);
    history.replaceState(history.state, "", url);
    return () => {
      const url = new URL(location.href);
      url.searchParams.delete("match");
      history.replaceState(history.state, "", url);
    };
  }, [linked, code, id]);
  useEffect(() => {
    if (!game) onClose();
  }, [game, feed, onClose]);
  if (!game) return null;
  return (
    <Sheet title={game.teams.map((t) => t.name).join(" vs ")} close={onClose}>
      <div className="grid gap-3 break-words">
        <h3>
          {scored(game) && score(game) + " · "}
          {matchLabel(game, hour12)}
        </h3>
        <small>{date(game.date)}</small>
        <Details key={code + id} code={code} id={id} />
        <HeadToHead
          data={data}
          teams={game.teams}
          index={codes.indexOf(code)}
        />
        <div className="flex flex-wrap gap-2">
          {id && (
            <Share
              path={
                location.pathname.slice(
                  new URL(document.baseURI).pathname.length,
                ) +
                "?match=" +
                code +
                ":" +
                id
              }
            />
          )}
          <FixtureCalendar
            game={{
              ...game,
              competitionIndex: codes.indexOf(code),
              competition:
                game.competition || competitionNames[codes.indexOf(code)],
            }}
          />
        </div>
      </div>
    </Sheet>
  );
}
