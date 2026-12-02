# Bases Sprint Velocity

Bases Sprint Velocity turns Obsidian Bases `.base` task boards into live agile sprint burndown charts, story-point velocity histories, and cycle-time dashboards. Every calculation runs locally inside your vault with zero cloud syncing and zero telemetry.

<img src="https://raw.githubusercontent.com/theluckystrike/bases-sprint-velocity/HEAD/docs/bases-sprint-velocity.gif" alt="Bases Sprint Velocity cycling through daily sprint burndown bars, multi-sprint velocity scores, and Pro retrospective packs" width="720">

## Features

### Agile sprint burndown over Bases task boards

<img src="https://raw.githubusercontent.com/theluckystrike/bases-sprint-velocity/HEAD/docs/sprint-burndown-board.png" alt="Bases Sprint Velocity modal showing active sprint KPI cards and daily remaining points compared to the ideal burndown slope" width="720">

Static Kanban columns hide whether a sprint is actually on pace to finish. Discovering a bottleneck on the final afternoon leaves no time to cut scope.

Bases Sprint Velocity scans your `.base` task board filters or folder and tag scopes directly inside Obsidian. It compares actual remaining story points day by day against the ideal burndown slope so scope stalls stand out early.

The free MIT core tracks up to 3 sprints and 150 tasks, renders live `bases-sprint-velocity` code block embeds, and copies Markdown sprint reports to your clipboard.

### Story-point velocity and cycle-time tracking

<img src="https://raw.githubusercontent.com/theluckystrike/bases-sprint-velocity/HEAD/docs/sprint-velocity-history.png" alt="Bases Sprint Velocity multi-sprint velocity table with predictability percentages and average cycle time in days" width="720">

Story points mean little in isolation without past delivery numbers. Teams overcommit sprint after sprint when they guess capacity instead of measuring it.

The velocity engine summarizes committed points, completed points, carryover points, and predictability percentages across sprints. By reading `started_date` and `completed_date` frontmatter fields, it also measures average task cycle time in calendar days.

### Pro retrospective packs and multi-sprint CSV export

<img src="https://raw.githubusercontent.com/theluckystrike/bases-sprint-velocity/HEAD/docs/sprint-pro-retro.png" alt="Bases Sprint Velocity Pro retrospective pack with p50 and p85 cycle times, next-sprint capacity forecast, and RFC-4180 CSV export" width="720">

Preparing sprint reviews across dozens of task notes takes time every two weeks. Engineering leads also need clean multi-sprint data for quarterly planning.

NoteMods Pro raises the ceiling from 3 sprints and 150 tasks to 52 sprints and 5,000 tasks. Pro generates automated retrospective packs with p50 and p85 cycle times, blocked-item lists, next-sprint capacity forecasts, and RFC-4180 multi-sprint CSV exports saved straight into your vault.

## Install

Install Bases Sprint Velocity directly from Obsidian or through BRAT while the community directory review completes.

1. Open Settings, go to Community plugins, and turn off Restricted mode if prompted.
2. Search for Bases Sprint Velocity, select Install, and toggle Enable.
3. For early access through BRAT, add `theluckystrike/bases-sprint-velocity` in BRAT settings and enable the plugin.
4. Check the [NoteMods quick install guide](https://notemods.com/install-now/) for a step-by-step walkthrough.

## Usage

Open the command palette and run `Open sprint velocity and burndown`, or select the gauge icon in the left ribbon. The modal displays four KPI cards above the active sprint burndown bars and multi-sprint velocity rows.

Select `Copy Markdown` to copy the velocity table to your clipboard, or run `Export Pro retrospective and multi-sprint CSV` to write retrospective notes and CSV logs into your vault export folder.

You can also embed a live dashboard inside any sprint hub note with a fenced `bases-sprint-velocity` code block using `.base` filter expressions such as `file.inFolder("Tasks")` and `file.hasTag("#sprint")`.

## Settings

Open Settings and select Bases Sprint Velocity to map your frontmatter schema. Sprint property, Story points property, and Status property match your existing Bases task fields, while Done statuses lists the comma-separated statuses counted as completed.

Sprint length sets the burndown window between 5 and 30 calendar days. Scope folder, Scope tag, and Export folder control which task notes are scanned and where Pro writes retrospective packs and CSV files.

## FAQ

### Does Bases Sprint Velocity edit my task notes

No. Reading frontmatter, plotting daily burndown, and calculating velocity are strictly read-only. The plugin only writes new files when you trigger a Pro retrospective and CSV export.

### How are cycle times calculated

When a completed task includes `started_date` and `completed_date` in `YYYY-MM-DD` format, the engine measures the elapsed calendar days between them. Tasks without both dates still count toward velocity without skewing cycle-time averages.

### How is the Pro next-sprint capacity forecast computed

Pro averages completed story points across your most recent three sprints, pairing that forecast with p50 and p85 cycle-time percentiles and your active carryover ratio.

### What is included in Free vs NoteMods Pro

The free MIT core handles daily burndown, story-point velocity, predictability scores, and cycle-time averages up to 3 sprints and 150 tasks with no account required. NoteMods Pro costs $29 once (Tier 2, next $49, final $79) or $9 a month, and one sponsorship turns on Pro across every NoteMods plugin.

- [Sponsor $29 once on GitHub Sponsors](https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565) for lifetime Tier 2 Pro access.
- [Sponsor $9 a month on GitHub Sponsors](https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690564) for monthly Pro access.

## Payment, account and network

The core features are free. Pro features need a GitHub Sponsors sponsorship of theluckystrike: $9 a month or more, or $29 once. A total payment of $29 meets the payment requirement for Pro without further payment. Sign-in and the checks below still apply. Your notes stay readable and editable with or without Pro.

[One payment turns on Pro in every NoteMods plugin](https://notemods.com/pro/).

GitHub handles the payment. Sponsor at https://notemods.com/pro/go?p=bases-sprint-velocity&s=readme. You need no account for the free features. Pro needs the GitHub account that sponsors.

Until you select "Sign in with GitHub" in the settings, Bases Sprint Velocity makes no network requests. Sign in uses the GitHub device flow. Bases Sprint Velocity sends its public client ID and the scope `read:user` to `https://github.com/login/device/code` and shows you a code. While you enter the code at https://github.com/login/device, it asks `https://github.com/login/oauth/access_token` every few seconds to check the sign-in status. The scope permits profile reads only. GitHub needs this access to show the sponsorship tier. It grants no repository scope and no write access.

After sign in, Bases Sprint Velocity sends one query to `https://api.github.com/graphql`. It checks if the signed-in account sponsors theluckystrike. It asks for the tier and the total payment to theluckystrike. The plugin reuses a successful check for 7 days. Failed checks can retry after 6 hours. Select Refresh to request an earlier check. It sends no note content, file names or other vault data, and it has no telemetry.

After a successful check, Pro can work offline for up to 14 days. Sign out or a negative sponsorship answer turns Pro off. The plugin stores the GitHub token through the secret storage API of Obsidian. It does not put the token in its saved settings or its local sponsorship data. The local storage of this device keeps your GitHub login, the tier and the time of the last check. Sign out clears the token. You can also revoke the access in your GitHub settings, under Applications.

## Support

Report bugs or request agile metrics on the [Bases Sprint Velocity GitHub repository](https://github.com/theluckystrike/bases-sprint-velocity/issues). You can also browse the full [NoteMods documentation](https://notemods.com/docs/bases-sprint-velocity/) and starter vault templates at [notemods.com](https://notemods.com/starter-vault/).
