# Working on Ludos

[Install and run](../README.md#start-developing) with Node 22.16+ and Chrome. Use committed snapshots for local development.

| Task | First stop | How to check |
| --- | --- | --- |
| Trace a URL or score | [Architecture](ARCHITECTURE.md) | Follow a competition from its snapshot to a rendered row |
| Change a layout or theme | [Visual guide](STYLING.md) | Try 360px, 799/800px and desktop, dark and light, keyboard and reduced motion |
| Change behavior or saved state | [Functional guide](DEVELOPER_GUIDE.md) | Run `npm test` and reload with older saved data |
| Diagnose stale feeds or deploy | [Maintenance](MAINTENANCE.md) | Check snapshot status and Actions reports |

Before committing, run `npm run check`, `npm run build` and `npm test`. Run `npm run test:full` for browser and integration coverage. Check `npm run budget` against the latest build.

Keep persisted competition indexes stable by appending entries. Change source files instead of generated `dist/` or vendored Forma. Keep migrations compatible with existing clubs, reminders and preferences.
