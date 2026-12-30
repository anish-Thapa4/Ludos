import { useUnavailable } from "./MatchStatus.jsx";
import { scored, matchLabel, score } from "../utils/matchday.mjs";
// Resolve shared match IDs against local fixtures and request extra detail only while the sheet is open.
import { GameDetails } from "./GameDetails.jsx";
import { HeadToHead } from "./HeadToHead.jsx";
import { useEffect } from "react";
import { codes, competitionNames } from "../data/competitions.mjs";
import { Sheet } from "./Sheet.jsx";
import { Share } from "./Season.jsx";
import { FixtureCalendar } from "./CalendarExport.jsx";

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
    : (id && feed?.games.find((g) => g.eventId === id)) || match.game;
  const failed = useUnavailable(game, competitionNames[codes.indexOf(code)]);
  useEffect(() => {
    const url = new URL(location.href);
    if (!id) url.searchParams.delete("match");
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
      <div className="match-body grid gap-3 break-words">
        <GameDetails
          key={code + (id ?? game.date)}
          game={game}
          code={code}
          hour12={hour12}
        />
        <HeadToHead
          data={data}
          teams={game.teams}
          exclude={game}
          index={codes.indexOf(code)}
        />
        <div className="flex flex-wrap gap-2">
          {id && (
            <Share
              pageType="match"
              message={
                game.teams[0].name +
                " " +
                (scored(game) ? score(game) : "vs") +
                " " +
                game.teams[1].name +
                " · " +
                (failed ? "Score unavailable" : matchLabel(game, hour12))
              }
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
