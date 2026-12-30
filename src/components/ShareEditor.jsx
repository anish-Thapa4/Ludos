import { Action, Toggle } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
import { Sheet } from "./Sheet.jsx";

export default function ShareEditor({
  path,
  draft,
  setDraft,
  share,
  includeLink,
  setLink,
  copied,
  setCopied,
  close,
  popup,
}) {
  const editor = (
    <div className="share-editor">
      <label>
        {tr("Edit what you share")}
        <textarea
          rows={4}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setCopied(false);
          }}
        />
      </label>
      {path && (
        <div className="flex items-center justify-between">
          <span>{tr("Include link")}</span>
          <Toggle
            label={tr("Include link")}
            value={includeLink}
            onChange={(value) => {
              setLink(value);
              setCopied(false);
            }}
          />
        </div>
      )}
      <div className="flex gap-2">
        <Action className="pill" onClick={close}>
          {tr("Cancel")}
        </Action>
        <Action
          className="pill on grow justify-center"
          aria-live="polite"
          disabled={!draft.trim() && !(path && includeLink)}
          onClick={share}
        >
          {tr(copied ? "Copied" : navigator.share ? "Share" : "Copy")}
        </Action>
      </div>
    </div>
  );
  return popup ? (
    <Sheet title="Share my clubs" close={close}>
      {editor}
    </Sheet>
  ) : (
    editor
  );
}
