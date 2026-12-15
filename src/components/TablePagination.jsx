import { ChevronLeft, ChevronRight } from "lucide-react";
// Pages only the filtered standings. Ranks always refer to the full league.
export function TablePagination({ page, size, total, onChange }) {
  if (!size || total <= size) return null;
  const pages = Math.ceil(total / size);
  function go(index) {
    onChange(index);
    requestAnimationFrame(() =>
      document
        .getElementById("league-table")
        .scrollIntoView({
          block: "start",
          behavior:
            document.documentElement.dataset.still === "true" ||
            matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
        }),
    );
  }
  return (
    <div className="pager">
      <span aria-live="polite">
        {page * size + 1}–{Math.min(total, (page + 1) * size)} of {total}
      </span>
      <button
        aria-label="Previous teams"
        disabled={!page}
        onClick={() => go(page - 1)}
      >
        <ChevronLeft size={16} />
      </button>
      {Array.from({ length: pages }, (_, index) => (
        <button
          key={index}
          aria-current={index === page ? "page" : undefined}
          className={index === page ? "on" : ""}
          onClick={() => go(index)}
        >
          {index + 1}
        </button>
      ))}
      <button
        aria-label="Next teams"
        disabled={page === pages - 1}
        onClick={() => go(page + 1)}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
