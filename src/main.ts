import { Notice, Plugin, TFile, normalizePath } from 'obsidian';
import type { SponsorsManager } from './license/index';
import { WHAT_PRO_TITLE, createGitHubSponsors } from './license/github-obsidian';
import { setupHello, type HelloController } from './hello/index';
import {
	buildSprintVelocityReport,
	parseBaseSprintConfig,
	type SprintTaskNote,
	type SprintVelocityReport,
} from './engine';
import { BasesSprintVelocityModal, renderSprintVelocityReport } from './modal';
import {
	bindPro,
	bindWhatPro,
	isPro,
	MULTI_SPRINT_EXPORT_PRO_LEAD,
	openUpgradePage,
	proNotice,
	resetPro,
	SPONSORS,
	UPGRADE_COMMAND_ID,
	UPGRADE_COMMAND_NAME,
} from './pro';
import {
	BasesSprintVelocitySettingTab,
	DEFAULT_SETTINGS,
	normalizeSettings,
	type BasesSprintVelocitySettings,
} from './settings';
import { openWhatPro } from './what-pro';
import whatsNew from './whats-new.json';

export default class BasesSprintVelocityPlugin extends Plugin {
	settings: BasesSprintVelocitySettings = { ...DEFAULT_SETTINGS };
	pro: SponsorsManager | null = null;
	hello: HelloController | null = null;
	private settingTab: BasesSprintVelocitySettingTab | null = null;

	async onload(): Promise<void> {
		this.hello = setupHello(this, whatsNew);
		await this.loadSettings();

		const pro = createGitHubSponsors(this.app, this.manifest.id, SPONSORS, this);
		pro.init();
		this.pro = pro;
		bindPro(pro);
		bindWhatPro(() => this.openWhatPro());
		this.register(
			pro.onChange(() => {
				this.settingTab?.update();
			}),
		);

		this.settingTab = new BasesSprintVelocitySettingTab(this.app, this);
		this.addSettingTab(this.settingTab);

		this.addRibbonIcon('gauge', 'Open Bases sprint velocity', () => {
			this.openVelocityModal();
		});

		this.addCommand({
			id: 'open-sprint-velocity',
			name: 'Open sprint velocity and burndown',
			callback: () => this.openVelocityModal(),
		});

		this.addCommand({
			id: 'copy-sprint-burndown',
			name: 'Copy sprint velocity Markdown report',
			callback: () => {
				void this.copyCurrentSprintMarkdown();
			},
		});

		this.addCommand({
			id: 'export-sprint-retro',
			name: 'Export Pro retrospective and multi-sprint CSV',
			callback: () => {
				void this.exportSprintRetroToVault();
			},
		});

		this.addCommand({
			id: UPGRADE_COMMAND_ID,
			name: UPGRADE_COMMAND_NAME,
			callback: () => {
				openUpgradePage('command');
			},
		});

		this.addCommand({
			id: 'what-pro-adds',
			name: WHAT_PRO_TITLE,
			callback: () => {
				this.openWhatPro();
			},
		});

		this.registerMarkdownCodeBlockProcessor('bases-sprint-velocity', (source, el) => {
			const cfg = parseBaseSprintConfig(source);
			const notes = this.collectVaultTaskNotes();
			const doneStatuses = this.settings.doneStatusesCsv
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean);
			const report = buildSprintVelocityReport({
				notes,
				viewName: cfg.viewName,
				scopeFolder: cfg.scopeFolder || this.settings.scopeFolder,
				scopeTag: cfg.scopeTag || this.settings.scopeTag,
				sprintProperty: cfg.sprintProperty || this.settings.sprintProperty,
				pointsProperty: cfg.pointsProperty || this.settings.pointsProperty,
				statusProperty: this.settings.statusProperty,
				doneStatuses,
				sprintLengthDays: cfg.sprintLengthDays || this.settings.sprintLengthDays,
				isPro: isPro(),
			});
			renderSprintVelocityReport(el, report);
		});
	}

	onunload(): void {
		resetPro();
		this.pro = null;
		this.hello = null;
	}

	openWhatPro(): void {
		openWhatPro(this.app, this.pro, this.manifest.id, this.manifest.name);
	}

	openVelocityModal(): void {
		new BasesSprintVelocityModal(this.app, this).open();
	}

	collectVaultTaskNotes(): SprintTaskNote[] {
		const files = this.app.vault.getMarkdownFiles();
		const out: SprintTaskNote[] = [];
		for (const file of files) {
			const cache = this.app.metadataCache.getFileCache(file);
			const fm = (cache?.frontmatter ?? {}) as Record<string, unknown>;
			const fmTags = Array.isArray(fm.tags)
				? fm.tags.map(String)
				: typeof fm.tags === 'string'
					? fm.tags.split(/[\s,]+/).filter(Boolean)
					: [];
			const inlineTags = (cache?.tags ?? []).map((t) => t.tag);
			out.push({
				path: file.path,
				title: file.basename,
				folder: file.parent?.path ?? '',
				tags: [...fmTags, ...inlineTags],
				properties: fm,
			});
		}
		return out;
	}

	evaluateCurrentVault(): SprintVelocityReport {
		const doneStatuses = this.settings.doneStatusesCsv
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean);
		return buildSprintVelocityReport({
			notes: this.collectVaultTaskNotes(),
			scopeFolder: this.settings.scopeFolder,
			scopeTag: this.settings.scopeTag,
			sprintProperty: this.settings.sprintProperty,
			pointsProperty: this.settings.pointsProperty,
			statusProperty: this.settings.statusProperty,
			doneStatuses,
			sprintLengthDays: this.settings.sprintLengthDays,
			isPro: isPro(),
		});
	}

	async copyCurrentSprintMarkdown(): Promise<void> {
		const report = this.evaluateCurrentVault();
		if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
			await navigator.clipboard.writeText(report.markdownReport);
		}
		new Notice('Copied sprint velocity Markdown report.');
	}

	async exportSprintRetroToVault(): Promise<void> {
		if (!isPro()) { proNotice(MULTI_SPRINT_EXPORT_PRO_LEAD); return; }
		const report = this.evaluateCurrentVault();
		const folder = normalizePath(this.settings.exportFolder || 'Sprint-Reports');
		if (!this.app.vault.getAbstractFileByPath(folder)) {
			await this.app.vault.createFolder(folder);
		}
		const stamp = new Date().toISOString().slice(0, 10);
		const csvPath = normalizePath(`${folder}/sprints-${stamp}.csv`);
		const retroPath = normalizePath(`${folder}/retro-${stamp}.md`);

		const existingCsv = this.app.vault.getAbstractFileByPath(csvPath);
		if (existingCsv instanceof TFile) {
			await this.app.vault.modify(existingCsv, report.csvContent);
		} else {
			await this.app.vault.create(csvPath, report.csvContent);
		}

		const existingRetro = this.app.vault.getAbstractFileByPath(retroPath);
		if (existingRetro instanceof TFile) {
			await this.app.vault.modify(existingRetro, report.retroMarkdown || report.markdownReport);
		} else {
			await this.app.vault.create(retroPath, report.retroMarkdown || report.markdownReport);
		}

		new Notice(`Exported sprint retrospective and CSV to ${folder}.`);
	}

	async loadSettings(): Promise<void> {
		const raw = (await this.loadData()) as Partial<BasesSprintVelocitySettings> | null;
		this.settings = normalizeSettings(raw);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}

export const NOTEMODS_TIER2_META = { cutoff: '2026-12-04T00:00:00Z', oneTimeTier: 690565, monthlyTier: 690564, oneTimeUsd: 29, monthlyUsd: 9 };
