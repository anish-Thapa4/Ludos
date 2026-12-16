# Ludos feature ideas

These are proposals for future releases. The order reflects how often a fan might use each feature and how well it fits the current GitHub Pages setup.

| Priority | Idea | Main benefit | Relative effort |
| --- | --- | --- | --- |
| 1 | Recent results in My Clubs | Catch up on every saved club in one visit | Small |
| 2 | Race for a league place | Understand what separates a club from its nearest target | Small |
| 3 | Add to calendar | Keep track of kickoffs outside Ludos | Small |
| 4 | Club comparison | Compare two teams before a match | Medium |
| 5 | Changes since last visit | See who moved after a data refresh | Medium |

## 1. Recent results in My Clubs

The form dots tell you how a team did, but finding the opponent and score takes another trip through the app. Bring the five most recent completed matches into My Clubs alongside the existing upcoming schedule.

- **On mobile**, use an Upcoming / Results switch in the existing schedule area. Keep Upcoming selected by default so the next kickoff stays easy to find.
- **On desktop**, keep the saved clubs visible while switching the schedule.
- Show the competition, date, crests and final score. If two saved clubs played each other, show the match once. For a shootout, include the penalty result when available.

**First release** — Use the existing match snapshots and display the latest available result date. This also brings back the useful catch-up view visible in the reference recording.

## 2. Race for a league place

Add one contextual sentence to an expanded standing. A fan looking at sixth place might see “2 points behind fourth-placed Milan, with a game in hand.”

Use the actual qualification and relegation boundaries from League places. For a club inside a qualifying zone, show its cushion over the first team outside it. For a club near relegation, prioritize the gap to safety.

**Important detail** — When points are level, say so. Avoid predicting a position from one hypothetical win, since tie-break rules vary. Omit the comparison when the table has no clear boundary.

## 3. Add to calendar

Offer an **Add to calendar** action inside an upcoming match. Download a single calendar event with both club names, the competition and the scheduled kickoff. Store the kickoff in UTC so the calendar handles local time and daylight saving.

**First release** — Offer the action only for confirmed kickoff times. Explain that a downloaded event is a one-time copy and will need updating if the fixture moves. Test importing it on iPhone and desktop before release.

## 4. Club comparison

Let someone choose **Compare** from an expanded standing and select a second club in that league. Start with points per game, goals scored and conceded per game, goal difference and recent form.

Use two club columns with shared metric labels. On phones, keep both crests visible while scrolling so it is always clear which value belongs to which side. Show matches played to give the averages context.

**First release** — Limit comparisons to the same competition and season. Keep trophy history in Stats. Show a dash for averages when a club has yet to play.

## 5. Changes since last visit

When a newer snapshot arrives, summarize what changed for saved clubs. For example, “Arsenal moved up two places to third and gained three points.” A small disclosure in My Clubs could hold the changes without adding another page.

Store only each saved club’s previous rank, points, competition, season and snapshot timestamp in the browser. Keep the comparison stable throughout the visit so navigating away and back does not erase it.

**Important detail** — Establish a baseline silently on the first visit and reset it for a new season. Show the dates being compared, since a weekly refresh can cover several matches.

## Suggested first release

Pair **Recent results** with **Race for a league place**. Together they answer the two questions a returning fan is likely to ask after a match — how did my club do, and where does that leave us? Both can use data Ludos already ships, without an account or a new service.
