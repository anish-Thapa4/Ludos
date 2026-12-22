import { tr } from "../utils/i18n.js";
import { Segments as FormaSegments } from "@anish-thapa4/forma";
// Keep the original values for state, routing and comparisons.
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
