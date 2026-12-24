import { tr } from "../utils/i18n.js";
import { Segments as FormaSegments } from "@anish-thapa4/forma";
/**
 * Translates visible labels while passing original untranslated values back for state, routing, and comparisons.
 * @param props
 */
export function Segments({ values, value, onChange, ...props }) {
  const labels = values.map(tr);
  return (
    <FormaSegments
      {...props}
      values={labels}
      value={tr(value)}
      onChange={(name) => onChange(values[labels.indexOf(name)])}
    />
  );
}
/**
 * Index-based segmented tab wrapper around `Segments` for compact view switching.
 * @param props
 */
export function Tabs({ items, value, onChange, label, className = "" }) {
  return (
    <div className={"ludos-segments " + className}>
      <Segments
        shortTooltip
        label={tr(label) || items.map(tr).join(" / ")}
        values={items}
        value={items[value] ?? ""}
        onChange={(name) => onChange(items.indexOf(name))}
      />
    </div>
  );
}
