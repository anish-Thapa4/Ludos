import "./Dropdown.css";
import { Dropdown as FormaDropdown } from "@anish-thapa4/forma";

// Forma selects labels. Ludos stores stable club and competition IDs.
export function Dropdown({
  label,
  options,
  value,
  onChange,
  className = "",
  sub,
}) {
  const selected = options.find((item) => item.id === value);
  return (
    <div className={"ludos-picker " + className}>
      <FormaDropdown
        variant="Compact menu"
        shortTooltip
        label={label}
        descriptions={Object.fromEntries(
          options
            .filter((item) => item.sub)
            .map((item) => [item.name, item.sub]),
        )}
        values={options.map((item) => item.name)}
        value={selected?.name || ""}
        onChange={(name) =>
          onChange(options.find((item) => item.name === name).id)
        }
      />
      {sub && <small>{sub}</small>}
    </div>
  );
}
