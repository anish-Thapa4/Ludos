import { Toggle } from "@anish-thapa4/forma";
import { Dropdown } from "./Dropdown.jsx";
import { tr } from "../utils/i18n.js";

export function Group({ title, children }) {
  return (
    <section className="settings-group">
      <h3>{tr(title)}</h3>
      <div className="settings-inset">{children}</div>
    </section>
  );
}

export function MenuRow({ label, options, value, onChange, hint }) {
  return (
    <div className="settings-row">
      <span>
        {tr(label)}
        {hint && <small>{tr(hint)}</small>}
      </span>
      <Dropdown {...{ label, options, value, onChange }} />
    </div>
  );
}

export function SwitchRow({ label, hint, value, onChange }) {
  return (
    <div className="settings-row">
      <span>
        {tr(label)}
        {hint && <small>{tr(hint)}</small>}
      </span>
      <Toggle shortTooltip label={tr(label)} {...{ value, onChange }} />
    </div>
  );
}
