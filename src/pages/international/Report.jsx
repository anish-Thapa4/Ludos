import { useEffect, lazy, Suspense, useState } from "react";
import { Loading } from "@anish-thapa4/forma";
import { Tabs } from "../../components/Tabs.jsx";
import { CountryFlag } from "../../components/CountryFlag.jsx";
import { tr } from "../../utils/i18n.js";
import { sides } from "./names.js";
import { Lineups } from "./People.jsx";

const Preview = lazy(() => import("./Preview.jsx"));
const reports = import.meta.glob(["./world-*.json", "./qual-*.json"], {
  import: "default",
});
export function Report(props) {
  const { game, edition } = props;
  const [full, setFull] = useState(null);
  const load = game.competition && reports["./" + edition + ".json"];
  useEffect(() => {
    if (!load) return;
    let active = true;
    load()
      .then((data) => {
        if (active) setFull(data.games.find((g) => g.id === game.id) ?? game);
      })
      .catch(() => {
        if (active) setFull(game);
      });
    return () => {
      active = false;
    };
  }, [load, game]);
  if (load && full?.id !== game.id) return <Loading label={tr("Loading…")} />;
  return <ReportBody {...props} game={load ? full : game} />;
}
function ReportBody({ game, edition, name }) {
  const [tab, select] = useState(0);
  const preview =
    !game.result && ["nations-2027", "euro-2028"].includes(edition);
  const labels = {
    redCards: "Red card",
    penaltiesMissed: "Missed penalty",
    PENALTY: "Penalty",
    OWN: "Own goal",
  };
  return (
    <section className="intl-report">
      {(game.result || preview) && (
        <Tabs
          label="Match details"
          items={["Match details", preview ? "Last starting XI" : "Lineups"]}
          value={tab}
          onChange={select}
        />
      )}
      {preview ? (
        <Suspense fallback={<Loading label={tr("Loading…")} />}>
          <Preview game={game} edition={edition} showXI={tab === 1} />
        </Suspense>
      ) : tab ? (
        <Lineups {...{ game, edition, name }} />
      ) : (
        <>
          {game.referee && (
            <small>
              {tr("Referee")} · {game.referee}
            </small>
          )}
          {game.attendance != null && (
            <small>
              {tr("Attendance")} · {Number(game.attendance).toLocaleString()}
            </small>
          )}
          {game.events?.map((event, index) => (
            <div className="intl-person" key={index}>
              <b>
                {event.minute}
                {event.added ? "+" + event.added : ""}′
              </b>
              <CountryFlag code={event.team} describe size={16} />
              <span>{event.player ?? name(event.team)}</span>
              <small>
                {tr(labels[event.type] ?? labels[event.kind] ?? "Goal")}
              </small>
            </div>
          ))}
          {!game.result && (
            <small>{tr("Lineups are not available in this snapshot.")}</small>
          )}
          {!tab &&
            sides(game)
              .filter((code) => /^[A-Z]{3}$/.test(code))
              .map((code) => (
                <a
                  key={code}
                  className="nation-link"
                  href={"./international/?edition=" + edition + "&team=" + code}
                >
                  <CountryFlag code={code} />
                  {name(code)} →
                </a>
              ))}
        </>
      )}
    </section>
  );
}
