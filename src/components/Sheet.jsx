import { X } from "lucide-react";
import { useEffect } from "react";

// Wraps picker content and closes on Escape or a backdrop tap.
export function Sheet({ title, close, children, shade, closing }) {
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
        aria-label={title}
        className="sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h3>{title}</h3>
          <button className="circle" onClick={close}>
            <X size={16} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
