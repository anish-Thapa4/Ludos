# Ludos

This mobile-first football dashboard uses React, Vite, Tailwind, Forma, ESPN data and static pages. Start with README.md and docs/ludos-1.2-quality-release-instructions.md.

## Maintaining the app

- Append to codes and competitionNames only. Their indexes are persisted.
- Preserve clubs, primary club, settings, themes, reminders, snapshots and onboarding. Use safe defaults and test migrations with old data.
- Leave vendor, snapshots and public/archive alone. The 1.2 exceptions are retiring Forma 0.1.3 and changing packaging without changing feed contents.
- Ask before adding dependencies except development tooling specified in the release plan.
- Keep the UI usable at 360px without horizontal overflow or nested scroll traps. Check light and dark Classic, Frosted and Terrace, and reduced motion.
- Plan the smallest change, implement it, run npm test, capture light and dark screenshots at 360px and desktop for UI work, and update README.md for changed behaviour. Make one commit per slice with the specified subject. Summarize results and identify anything unverified.
