# Ludos 1.8.2

## Home and Match planner

1. **Home → Edit Home** lets you reorder, hide and restore matchday, the seven-day tracker and the shortcut cards.
2. **Home → Seven days** combines followed clubs and added competitions on one local calendar. Switch weeks, select a date, inspect one copy of each fixture or continue in Match planner. With no selections it previews the league shown on Home.
3. **Home → Edit Home → Kickoff reminders** lists scheduled alerts in time order. Check the lead time, jump to the match date or cancel an alert.
4. **Match planner → Match status** filters the calendar by live matches, scheduled fixtures, results or changes. Public date, competition and status filters can travel together in a shared link.
5. **Matchday briefing → Matchday recap** totals goals and outcomes and opens the highest-scoring fixtures. It omits shootout kicks.
6. **Matchday briefing → Quick turnarounds** finds clubs with two known kickoffs up to 72 hours apart across competitions. Inspect both games.
7. **Matchday briefing → Viewing plan** fits complete matches around a priority fixture, allows breaks of 0, 15, 30 or 60 minutes and downloads the plan as iCalendar.

## Leagues → League insights

8. **Table → Opponents** narrows the sample to one rival or the top or bottom half at the cutoff. Export the filtered rankings as CSV.
9. **Trends** compares two clubs over equal games played using six measures, a range selector, a chart and a table with source fixtures.
10. **Trends → Compare → season** compares the selected club with its own archived campaign.
11. **Trends → League balance** compares scoring, close games and result distributions using equally sized opening samples.
12. **Records** finds winning, unbeaten and clean-sheet runs, plus biggest wins and defeats. Open the underlying matches.
13. **Records → Form change** ranks clubs by their points change between two successive five-game windows.
14. **Race** checks points ceilings, possible position ranges and sufficient points for a target place in a current domestic league.

## Stats

15. **Player → Player rankings** ranks goal involvements and involvements per appearance, with an appearance threshold.
16. **Player → All competitions** combines published leader lists by player ID across eight competitions. Search by player or club, or narrow to My Clubs.
17. **Player profile → Compare players** puts seven measures side by side, with shared competition filters and a link to the pair.
18. **Compare players → Similar players** suggests up to three comparable scoring and assisting profiles.
19. **Club → Players** charts each listed teammate’s share of listed goals, assists or combined contributions. Select a player for details.
20. **Player → Guess the player** uses real competition statistics for a five-round quiz with feedback and a profile-linked review.

## My Clubs → Season predictions

21. **Score editor → Confidence** records an optional confidence level. Reports compares accuracy across those levels and unrated picks.
22. **Reports → Achievements** tracks four milestones covering exact scores, streaks and competition breadth. Share progress as text.
23. **Reports → Month** groups settled picks by local kickoff month with score-level drilldowns.
24. **Reports → Clubs or Competition** ranks accuracy by team or competition and shows the sample behind each rate.
25. **Reports → Prediction bias** compares predicted and observed home wins, draws, away wins and goals.
26. **Reports → My league table** compares two tables from the exact same settled fixtures, one using personal scores and one using actual results.

## Leagues → Simulate next round → Season

27. **Season** projects combined remaining fixtures across weeks on top of the current table.
28. **Save scenario** stores up to five named versions per competition and season. Load or remove them with confirmation.
29. **Compare standings** shows points and position movement between scenarios or against the current table. My picks uses the latest personal scorelines.
30. **Fill with estimates** previews model choices for unanswered fixtures. Existing selections stay intact when applied.

## Club Feed

31. **Club, Competition and Category** let you explore channels beyond followed teams. Enter directly from a club profile or a supported match.
32. **History** reopens read items still in the edition or bookmarks, including articles opened on Home.
33. **Saved → Collection** organises bookmarks into named groups.
34. **Mark all as read** applies to the filtered set and offers undo until the saved state changes.

## Settings

35. **Design → High contrast** strengthens borders, text and controls across the app.
36. **Data → Download backup / Open backup** transfers selected sections in a validated local JSON file. Review the sections before replacing data.
37. **Data → Browser storage** shows device usage and cached schedule dates. Clear selected groups after confirmation.

## Integration and fixes

- Home has a compact headline island with pitch markings, a shared toolbar and a fixed-height Other Clubs list. The seven-day tracker precedes the three shortcuts by default.
- Match sheets connect stars, reminders, calendar downloads and news. Archived results have season-scoped share links.
- Search, lineups and team lists open the same published player profiles. Dialog handoffs preserve Back navigation during lazy loading.
- Shared saved state updates across tabs. Supplemental schedule requests preserve the open prediction editor. Weekly resets support undo and shared simulations require an explicit replacement choice.
- Existing storage and the static deployment path remain supported. No new runtime dependencies were added.
