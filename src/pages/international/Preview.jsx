import { useState } from "react";

import { Lineups } from "./People.jsx";
import { Tabs } from "../../components/Tabs.jsx";
import { CountryFlag } from "../../components/CountryFlag.jsx";
import { useStars } from "../../components/useStars.jsx";
import { fixtureMeta } from "../../utils/season/predictions.mjs";
import { date } from "../../utils/football.js";
import { tr } from "../../utils/i18n.js";
import { dayKey } from "../planner/schedule.mjs";
import { schedule, name, nationalFeeds } from "./schedule.js";
import { sides } from "./names.js";

export default function Preview({ game, edition, showXI }) {
  const [side, select] = useState(0);
  const { starButton } = useStars([]);
  const codes = sides(game).filter((id) => /^[A-Z]{3}$/.test(id));
  const code = codes[side];
  const previous = schedule.filter(
    (g) => g.result && g.date < game.date && sides(g).includes(code),
  );
  const last = previous.at(-1);
  const feed = nationalFeeds().find((f) => f.code === edition);
  const match = feed?.games.find((g) => g.eventId === game.id);
  if (showXI && last)
    return (
      <>
        {codes.length > 1 && (
          <Tabs
            label="Team"
            items={codes.map(name)}
            value={side}
            onChange={select}
          />
        )}
        <small>{tr("Previous match only. This is not a prediction.")}</small>
        <a
          className="nation-link"
          href={"./international/?edition=" + last.edition + "&game=" + last.id}
        >
          Nations League ·{" "}
          {date(last.date, { day: "numeric", month: "short", year: "numeric" })}{" "}
          · {sides(last).map(name).join(" – ")} →
        </a>
        <Lineups
          game={last}
          edition={last.edition}
          name={name}
          fixedTeam={sides(last).indexOf(code)}
        />
      </>
    );
  return (
    <>
      <div className="national-row">
        {match && (
          <a
            href={
              "./planner/?competition=" + edition + "&day=" + dayKey(match.date)
            }
          >
            {tr("Match planner")} →
          </a>
        )}
        {match &&
          codes.length === 2 &&
          Date.parse(match.date) > Date.now() &&
          starButton(fixtureMeta(feed, match), codes.map(name).join(" vs "))}
      </div>
      {codes.map((id) => {
        const recent = schedule
          .filter(
            (g) => g.result && g.date < game.date && sides(g).includes(id),
          )
          .slice(-5);
        return (
          <div key={id} className="intl-person">
            <CountryFlag code={id} />
            <a
              className="grow"
              href={"./international/?edition=nations-2027&team=" + id}
            >
              {name(id)}
            </a>
            {recent.map((g) => {
              const i = sides(g).indexOf(id),
                diff = g.result[i] - g.result[1 - i];
              return (
                <a
                  className="intl-outcome"
                  key={g.id}
                  data-result={Math.sign(diff)}
                  aria-label={
                    name(g.home) +
                    " " +
                    g.result.join(" – ") +
                    " " +
                    name(g.away)
                  }
                  href={
                    "./international/?edition=" + g.edition + "&game=" + g.id
                  }
                >
                  {tr(diff === 0 ? "D" : diff > 0 ? "W" : "L")}
                </a>
              );
            })}
          </div>
        );
      })}
      <small>
        Nations League · {tr("Last 5 matches")} · {tr("W")} = {tr("Wins")} ·{" "}
        {tr("D")} = {tr("Draws")} · {tr("L")} = {tr("Losses")}
      </small>
    </>
  );
}
