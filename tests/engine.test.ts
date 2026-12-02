import { describe, expect, it } from 'vitest';
import {
	buildSprintVelocityReport,
	computeCycleTimeDays,
	FREE_MAX_SPRINTS,
	FREE_MAX_TASKS,
	parseBaseSprintConfig,
	parseIsoDateUtc,
	percentile,
	shiftIsoDate,
	type SprintTaskNote,
} from '../src/engine';

describe('bases-sprint-velocity engine', () => {
	it('parses valid ISO dates and rejects invalid calendar dates', () => {
		expect(parseIsoDateUtc('2026-12-02')).not.toBeNull();
		expect(parseIsoDateUtc('2026-02-30')).toBeNull();
		expect(parseIsoDateUtc('bad')).toBeNull();
	});

	it('shifts ISO dates across month boundaries', () => {
		expect(shiftIsoDate('2026-11-30', 2)).toBe('2026-12-02');
		expect(shiftIsoDate('2026-12-01', -1)).toBe('2026-11-30');
	});

	it('computes non-negative cycle time in calendar days', () => {
		expect(computeCycleTimeDays('2026-11-20', '2026-11-24')).toBe(4);
		expect(computeCycleTimeDays('2026-11-24', '2026-11-24')).toBe(0);
		expect(computeCycleTimeDays('2026-11-25', '2026-11-20')).toBe(0);
		expect(computeCycleTimeDays(null, '2026-11-24')).toBeNull();
	});

	it('calculates p50 and p85 percentiles accurately', () => {
		expect(percentile([], 50)).toBe(0);
		expect(percentile([1, 2, 3, 4, 10], 50)).toBe(3);
		expect(percentile([1, 2, 3, 4, 10], 85)).toBe(10);
	});

	it('parses .base YAML filters and sprint schema keys', () => {
		const yaml = [
			'name: Platform Board',
			'sprint_days: 10',
			'sprint_property: iteration',
			'points_property: story_points',
			'filters:',
			'  - file.inFolder("Tasks/Platform")',
			'  - file.hasTag("#sprint")',
		].join('\n');
		const cfg = parseBaseSprintConfig(yaml);
		expect(cfg.viewName).toBe('Platform Board');
		expect(cfg.scopeFolder).toBe('Tasks/Platform');
		expect(cfg.scopeTag).toBe('sprint');
		expect(cfg.sprintLengthDays).toBe(10);
		expect(cfg.sprintProperty).toBe('iteration');
		expect(cfg.pointsProperty).toBe('story_points');
	});

	it('computes active sprint burndown, velocity, and average cycle time', () => {
		const notes: SprintTaskNote[] = [
			{
				path: 'Tasks/T1.md',
				title: 'Auth',
				properties: {
					sprint: 'Sprint-01',
					status: 'done',
					points: 5,
					started_date: '2026-11-20',
					completed_date: '2026-11-22',
				},
			},
			{
				path: 'Tasks/T2.md',
				title: 'Billing',
				properties: {
					sprint: 'Sprint-01',
					status: 'done',
					points: 3,
					started_date: '2026-11-21',
					completed_date: '2026-11-23',
				},
			},
			{
				path: 'Tasks/T3.md',
				title: 'Export',
				properties: {
					sprint: 'Sprint-01',
					status: 'in-progress',
					points: 2,
					started_date: '2026-11-22',
				},
			},
		];
		const report = buildSprintVelocityReport({
			notes,
			sprintStartDateIso: '2026-11-20',
			sprintLengthDays: 5,
		});
		expect(report.activeSprintName).toBe('Sprint-01');
		expect(report.committedPoints).toBe(10);
		expect(report.completedPoints).toBe(8);
		expect(report.remainingPoints).toBe(2);
		expect(report.completionPercent).toBe(80);
		expect(report.rollingVelocity).toBe(8);
		expect(report.avgCycleTimeDays).toBe(2);
		expect(report.burndown.length).toBe(5);
		expect(report.burndown[2]?.actualRemaining).toBe(5);
		expect(report.burndown[3]?.actualRemaining).toBe(2);
	});

	it('sorts sprints naturally so Sprint-10 comes after Sprint-2', () => {
		const notes: SprintTaskNote[] = [
			{ path: 'Tasks/A.md', title: 'A', properties: { sprint: 'Sprint-10', status: 'done', points: 8 } },
			{ path: 'Tasks/B.md', title: 'B', properties: { sprint: 'Sprint-2', status: 'done', points: 5 } },
		];
		const report = buildSprintVelocityReport({ notes });
		expect(report.sprints.map((s) => s.sprint)).toEqual(['Sprint-2', 'Sprint-10']);
		expect(report.activeSprintName).toBe('Sprint-10');
	});

	it('filters tasks by scopeFolder and scopeTag', () => {
		const notes: SprintTaskNote[] = [
			{
				path: 'Tasks/Ok.md',
				title: 'Ok',
				folder: 'Tasks',
				tags: ['#agile'],
				properties: { sprint: 'S1', status: 'done', points: 5 },
			},
			{
				path: 'Archive/Skip.md',
				title: 'Skip',
				folder: 'Archive',
				tags: ['agile'],
				properties: { sprint: 'S1', status: 'done', points: 13 },
			},
		];
		const report = buildSprintVelocityReport({ notes, scopeFolder: 'Tasks', scopeTag: 'agile' });
		expect(report.totalTasks).toBe(1);
		expect(report.completedPoints).toBe(5);
	});

	it('supports custom sprint, points, and done status properties', () => {
		const notes: SprintTaskNote[] = [
			{
				path: 'Tasks/X.md',
				title: 'X',
				properties: { iteration: 'W48', story_points: 6, state: 'merged' },
			},
		];
		const report = buildSprintVelocityReport({
			notes,
			sprintProperty: 'iteration',
			pointsProperty: 'story_points',
			statusProperty: 'state',
			doneStatuses: ['merged'],
		});
		expect(report.activeSprintName).toBe('W48');
		expect(report.completedPoints).toBe(6);
	});

	it('enforces Free sprint cap at 3 sprints and hides Pro retrospective and CSV', () => {
		const notes: SprintTaskNote[] = ['S1', 'S2', 'S3', 'S4'].map((sp, i) => ({
			path: `Tasks/T${i}.md`,
			title: `Task ${i}`,
			properties: { sprint: sp, status: 'done', points: 5 },
		}));
		const report = buildSprintVelocityReport({ notes, isPro: false });
		expect(report.sprintCount).toBe(FREE_MAX_SPRINTS);
		expect(report.sprints.map((s) => s.sprint)).toEqual(['S2', 'S3', 'S4']);
		expect(report.truncated).toBe(true);
		expect(report.proNoticeNeeded).toBe(true);
		expect(report.retrospective).toBeNull();
		expect(report.csvContent).toBe('');
	});

	it('enforces Free task cap at 150 tasks', () => {
		const notes: SprintTaskNote[] = Array.from({ length: FREE_MAX_TASKS + 10 }, (_, i) => ({
			path: `Tasks/T${i}.md`,
			title: `T${i}`,
			properties: { sprint: 'S1', status: 'done', points: 1 },
		}));
		const report = buildSprintVelocityReport({ notes, isPro: false });
		expect(report.totalTasks).toBe(FREE_MAX_TASKS);
		expect(report.truncated).toBe(true);
	});

	it('generates Pro retrospective pack, forecast capacity, blocked list, and RFC-4180 CSV', () => {
		const notes: SprintTaskNote[] = [
			{
				path: 'Tasks/A.md',
				title: 'Cache, "Redis"',
				properties: {
					sprint: 'Sprint-1',
					status: 'done',
					points: 10,
					assignee: 'Ada',
					started_date: '2026-11-01',
					completed_date: '2026-11-03',
				},
			},
			{
				path: 'Tasks/B.md',
				title: 'Search index',
				properties: {
					sprint: 'Sprint-2',
					status: 'done',
					points: 12,
					assignee: 'Ben',
					started_date: '2026-11-15',
					completed_date: '2026-11-20',
				},
			},
			{
				path: 'Tasks/C.md',
				title: 'Payments webhook',
				properties: {
					sprint: 'Sprint-2',
					status: 'blocked',
					points: 4,
					blocked: true,
				},
			},
		];
		const report = buildSprintVelocityReport({ notes, sprintLengthDays: 7, isPro: true });
		expect(report.retrospective).not.toBeNull();
		expect(report.retrospective?.forecastNextSprintPoints).toBe(11);
		expect(report.retrospective?.p50CycleTimeDays).toBe(2);
		expect(report.retrospective?.p85CycleTimeDays).toBe(5);
		expect(report.retrospective?.blockedTasks).toEqual(['Payments webhook']);
		expect(report.csvContent).toContain('"Cache, ""Redis"""');
		expect(report.retroMarkdown).toContain('# Sprint retrospective (Sprint-2)');
	});

	it('handles empty vault cleanly without NaN values', () => {
		const report = buildSprintVelocityReport({ notes: [] });
		expect(report.activeSprintName).toBe('');
		expect(report.completionPercent).toBe(0);
		expect(report.rollingVelocity).toBe(0);
		expect(report.burndown).toEqual([]);
	});

	it('ignores notes without a sprint property', () => {
		const notes: SprintTaskNote[] = [
			{ path: 'Notes/Random.md', title: 'Random', properties: { status: 'done', points: 5 } },
		];
		const report = buildSprintVelocityReport({ notes });
		expect(report.totalTasks).toBe(0);
	});

	it('renders readable Markdown report with velocity history table', () => {
		const report = buildSprintVelocityReport({
			notes: [{ path: 'Tasks/A.md', title: 'A', properties: { sprint: 'S1', status: 'done', points: 8 } }],
			viewName: 'Q4 Velocity',
		});
		expect(report.markdownReport).toContain('# Q4 Velocity');
		expect(report.markdownReport).toContain('| S1 | 8 | 8 | 0 | 100% | 0d |');
	});
});
