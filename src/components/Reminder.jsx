import { trackEvent } from "../utils/appEvents.js";
// Schedule in-tab alerts and expose the same match settings to every match list.
import { Action as FormaAction } from "@anish-thapa4/forma";
import { createContext, useContext, useEffect, useState, useRef } from "react";
import { Bell, BellRing } from "lucide-react";
import { useStored } from "../utils/useStored.js";
import { tr } from "../utils/i18n.js";

const emptyAlerts = {};
const Alerts = createContext(null);
export function useMatchOptions() {
  return useContext(Alerts);
}

/**
 * Sends a browser notification via the active service worker when possible, falling back to `new Notification`.
 * @param message
 * @param tag
 */
async function notify(message, tag) {
  if (window.Notification?.permission !== "granted") return;
  const options = {
    tag,
    icon: new URL("./football.svg", document.baseURI).href,
  };
  try {
    if ("serviceWorker" in navigator) {
      const worker = await navigator.serviceWorker.getRegistration();
      if (worker?.active)
        return await worker.showNotification(message, options);
    }
    new Notification(message, options);
  } catch {
    /* The in-app banner remains available. */
  }
}

/**
 * Provides shared match display options and schedules in-tab kickoff reminders, rechecking on visibility resume.
 * @param props
 */
export function ReminderProvider({
  onGame,
  children,
  hour12,
  minutes = 15,
  matchdays = 3,
}) {
  const lead = minutes * 60000;
  const [alerts, setAlerts] = useStored("reminders", emptyAlerts);
  const [message, setMessage] = useState("");
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  function announce(text) {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 8000);
  }
  useEffect(() => {
    const ids = Object.keys(alerts);
    if (!ids.length) return;
    function check() {
      const now = Date.now();
      const due = ids.filter((id) => alerts[id].at - lead <= now);
      if (!due.length) return;
      const messages = [];
      const next = { ...alerts };
      for (const id of due) {
        const { title, at } = alerts[id];
        delete next[id];
        if (at <= now) continue;
        const text =
          title +
          " " +
          tr("kicks off in") +
          " " +
          Math.ceil((at - now) / 60000) +
          " min";
        messages.push(text);
        notify(text, id);
      }
      setAlerts(next);
      if (messages.length) announce(messages.join(" · "));
    }
    check();
    const interval = setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
    };
  }, [alerts, lead, setAlerts]);
  async function toggle(id, title, at) {
    if (alerts[id]) {
      const next = { ...alerts };
      delete next[id];
      setAlerts(next);
      trackEvent("reminder_removed");
      announce(tr("Reminder removed"));
      return;
    }
    try {
      if (window.Notification?.permission === "default")
        await Notification.requestPermission();
    } catch {
      /* Permission unavailable. Use in-app reminders. */
    }
    trackEvent("reminder_set");
    setAlerts((current) => ({ ...current, [id]: { title, at } }));
    announce(
      tr(
        window.Notification?.permission === "granted"
          ? "Reminder set. Keep Ludos open for alerts."
          : "In-app reminder set. Keep Ludos visible for alerts.",
      ),
    );
  }
  return (
    <Alerts.Provider
      value={{ onGame, alerts, toggle, lead, minutes, matchdays, hour12 }}
    >
      {children}
      {message && (
        <FormaAction className="alert-notice" onClick={() => setMessage("")}>
          <span role="status">{message}</span>
        </FormaAction>
      )}
    </Alerts.Provider>
  );
}

/**
 * Toggle button scheduling or cancelling an alert ahead of kickoff when reminders are still eligible.
 * @param props
 */
export function Reminder({ game, competition }) {
  const { alerts, toggle, lead, minutes } = useContext(Alerts);
  const at = Date.parse(game.date);
  const title = game.teams.map((team) => team.name).join(" vs ");
  const id = [
    competition,
    game.date,
    ...game.teams.map((team) => team.id),
  ].join("-");
  const active = !!alerts[id];
  if (
    game.done ||
    game.state === "live" ||
    game.timeTBD ||
    game.status ||
    game.teams.length !== 2 ||
    (!active && !(at > Date.now() + lead))
  )
    return null;
  const Icon = active ? BellRing : Bell;
  return (
    <FormaAction
      className="reminder-action"
      tooltip={tr(active ? "Cancel reminder" : "Remind me")}
      aria-pressed={active}
      aria-label={
        (active
          ? tr("Cancel reminder for") + " "
          : tr("Remind me") +
            " " +
            minutes +
            " " +
            tr("minutes before") +
            " ") + title
      }
      onClick={() => toggle(id, title, at)}
    >
      <Icon size={15} />
      <span>{tr(active ? "Reminder set" : "Remind me")}</span>
    </FormaAction>
  );
}
