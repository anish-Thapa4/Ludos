import { lazy, Suspense, useState } from "react";
import { Action, Loading } from "@anish-thapa4/forma";
import { tr } from "../utils/i18n.js";
const NationalGame = lazy(async () => {
  const [{ default: Sheet }, source] = await Promise.all([
    import("../pages/international/GameSheet.jsx"),
    import("../pages/international/schedule.js"),
  ]);
  return {
    default: (props) => (
      <Sheet {...props} rounds={source.rounds} name={source.name} />
    ),
  };
});
import { useMatchOptions } from "./Reminder.jsx";

// Home previews, club profiles and expanded standings share the match sheet.
export function MatchButton({ game, children, ...props }) {
  const { onGame, hour12 } = useMatchOptions();
  const [open, show] = useState(false);
  if (game.national)
    return (
      <>
        <Action {...props} aria-haspopup="dialog" onClick={() => show(true)}>
          {children}
        </Action>
        {open && (
          <Suspense fallback={<Loading label={tr("Loading…")} />}>
            <NationalGame
              game={game.national}
              close={() => show(false)}
              hour12={hour12}
            />
          </Suspense>
        )}
      </>
    );
  return (
    <Action
      type="button"
      {...props}
      aria-haspopup="dialog"
      onClick={() => onGame({ game, index: game.competitionIndex })}
    >
      {children}
    </Action>
  );
}
