import { PluginSettingTab, type App, type Setting, type SettingDefinitionItem } from 'obsidian';
import { helloSettingItems } from './hello/settings';
import {
	proNoticeKind,
	renderProValueCard,
	sponsorsSettingItemsWithWhatPro,
} from './license/github-obsidian';
import type BasesSprintVelocityPlugin from './main';
import { PLUGIN_ID, PRO_UI } from './pro';

export interface BasesSprintVelocitySettings {
	sprintProperty: string;
	pointsProperty: string;
	statusProperty: string;
	doneStatusesCsv: string;
	sprintLengthDays: number;
	scopeFolder: string;
	scopeTag: string;
	exportFolder: string;
}

export const DEFAULT_SETTINGS: BasesSprintVelocitySettings = {
	sprintProperty: 'sprint',
	pointsProperty: 'points',
	statusProperty: 'status',
	doneStatusesCsv: 'done, completed, closed, shipped',
	sprintLengthDays: 14,
	scopeFolder: '',
	scopeTag: '',
	exportFolder: 'Sprint-Reports',
};

export function normalizeSettings(
	raw: Partial<BasesSprintVelocitySettings> | null | undefined,
): BasesSprintVelocitySettings {
	const rawLen = Number(raw?.sprintLengthDays);
	const sprintLengthDays = Number.isFinite(rawLen)
		? Math.max(5, Math.min(30, Math.round(rawLen)))
		: DEFAULT_SETTINGS.sprintLengthDays;

	const pick = (v: unknown, fallback: string): string =>
		typeof v === 'string' && v.trim() ? v.trim() : fallback;

	return {
		sprintProperty: pick(raw?.sprintProperty, DEFAULT_SETTINGS.sprintProperty),
		pointsProperty: pick(raw?.pointsProperty, DEFAULT_SETTINGS.pointsProperty),
		statusProperty: pick(raw?.statusProperty, DEFAULT_SETTINGS.statusProperty),
		doneStatusesCsv: pick(raw?.doneStatusesCsv, DEFAULT_SETTINGS.doneStatusesCsv),
		sprintLengthDays,
		scopeFolder: typeof raw?.scopeFolder === 'string' ? raw.scopeFolder.trim() : '',
		scopeTag: typeof raw?.scopeTag === 'string' ? raw.scopeTag.trim() : '',
		exportFolder: pick(raw?.exportFolder, DEFAULT_SETTINGS.exportFolder),
	};
}

export class BasesSprintVelocitySettingTab extends PluginSettingTab {
	private plugin: BasesSprintVelocityPlugin;

	constructor(app: App, plugin: BasesSprintVelocityPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return [
			...(this.plugin.hello ? helloSettingItems(this.plugin.hello) : []),
			{
				name: 'Sprint board schema',
				items: [
					{
						name: 'Sprint property',
						desc: 'Frontmatter key holding the sprint label (for example Sprint-12).',
						control: { type: 'text', key: 'sprintProperty', placeholder: 'sprint' },
					},
					{
						name: 'Story points property',
						desc: 'Numeric frontmatter key used for velocity and burndown.',
						control: { type: 'text', key: 'pointsProperty', placeholder: 'points' },
					},
					{
						name: 'Status property',
						desc: 'Frontmatter key holding the task workflow status.',
						control: { type: 'text', key: 'statusProperty', placeholder: 'status' },
					},
					{
						name: 'Done statuses',
						desc: 'Comma-separated status values counted as completed.',
						control: { type: 'text', key: 'doneStatusesCsv', placeholder: 'done, completed, closed' },
					},
					{
						name: 'Sprint length (days)',
						desc: 'Number of calendar days plotted in the burndown series (5 to 30).',
						control: { type: 'text', key: 'sprintLengthDays', placeholder: '14' },
					},
					{
						name: 'Scope folder',
						desc: 'Optional vault folder containing Bases task board notes.',
						control: { type: 'text', key: 'scopeFolder', placeholder: 'Tasks' },
					},
					{
						name: 'Scope tag',
						desc: 'Optional tag required on scanned sprint tasks.',
						control: { type: 'text', key: 'scopeTag', placeholder: 'task' },
					},
					{
						name: 'Export folder',
						desc: 'Vault folder where Pro writes retrospective packs and multi-sprint CSV files.',
						control: { type: 'text', key: 'exportFolder', placeholder: 'Sprint-Reports' },
					},
				],
			},
			{
				name: 'Pro catalog value',
				visible: () => !this.plugin.pro || proNoticeKind(this.plugin.pro) === 'pitch',
				render: (setting: Setting) => {
					setting.settingEl.empty();
					renderProValueCard(setting.settingEl, {
						pluginId: PLUGIN_ID,
						surface: 'settings',
						detail: PRO_UI.proSummary,
					});
				},
			},
			...(this.plugin.pro
				? sponsorsSettingItemsWithWhatPro(this.plugin.pro, PRO_UI, () => this.plugin.openWhatPro())
				: []),
		];
	}

	getControlValue(key: string): unknown {
		const val = (this.plugin.settings as unknown as Record<string, unknown>)[key];
		if (key === 'sprintLengthDays') {
			return typeof val === 'number' ? String(val) : '';
		}
		return val;
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		const next: Record<string, unknown> = { ...this.plugin.settings, [key]: value };
		this.plugin.settings = normalizeSettings(next);
		await this.plugin.saveSettings();
	}
}
