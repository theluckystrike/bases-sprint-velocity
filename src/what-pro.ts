import type { App } from 'obsidian';
import type { SponsorsManager } from './license/index';
import {
	showWhatProAdds,
	type WhatProDemoFeature,
	type WhatProModal,
} from './license/github-obsidian';
import { buildSprintVelocityReport, type SprintTaskNote } from './engine';
import { PRO_UI, SPONSORS } from './pro';
import { PRO_FEATURES } from './pro-features';

const SAMPLE_TASKS: SprintTaskNote[] = [
	{
		path: 'Tasks/T-101.md',
		title: 'OAuth refresh flow',
		properties: {
			sprint: 'Sprint-11',
			status: 'done',
			points: 5,
			started_date: '2026-11-18',
			completed_date: '2026-11-21',
		},
	},
	{
		path: 'Tasks/T-102.md',
		title: 'Webhook retry queue',
		properties: {
			sprint: 'Sprint-12',
			status: 'done',
			points: 8,
			started_date: '2026-11-24',
			completed_date: '2026-11-28',
		},
	},
	{
		path: 'Tasks/T-103.md',
		title: 'Billing alert rules',
		properties: {
			sprint: 'Sprint-12',
			status: 'blocked',
			points: 3,
			blocked: true,
			started_date: '2026-11-26',
		},
	},
];

function demoText(el: HTMLElement, label: string, body: string): void {
	el.createEl('p', { text: label, cls: 'setting-item-description' });
	el.createEl('pre', { text: body });
}

const DEMOS: Record<string, WhatProDemoFeature['demo']> = {
	'full-year-sprint-history': (el) => {
		demoText(
			el,
			'Analyze a full year of team delivery across 52 sprints and 5,000 Bases tasks.',
			'Free cap: 3 sprints / 150 tasks | Pro cap: 52 sprints / 5,000 tasks',
		);
	},
	'retrospective-pack': (el) => {
		const report = buildSprintVelocityReport({
			notes: SAMPLE_TASKS,
			sprintLengthDays: 10,
			isPro: true,
		});
		demoText(el, 'Automated sprint retrospective with capacity forecast and cycle-time percentiles.', report.retroMarkdown);
	},
	'multi-sprint-csv-export': (el) => {
		const report = buildSprintVelocityReport({
			notes: SAMPLE_TASKS,
			sprintLengthDays: 10,
			isPro: true,
		});
		demoText(el, 'RFC-4180 multi-sprint CSV ready for spreadsheet and BI analysis.', report.csvContent);
	},
};

export function whatProFeatures(): WhatProDemoFeature[] {
	return PRO_FEATURES.map((f) => ({
		...f,
		demo: DEMOS[f.id] ?? ((el: HTMLElement) => void el.createEl('p', { text: f.line })),
	}));
}

export function openWhatPro(
	app: App,
	pro: SponsorsManager | null,
	pluginId: string,
	pluginName: string,
): WhatProModal {
	return showWhatProAdds(
		app,
		pro,
		{
			pluginId,
			pluginName,
			features: whatProFeatures(),
			priceText: PRO_UI.priceText,
		},
		SPONSORS,
	);
}
