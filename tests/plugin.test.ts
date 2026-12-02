import { describe, expect, it, vi } from 'vitest';
import { App, type PluginManifest } from 'obsidian';
import BasesSprintVelocityPlugin from '../src/main';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/settings';
import { ONE_TIME_SPONSOR_URL, MONTHLY_SPONSOR_URL, PRO_UI } from '../src/pro';
import { renderSprintVelocityReport } from '../src/modal';
import { buildSprintVelocityReport } from '../src/engine';

const MANIFEST: PluginManifest = {
	id: 'bases-sprint-velocity',
	name: 'Bases Sprint Velocity',
	version: '1.0.0',
	minAppVersion: '1.13.4',
	description: 'Agile sprint burndown and story-point velocity tracker',
	author: 'Michael Lip',
	isDesktopOnly: false,
};

describe('bases-sprint-velocity plugin lifecycle and UI', () => {
	it('normalizes settings within valid bounds', () => {
		const norm = normalizeSettings({
			sprintLengthDays: 99,
			scopeFolder: '  Tasks  ',
		});
		expect(norm.sprintLengthDays).toBe(30);
		expect(norm.scopeFolder).toBe('Tasks');
		expect(norm.exportFolder).toBe(DEFAULT_SETTINGS.exportFolder);
	});

	it('exposes native GitHub Sponsors tier URLs and Tier 2 pricing copy', () => {
		expect(ONE_TIME_SPONSOR_URL).toBe(
			'https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690565',
		);
		expect(MONTHLY_SPONSOR_URL).toBe(
			'https://github.com/sponsors/theluckystrike/sponsorships?tier_id=690564',
		);
		expect(PRO_UI.priceText).toContain('$29 once (Tier 2, next $49, final $79) or $9 a month');
	});

	it('loads and unloads cleanly with commands and code block processor registered', async () => {
		const app = new App();
		const plugin = new BasesSprintVelocityPlugin(app, MANIFEST);
		const cmdSpy = vi.spyOn(plugin, 'addCommand');
		const cbSpy = vi.spyOn(plugin, 'registerMarkdownCodeBlockProcessor');
		await plugin.onload();
		expect(cmdSpy).toHaveBeenCalled();
		expect(cbSpy).toHaveBeenCalledWith('bases-sprint-velocity', expect.any(Function));
		plugin.onunload();
		expect(plugin.pro).toBeNull();
	});

	it('renders KPI cards, burndown bars, sprint rows, and Pro retro into the DOM', () => {
		const report = buildSprintVelocityReport({
			notes: [
				{
					path: 'Tasks/T1.md',
					title: 'Auth',
					properties: {
						sprint: 'Sprint-12',
						status: 'done',
						points: 5,
						started_date: '2026-11-25',
						completed_date: '2026-11-27',
					},
				},
			],
			sprintLengthDays: 7,
			isPro: true,
		});
		const host = document.createElement('div');
		renderSprintVelocityReport(host, report);
		expect(host.querySelectorAll('.bsv-kpi-card').length).toBe(4);
		expect(host.querySelectorAll('.bsv-burn-row').length).toBe(7);
		expect(host.querySelectorAll('.bsv-sprint-row').length).toBe(1);
		expect(host.querySelector('.bsv-retro-summary')).not.toBeNull();
	});

	it('renders empty state notice when no sprint tasks exist', () => {
		const report = buildSprintVelocityReport({ notes: [] });
		const host = document.createElement('div');
		renderSprintVelocityReport(host, report);
		expect(host.querySelector('.bsv-empty')).not.toBeNull();
	});
});
