import { tr } from "../utils/i18n.js";
import "../styles/Dropdown.css";
import { Dropdown as FormaDropdown } from "@anish-thapa4/forma";

/**
 * Bridges Forma's label-based Dropdown to Ludos's stable numeric/string option IDs with translation support.
 * @param props
 */
export function Dropdown({
  label,
  options,
  value,
  onChange,
  className = "",
  sub,
}) {
  options = options.map((item) => ({ ...item, name: tr(item.name) }));
  const selected = options.find((item) => item.id === value);
  return (
    <div className={"ludos-picker " + className}>
      <FormaDropdown
        variant="Compact menu"
        shortTooltip
        label={tr(label)}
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
