import { tr } from "../utils/i18n.js";
import { SearchField } from "@anish-thapa4/forma";
export function SearchBox({
  autoFocus = false,
  query,
  onChange,
  label = "Find a team",
}) {
  return (
    <SearchField
      className="search"
      autoFocus={autoFocus}
      label={tr(label)}
      value={query}
      onChange={onChange}
    />
  );
}
