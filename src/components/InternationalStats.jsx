import { Badge } from "@anish-thapa4/forma";
import { CountryFlag } from "./CountryFlag.jsx";
import { tr } from "../utils/i18n.js";
import profiles from "../data/internationalProfiles.json";

const label = (edition) => {
  const year = Number(edition.slice(-4));
  return edition.startsWith("euro")
    ? "EURO " + year
    : "Nations League " + (year - 1) + "–" + String(year).slice(-2);
};

export function InternationalStats({ id }) {
  const profile = profiles[id];
  if (!profile) return null;
  const entries = Object.entries(profile.stats).sort(([a], [b]) =>
    b.slice(-4).localeCompare(a.slice(-4)),
  );
  const total = entries.reduce(
    (sum, [, row]) => sum.map((n, i) => n + row[i + 1]),
    [0, 0, 0],
  );
  return (
    <section className="international-stats">
      <h3 className="player-line">
        {tr("International")}{" "}
        <Badge>
          {entries.length} {tr(entries.length === 1 ? "Edition" : "Editions")}
        </Badge>
      </h3>
      <table>
        <thead>
          <tr>
            {["Competition", "Starts", "Bench", "Goals"].map((text) => (
              <th key={text} scope="col">
                {tr(text)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {entries.map(([edition, [code, starts, bench, goals]]) => (
            <tr key={edition}>
              <th scope="row">
                <a
                  href={
                    "./international/?edition=" +
                    edition +
                    "&team=" +
                    code +
                    "&person=" +
                    profile.id
                  }
                >
                  <CountryFlag code={code} size={18} describe />{" "}
                  {label(edition)}
                </a>
              </th>
              <td>{starts}</td>
              <td>{bench}</td>
              <td>{goals}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{tr("Total")}</th>
            {total.map((number, i) => (
              <td key={i}>{number}</td>
            ))}
          </tr>
        </tfoot>
      </table>
      <small>
        {tr(
          "Bench counts squad selections, including unused substitutes. Totals cover only the editions shown.",
        )}
      </small>
    </section>
  );
}
