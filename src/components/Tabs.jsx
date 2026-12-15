// Displays labeled options and reports the selected index to the parent.
export function Tabs({ items, value, onChange, className = "" }) {
  return (
    <div className={"tabs " + className}>
      {items.map((x, i) => (
        <button
          key={x}
          className={value === i ? "on" : ""}
          onClick={() => onChange(i)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
