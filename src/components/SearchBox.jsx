import { X } from "lucide-react";
import { Search } from "lucide-react";

// Passes the current search text to the parent filter, including when cleared.
export function SearchBox({
  autoFocus = false,
  query,
  onChange,
  label = "Find a team",
}) {
  return (
    <label className="search flex items-center gap-2">
      <Search size={16} />
      <input
        autoFocus={autoFocus}
        placeholder={label}
        value={query}
        onChange={(e) => onChange(e.target.value)}
      />
      {query && (
        <button onClick={() => onChange("")}>
          <X />
        </button>
      )}
    </label>
  );
}
