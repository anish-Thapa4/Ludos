// Build subpath-safe season and sharing links for both live and archived competitions.
import { tr } from "../utils/i18n.js";

import { Action } from "@anish-thapa4/forma";
import { Dropdown } from "./Dropdown.jsx";
import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { current, yearsFor } from "../data/season.js";
import { seasonLabel } from "../data/competitions.mjs";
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
  message,
  pageType,
  label = "Share",
  className = "share-link",
}) {
  const [copied, setCopied] = useState(false);
  const [draft, setDraft] = useState(null);
  const [includeLink, setLink] = useState(true);
  async function share() {
    const url =
      path && includeLink
        ? new URL("./" + path, document.baseURI).href
        : undefined;
    const text = draft?.trim() || undefined;
    const copy = [text, url].filter(Boolean).join("\n");
    try {
      if (pageType) trackEvent("share_tap", pageType);
      if (navigator.share)
        return await navigator.share({ title: document.title, text, url });
      await navigator.clipboard.writeText(copy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      if (error.name !== "AbortError") window.prompt("Copy to share", copy);
    }
  }
  return draft !== null ? (
    <div className="share-editor">
      <label>
        Edit what you share
        <textarea
          value={draft}
          rows={4}
          onChange={(e) => {
            setDraft(e.target.value);
            setCopied(false);
          }}
        />
      </label>
      {path && (
        <label>
          <input
            type="checkbox"
            checked={includeLink}
            onChange={(e) => setLink(e.target.checked)}
          />{" "}
          Include link
        </label>
      )}
      <div className="flex gap-2">
        <Action
          className="pill on"
          disabled={!draft.trim() && !(path && includeLink)}
          onClick={share}
        >
          {copied ? tr("Copied") : navigator.share ? tr("Share") : "Copy"}
        </Action>
        <Action className="pill" onClick={() => setDraft(null)}>
          Cancel
        </Action>
      </div>
    </div>
  ) : (
    <Action
      className={className}
      onClick={message ? () => setDraft(message) : share}
      aria-live="polite"
    >
      {copied ? <Check size={14} /> : <Share2 size={14} />}{" "}
      {copied ? tr("Copied") : tr(label)}
    </Action>
  );
}
