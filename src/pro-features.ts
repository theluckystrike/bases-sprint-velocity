import type { WhatProFeature } from './license/github-obsidian';

export const PRO_FEATURES: WhatProFeature[] = [
	{
		id: 'full-year-sprint-history',
		line: 'Track up to 52 sprints and 5,000 tasks instead of the 3-sprint and 150-task free cap.',
		gate: {
			file: 'src/modal.ts',
			text: 'if (report.proNoticeNeeded && !isPro()) { proNotice(LARGE_HISTORY_PRO_LEAD); }',
		},
	},
	{
		id: 'retrospective-pack',
		line: 'Generate automated sprint retrospectives with p50/p85 cycle times, carryover ratios, and capacity forecasts.',
		gate: {
			file: 'src/modal.ts',
			text: 'if (this.showRetro && !isPro()) { proNotice(RETRO_PACK_PRO_LEAD); }',
		},
	},
	{
		id: 'multi-sprint-csv-export',
		line: 'Write RFC-4180 multi-sprint task CSVs and retrospective Markdown files straight into your vault.',
		gate: {
			file: 'src/main.ts',
			text: 'if (!isPro()) { proNotice(MULTI_SPRINT_EXPORT_PRO_LEAD); return; }',
		},
	},
];
