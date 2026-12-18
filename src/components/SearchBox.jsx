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
      label={label}
      value={query}
      onChange={onChange}
    />
  );
}
