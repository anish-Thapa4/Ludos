import { Segments } from "@anish-thapa4/forma";
export function Tabs({ items, value, onChange, label, className = "" }) {
  return (
    <div className={"ludos-segments " + className}>
      <Segments
        shortTooltip
        label={label || items.join(" / ")}
        values={items}
        value={items[value] ?? ""}
        onChange={(name) => onChange(items.indexOf(name))}
      />
    </div>
  );
}
