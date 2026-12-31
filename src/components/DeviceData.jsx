import { useRef, useState, useSyncExternalStore } from "react";
import { Action } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { date } from "../utils/football.js";
import { codes, competitionNames } from "../data/competitions.mjs";
import { subscribe, snapshot, persist } from "../utils/storage.js";
import {
  backup,
  sections,
  changesFor,
  parseBackup,
  maxBytes,
} from "../utils/backup.mjs";

const size = (data) => new Blob([JSON.stringify(data)]).size;
const kb = (n) =>
  (n / 1024).toLocaleString(document.documentElement.lang, {
    maximumFractionDigits: 1,
  }) + " KB";
const keys = Object.keys(sections);

export default function DeviceData() {
  const record = useSyncExternalStore(subscribe, snapshot);
  const [selected, choose] = useState(keys);
  const [pending, preview] = useState(null);
  const [notice, tell] = useState("");
  const [busy, wait] = useState(false);
  const input = useRef(null);
  const cache = codes.flatMap((_, i) =>
    record["snapshot" + i] ? [{ i, feed: record["snapshot" + i] }] : [],
  );
  const incoming = pending?.groups;
  const options = incoming ? Object.keys(incoming) : keys;
  function cancel() {
    preview(null);
    tell("");
    choose(keys);
  }
  async function upload(file) {
    if (!file) return;
    wait(true);
    try {
      if (file.size > maxBytes) throw Error("Size");
      const data = parseBackup(await file.text());
      choose(Object.keys(data.groups));
      preview(data);
      tell("");
    } catch {
      tell("Choose a valid Ludos backup up to 4 MB. Nothing changed.");
    } finally {
      wait(false);
    }
  }
  function download() {
    try {
      const data = new Blob([backup(record, selected)], {
        type: "application/json",
      });
      if (data.size > maxBytes) {
        tell("Choose fewer sections per file.");
        return;
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(data);
      a.download = "ludos-" + new Date().toISOString().slice(0, 10) + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      tell("Keep the file private. It contains your selected data.");
    } catch {
      tell("Download unavailable.");
    }
  }
  function commit() {
    const changes = changesFor(record, selected, incoming);
    if (persist(changes, true)) {
      cancel();
      tell(incoming ? "Backup restored." : "Selected data cleared.");
    } else tell("Storage unavailable. Nothing changed.");
  }
  return (
    <div className="device-data">
      <strong>
        {tr("Browser storage")} · {kb(size(record))}
      </strong>
      <small>
        {tr(
          "JSON size including cached schedules. Backups exclude caches and analytics.",
        )}
      </small>
      <details>
        <summary>
          {tr("Cached schedules")} · {cache.length}/{codes.length}
        </summary>
        {cache.map(({ i, feed }) => (
          <div key={i}>
            {competitionNames[i]}
            <small>
              {date(feed.updated, { dateStyle: "medium", timeStyle: "short" })}{" "}
              · {kb(size(feed))}
            </small>
          </div>
        ))}
      </details>
      {pending && (
        <div role="status">
          <strong>
            {tr(incoming ? "Replace selected data?" : "Clear selected data?")}
          </strong>
          <small>
            {incoming &&
              date(pending.created, {
                dateStyle: "medium",
                timeStyle: "short",
              }) + " · "}
            {tr("This cannot be undone.")}
          </small>
        </div>
      )}
      <fieldset>
        <legend>{tr("Data to include")}</legend>
        {options.map((id) => (
          <label key={id}>
            <input
              type="checkbox"
              checked={selected.includes(id)}
              onChange={() =>
                choose(
                  selected.includes(id)
                    ? selected.filter((s) => s !== id)
                    : [...selected, id],
                )
              }
            />
            {tr(sections[id])}
          </label>
        ))}
      </fieldset>
      <div className="flex gap-2 flex-wrap">
        {pending ? (
          <>
            <Action
              className="pill on"
              disabled={!selected.length}
              onClick={commit}
            >
              {tr(incoming ? "Restore selected" : "Confirm removal")}
            </Action>
            <Action className="pill" onClick={cancel}>
              {tr("Cancel")}
            </Action>
          </>
        ) : (
          <>
            <Action
              className="pill on"
              disabled={busy || !selected.length}
              onClick={download}
            >
              {tr("Download backup")}
            </Action>
            <input
              type="file"
              hidden
              ref={input}
              accept=".json,application/json"
              aria-label={tr("Open backup")}
              onChange={(e) => {
                upload(e.target.files[0]);
                e.target.value = "";
              }}
            />
            <Action
              className="pill"
              disabled={busy}
              onClick={() => input.current.click()}
            >
              {tr("Open backup")}
            </Action>
            <Action
              className="pill"
              disabled={busy || !selected.length}
              onClick={() => {
                preview({});
                tell("");
              }}
            >
              {tr("Clear selected")}
            </Action>
          </>
        )}
      </div>
      <small role="status">{tr(busy ? "Loading…" : notice)}</small>
    </div>
  );
}
