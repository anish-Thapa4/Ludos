import { useMatchOptions } from "./Reminder.jsx";

// Home previews, club profiles and expanded standings share the match sheet.
export function MatchButton({ game, children, ...props }) {
  const { onGame } = useMatchOptions();
  return (
    <button
      type="button"
      {...props}
      aria-haspopup="dialog"
      onClick={() => onGame({ game, index: game.competitionIndex })}
    >
      {children}
    </button>
  );
}
