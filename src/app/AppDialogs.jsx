// Keep one foreground dialog at a time. A shared selection takes precedence
// over a match link, and the install prompt waits until other work is done.
import { lazy, Suspense } from "react";
import { Loading, Action as FormaAction } from "@anish-thapa4/forma";
import { defaults } from "../utils/usePreferences.js";
import { Page } from "../data/routes.mjs";
import { tr } from "../utils/i18n.js";
import { Skeleton } from "../components/Skeleton.jsx";
import { Toast } from "../components/Toast.jsx";
import { Sheet } from "../components/Sheet.jsx";
const Search = lazy(() => import("../components/Search.jsx"));
const SettingsPanel = lazy(() =>
  import("../components/SettingsPanel.jsx").then((m) => ({
    default: m.SettingsPanel,
  })),
);
const MatchPage = lazy(() => import("../components/MatchPage.jsx"));
const Install = lazy(() => import("../components/Install.jsx"));

/**
 * Renders foreground overlays and ensures only one takes focus at a time.
 * Shared club imports take precedence over match links, and the install prompt waits while busy.
 * @param {object} props
 */
export function AppDialogs({
  navigation,
  settings,
  tracking,
  track,
  match,
  onGame,
  data,
  setData,
  hour12,
  loading,
  playerOpen,
}) {
  const {
    route: { navigate },
    modal,
    close,
    showClubInLeague,
  } = navigation;
  const { preferences, changePreference, setPreferences, theme, setTheme } =
    settings;
  const {
    feedback,
    dismiss,
    shared,
    saved,
    trackedIds,
    clubs,
    acceptImport,
    dismissImport,
  } = tracking;
  const toast = feedback && (
    <Toast key={feedback.message} notice={feedback} dismiss={dismiss} />
  );
  return (
    <>
      {import.meta.env.PROD && (
        <Suspense fallback={null}>
          <Install
            tracked={saved.length > 0}
            busy={!!(feedback || modal || shared || playerOpen || match)}
          />
        </Suspense>
      )}
      {match && !loading && !shared && !modal && !playerOpen && (
        <Suspense fallback={<Loading label="Loading match…" />}>
          <MatchPage
            {...{ match, data, hour12 }}
            onClose={() => onGame(null)}
          />
        </Suspense>
      )}
      {modal !== "Track a club" && toast}
      {shared && (
        <Sheet title="Add shared clubs?" close={dismissImport}>
          <div className="grid gap-3">
            <div className="club-results">
              {shared.ids.map((id) => (
                <p key={id}>
                  {clubs[id][0].name}
                  {id === shared.primary && " · Shared primary"}
                </p>
              ))}
            </div>
            {shared.skipped > 0 && (
              <small>Unavailable clubs skipped · {shared.skipped}</small>
            )}
            {trackedIds.length > 0 && (
              <p>
                Add keeps your clubs and primary. Replace removes your list and
                uses the shared clubs.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <FormaAction
                className="pill on"
                onClick={() =>
                  acceptImport(false, () => navigate(Page.myClubs))
                }
              >
                {tr("Add")}
              </FormaAction>
              {trackedIds.length > 0 && (
                <FormaAction
                  className="pill"
                  onClick={() =>
                    acceptImport(true, () => navigate(Page.myClubs))
                  }
                >
                  Replace
                </FormaAction>
              )}
              <FormaAction className="pill" onClick={dismissImport}>
                {tr("Cancel")}
              </FormaAction>
            </div>
          </div>
        </Sheet>
      )}
      {modal && (
        <Sheet key={modal} title={modal} close={close}>
          {modal === "Settings" ? (
            <Suspense fallback={<Skeleton compact />}>
              <SettingsPanel
                preferences={preferences}
                change={changePreference}
                reset={() => {
                  setPreferences(defaults);
                  setTheme(0);
                }}
                theme={theme}
                setTheme={setTheme}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<Loading label={tr("Loading…")} />}>
              <Search
                {...{
                  clubs,
                  preferences,
                  modal,
                  trackedIds,
                  showClubInLeague,
                  track,
                  toast,
                  data,
                  setData,
                  close,
                  onGame,
                }}
              />
            </Suspense>
          )}
        </Sheet>
      )}
    </>
  );
}
