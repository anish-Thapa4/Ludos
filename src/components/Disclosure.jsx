import { usePresence } from "../utils/motion.js";

/**
 * Animates expandable content to its natural height, even when labels wrap, keeping it mounted until exit ends.
 * @param props
 */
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
