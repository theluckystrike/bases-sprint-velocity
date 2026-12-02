import { Modal, type App } from 'obsidian';
import type { SprintVelocityReport } from './engine';
import type BasesSprintVelocityPlugin from './main';
import {
	isPro,
	LARGE_HISTORY_PRO_LEAD,
	proNotice,
	RETRO_PACK_PRO_LEAD,
} from './pro';

export function renderSprintVelocityReport(host: HTMLElement, report: SprintVelocityReport): void {
	host.empty();
	host.addClass('bsv-report');

	const kpiGrid = host.createDiv({ cls: 'bsv-kpi-grid' });
	const kpis: Array<[string, string]> = [
		['Active sprint', report.activeSprintName || 'None'],
		['Completed', `${report.completedPoints} / ${report.committedPoints} pts (${report.completionPercent}%)`],
		['Rolling velocity', `${report.rollingVelocity} pts`],
		['Avg cycle time', `${report.avgCycleTimeDays}d`],
	];
	for (const [label, value] of kpis) {
		const card = kpiGrid.createDiv({ cls: 'bsv-kpi-card' });
		card.createDiv({ cls: 'bsv-kpi-label', text: label });
		card.createDiv({ cls: 'bsv-kpi-value', text: value });
	}

	if (report.truncated) {
		host.createDiv({
			cls: 'bsv-banner',
			text: 'Showing Free plan cap (3 sprints, 150 tasks). Upgrade to Pro for up to 52 sprints and 5,000 tasks.',
		});
	}

	const burnSection = host.createDiv({ cls: 'bsv-section' });
	burnSection.createEl('h4', { text: 'Daily burndown' });
	if (report.burndown.length === 0) {
		burnSection.createEl('p', {
			cls: 'bsv-empty',
			text: 'No sprint tasks found. Add sprint and points frontmatter to your Bases task notes.',
		});
	} else {
		const maxPts = Math.max(1, report.committedPoints);
		for (const pt of report.burndown) {
			const row = burnSection.createDiv({ cls: 'bsv-burn-row' });
			row.createSpan({ cls: 'bsv-burn-day', text: `D${pt.dayIndex} ${pt.date.slice(5)}` });
			const track = row.createDiv({ cls: 'bsv-bar-track' });
			const fill = track.createDiv({ cls: 'bsv-bar-fill' });
			fill.style.width = `${Math.round((pt.actualRemaining / maxPts) * 100)}%`;
			row.createSpan({
				cls: 'bsv-burn-val',
				text: `${pt.actualRemaining} pts left (ideal ${pt.idealRemaining})`,
			});
		}
	}

	const velSection = host.createDiv({ cls: 'bsv-section' });
	velSection.createEl('h4', { text: 'Multi-sprint velocity' });
	for (const s of report.sprints) {
		const row = velSection.createDiv({ cls: 'bsv-sprint-row' });
		row.createSpan({ cls: 'bsv-sprint-name', text: s.sprint });
		row.createSpan({
			cls: 'bsv-sprint-meta',
			text: `${s.completedPoints}/${s.committedPoints} pts (${s.predictabilityPercent}%) | cycle ${s.avgCycleTimeDays}d`,
		});
	}

	if (report.retrospective) {
		const retroSection = host.createDiv({ cls: 'bsv-section' });
		retroSection.createEl('h4', { text: 'Pro retrospective pack' });
		retroSection.createDiv({
			cls: 'bsv-retro-summary',
			text: `Forecast ${report.retrospective.forecastNextSprintPoints} pts | p50 ${report.retrospective.p50CycleTimeDays}d | p85 ${report.retrospective.p85CycleTimeDays}d | carryover ${report.retrospective.carryoverRatioPercent}%`,
		});
	}
}

export class BasesSprintVelocityModal extends Modal {
	private plugin: BasesSprintVelocityPlugin;
	private showRetro = false;

	constructor(app: App, plugin: BasesSprintVelocityPlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen(): void {
		this.render();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private render(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass('bsv-modal');
		contentEl.createEl('h2', { text: 'Bases sprint velocity' });

		const actions = contentEl.createDiv({ cls: 'bsv-actions' });
		const copyBtn = actions.createEl('button', { cls: 'mod-cta', text: 'Copy Markdown' });
		copyBtn.addEventListener('click', () => {
			void this.plugin.copyCurrentSprintMarkdown();
		});

		const retroBtn = actions.createEl('button', {
			text: this.showRetro ? 'Hide Pro retrospective' : 'Show Pro retrospective',
		});
		retroBtn.addEventListener('click', () => {
			this.showRetro = !this.showRetro;
			if (this.showRetro && !isPro()) { proNotice(RETRO_PACK_PRO_LEAD); }
			this.render();
		});

		const exportBtn = actions.createEl('button', { text: 'Export retro and CSV' });
		exportBtn.addEventListener('click', () => {
			void this.plugin.exportSprintRetroToVault();
		});

		const report = this.plugin.evaluateCurrentVault();
		if (report.proNoticeNeeded && !isPro()) { proNotice(LARGE_HISTORY_PRO_LEAD); }

		const body = contentEl.createDiv({ cls: 'bsv-body' });
		renderSprintVelocityReport(body, report);
	}
}
