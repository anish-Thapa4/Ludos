import { X } from "lucide-react";
import { useEffect } from "react";

// Wraps picker content and closes on Escape or a backdrop tap.
export function Sheet({ title, close, children, shade, closing }) {
  const tracking = title === "Track a club" || title === "Search clubs";
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!tracking || !viewport) return;
    function fit() {
      const panel = shade.current;
      if (!panel) return;
      panel.style.height = viewport.height + "px";
      panel.style.top = viewport.offsetTop + "px";
    }
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return () => {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
    };
  }, [tracking, shade]);
  useEffect(() => {
    let key = (e) => e.key === "Escape" && close();
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", key);
    };
  }, []);
  return (
    <div
      ref={shade}
      className="shade"
      data-closing={closing}
      inert={closing}
      onClick={close}
    >
      <section
        role="dialog"
        onKeyDown={(event) => {
          if (!tracking) return;
          const results = [...event.currentTarget.querySelectorAll(".choice")];
          const index = results.indexOf(event.target);
          if (event.key === "Enter" && event.target.tagName === "INPUT")
            results[0]?.click();
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const next = index + (event.key === "ArrowDown" ? 1 : -1);
            (
              results[next] ||
              (next < 0 && event.currentTarget.querySelector("input"))
            )?.focus?.();
          }
        }}
        aria-label={title}
        className={tracking ? "sheet club-picker" : "sheet"}
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h3>{title}</h3>
          <button aria-label="Close" className="circle" onClick={close}>
            <X size={16} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
