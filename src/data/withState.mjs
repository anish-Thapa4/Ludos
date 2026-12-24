// Older browser snapshots have done and status fields but no explicit match state.
export function withState(game) {
  const state =
    game.state ??
    (game.done ? "final" : game.status?.toLowerCase() || "scheduled");
  return { ...game, state, done: state === "final" };
}
