// ESPN uses different URL roots for standings and the other soccer feeds.
// Keep request construction independent of browser and updater retry policies.
const root = "https://site.api.espn.com/apis/";
const soccer = root + "site/v2/sports/soccer/";
export const scoreboardUrl = (code, dates) =>
  soccer + code + "/scoreboard?dates=" + dates + "&limit=1000";
export const standingsUrl = (code, season) =>
  root + "v2/sports/soccer/" + code + "/standings?season=" + season;
export const statisticsUrl = (code) => soccer + code + "/statistics";
export const summaryUrl = (code, eventId) =>
  soccer + code + "/summary?event=" + encodeURIComponent(eventId);

// A season is named for its first calendar year. Use local time as in the
// schedule picker and updater (UTC on the hosted runner).
/**
 * Returns the season's starting calendar year (seasons roll over in July using local time).
 * @param [date]
 */
export function seasonStart(date = new Date()) {
  return date.getFullYear() - (date.getMonth() < 6 ? 1 : 0);
}
