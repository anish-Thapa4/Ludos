// Older browser snapshots have done and status fields but no explicit match state.
/**
 * Backfills an explicit `state` field and consistent `done` flag on older snapshots that only stored `done`/`status`.
 * @param game
 */
export function withState(game) {
  const state =
    game.state ??
    (game.done ? "final" : game.status?.toLowerCase() || "scheduled");
  return { ...game, state, done: state === "final" };
}
