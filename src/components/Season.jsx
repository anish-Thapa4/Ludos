// Build subpath-safe season and sharing links for both live and archived competitions.
import { tr } from "../utils/i18n.js";
import { competitionPath } from "../data/routes.mjs";
import { Action } from "@anish-thapa4/forma";
import { Dropdown } from "./Dropdown.jsx";
import { useState } from "react";
import { Share2, Check, ChevronDown, Archive } from "lucide-react";
import { current, yearsFor } from "../data/season.js";
import {
  competitionNames,
  leagues,
  cups,
  seasonLabel,
} from "../data/competitions.mjs";
import { trackEvent } from "../utils/appEvents.js";
export function SeasonPicker({ id, year, change }) {
  return (
    <Dropdown
      label={tr("Season")}
      className="season-picker"
      value={year}
      onChange={(y) => {
        if (y !== current && y !== year) trackEvent("archive_selected");
        change(y);
      }}
      options={yearsFor(id).map((y) => ({
        id: y,
        name: seasonLabel(y),
        sub: y === current ? tr("Current season") : tr("Archive"),
      }))}
    />
  );
}

/**
 * Subpath-safe share button using the Web Share API with clipboard and prompt fallbacks.
 * @param props
 */
export function Share({
  path,
  pageType,
  label = "Share",
  className = "share-link",
}) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = new URL("./" + path, document.baseURI).href;
    try {
      if (pageType) trackEvent("share_tap", pageType);
      if (navigator.share)
        return await navigator.share({ title: document.title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      if (error.name !== "AbortError") window.prompt("Copy this link", url);
    }
  }
  return (
    <Action className={className} onClick={share} aria-live="polite">
      {copied ? <Check size={14} /> : <Share2 size={14} />}{" "}
      {copied ? tr("Copied") : tr(label)}
    </Action>
  );
}

/**
 * Expandable directory of archived season and competition links for the current league or cup.
 * @param props
 */
export function SeasonLinks({ id, year, knockout }) {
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
              {seasonLabel(y)}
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
