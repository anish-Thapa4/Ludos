import { usePresence } from "../utils/motion.js";

// Let the grid grow to the content’s natural height, even when labels wrap.
export function Disclosure({ open, children, onOpened }) {
  const { present, ref, closing } = usePresence(open);
  if (!present) return null;
  return (
    <div
      ref={ref}
      className="disclosure"
      data-closing={closing}
      inert={closing}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && open) onOpened?.();
      }}
    >
      <div>{children}</div>
    </div>
  );
}
