export function withState(game) {
  const state =
    game.state ??
    (game.done ? "final" : game.status?.toLowerCase() || "scheduled");
  return { ...game, state, done: state === "final" };
}
