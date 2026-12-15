import { X } from "lucide-react";
import { Search } from "lucide-react";

export function SearchBox({ query, onChange, label = "Find a team" }) {
  return (
    <label className="search flex items-center gap-2">
      <Search size={16} />
      <input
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
