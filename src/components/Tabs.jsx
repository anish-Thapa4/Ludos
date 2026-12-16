import { useIndicator } from "../utils/motion.js";
// Displays labeled options and reports the selected index to the parent.
export function Tabs({ items, value, onChange, className = "" }) {
  const group = useIndicator(value);
  return (
    <div ref={group} className={"tabs justify-center " + className}>
      {items.map((x, i) => (
        <button
          key={x}
          className={value === i ? "on" : ""}
          onClick={() => onChange(i)}
        >
          {value === i && <span className="indicator" aria-hidden="true" />}
          {x}
        </button>
      ))}
    </div>
  );
}
