// Build subpath-safe season and sharing links for both live and archived competitions.
import { tr } from "../utils/i18n.js";
import { competitionPath } from "../data/routes.mjs";
import { Action } from "@anish-thapa4/forma";

import { useState } from "react";
import { ChevronDown, Archive } from "lucide-react";
import { current, yearsFor } from "../data/season.js";
import {
  competitionNames,
  leagues,
  cups,
  seasonLabel,
} from "../data/competitions.mjs";
/**
 * Expandable directory of archived season and competition links for the current league or cup.
 * @param props
 */
export default function SeasonLinks({ id, year, knockout }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="archive-links">
      <Action aria-expanded={open} onClick={() => setOpen(!open)}>
        <Archive size={16} />
        {tr("Season archive")}
        <ChevronDown size={16} />
      </Action>
      <section hidden={!open}>
        <h3>{competitionNames[id]}</h3>
        <div>
          {yearsFor(id).map((y) => (
            <a
              key={y}
              aria-current={year === y ? "page" : undefined}
              href={"./" + competitionPath(id, y, knockout)}
            >
              {seasonLabel(y, id)}
            </a>
          ))}
        </div>
        {[
          [leagues, "Leagues"],
          [cups, "Cups"],
        ].map(([ids, name]) => (
          <div key={name}>
            <b>{name}</b>
            {ids.map((i) => (
              <a
                key={i}
                href={
                  "./" +
                  competitionPath(
                    i,
                    yearsFor(i).includes(year) ? year : current,
                    name === "Cups",
                  )
                }
              >
                {competitionNames[i]}
              </a>
            ))}
          </div>
        ))}
      </section>
    </div>
  );
}
