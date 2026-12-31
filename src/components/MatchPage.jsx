import { Reminder } from "./Reminder.jsx";
import { useStars } from "./useStars.jsx";
import { fixtureMeta } from "../utils/season/predictions.mjs";
import { tr } from "../utils/i18n.js";

import { useUnavailable } from "./MatchStatus.jsx";
import { scored, matchLabel, score } from "../utils/matchday.mjs";
// Resolve shared match IDs against local fixtures and request extra detail only while the sheet is open.
import { GameDetails } from "./GameDetails.jsx";
import { useEffect } from "react";
import { leagues, codes, competitionNames } from "../data/competitions.mjs";
import { Sheet } from "./Sheet.jsx";
import { Share } from "./Season.jsx";
import { FixtureCalendar } from "./CalendarExport.jsx";

// Archives omit event IDs. Scope the natural fixture key to the season URL.
function archiveKey(game) {
  return ["past", Date.parse(game.date), ...game.teams.map((t) => t.id)].join(
    "-",
  );
}

/**
 * Match detail modal syncing `?match=code:id` with the URL and combining summary events, head-to-head, share, and `.ics` export.
 * @param props
 */
export default function MatchPage({ match, archive, data, hour12, onClose }) {
  const linked = typeof match === "string";
  const [code, id] = linked
    ? match.split(":")
    : [
        codes[match.index],
        archive ? archiveKey(match.game) : match.game.eventId,
      ];
  const feed = archive ?? data[codes.indexOf(code)];
  const game = archive
    ? archive.games.find(
        (g) =>
          archive.code + ":" + archiveKey(g) === code + ":" + id &&
          (!linked || match === code + ":" + id),
      )
    : linked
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
  const stars = useStars(data);
  if (!game) return null;
  const item = fixtureMeta(feed, game);
  const saved = stars.sorted.find((s) => s.item.id === item?.id);
  const index = codes.indexOf(code);
  return (
    <Sheet title={game.teams.map((t) => t.name).join(" vs ")} close={onClose}>
      <div className="match-body grid gap-3 break-words">
        <GameDetails
          key={code + (id ?? game.date)}
          game={game}
          code={code}
          hour12={hour12}
        />
        <div className="flex items-center flex-wrap gap-2">
          {item &&
            (saved || (!game.done && Date.parse(game.date) > Date.now())) &&
            stars.starButton(item)}
          {item && (
            <Reminder game={game} competition={competitionNames[index]} />
          )}
          {leagues.includes(index) && (
            <a
              className="pill no-underline text-label"
              href={"./feed/?competition=" + code}
            >
              {tr("Club Feed")}
            </a>
          )}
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
