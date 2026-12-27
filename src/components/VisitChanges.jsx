import { Accordion } from "@anish-thapa4/forma";
import { ClubCrest } from "./ClubCrest.jsx";
import { date } from "../utils/football.js";
import { tr } from "../utils/i18n.js";
export function VisitChanges({ changes }) {
  return (
    <>
      {changes.length > 0 && (
        <section className="card px-4 visit-changes">
          <Accordion
            items={[
              {
                title: tr("Since your last visit") + " · " + changes.length,
                content: (
                  <div role="region" aria-label="Recent club changes">
                    {changes.map((change) => (
                      <div
                        key={change.id}
                        className="flex flex-wrap items-center justify-between gap-2 border-t border-line py-3"
                      >
                        <ClubCrest team={change} size={30} />
                        <div className="grow">
                          <b>{change.name}</b>
                          <small>
                            {change.league} ·{" "}
                            {date(change.from, {
                              month: "short",
                              day: "numeric",
                            })}{" "}
                            –{" "}
                            {date(change.to, {
                              month: "short",
                              day: "numeric",
                            })}
                          </small>
                        </div>
                        <b className="tabular-nums">
                          {change.rank} · {change.points}
                        </b>
                      </div>
                    ))}
                  </div>
                ),
              },
            ]}
          />
        </section>
      )}
    </>
  );
}
