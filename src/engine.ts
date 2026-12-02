export const FREE_MAX_SPRINTS = 3;
export const FREE_MAX_TASKS = 150;
export const PRO_MAX_SPRINTS = 52;
export const PRO_MAX_TASKS = 5000;

export interface SprintTaskNote {
	path: string;
	title: string;
	folder?: string;
	tags?: string[];
	properties?: Record<string, unknown>;
}

export interface BaseSprintConfig {
	viewName: string;
	scopeFolder: string;
	scopeTag: string;
	sprintProperty: string;
	pointsProperty: string;
	statusProperty: string;
	doneStatuses: string[];
	sprintLengthDays: number;
}

export interface NormalizedSprintTask {
	path: string;
	title: string;
	sprint: string;
	status: string;
	isDone: boolean;
	points: number;
	assignee: string;
	startedDate: string | null;
	completedDate: string | null;
	cycleTimeDays: number | null;
	blocked: boolean;
}

export interface BurndownPoint {
	dayIndex: number;
	date: string;
	idealRemaining: number;
	actualRemaining: number;
	completedOnDay: number;
}

export interface SprintSummary {
	sprint: string;
	taskCount: number;
	doneCount: number;
	blockedCount: number;
	committedPoints: number;
	completedPoints: number;
	carryoverPoints: number;
	predictabilityPercent: number;
	avgCycleTimeDays: number;
}

export interface SprintRetrospectivePack {
	activeSprint: string;
	forecastNextSprintPoints: number;
	p50CycleTimeDays: number;
	p85CycleTimeDays: number;
	carryoverRatioPercent: number;
	blockedTasks: string[];
	highlights: string[];
}

export interface SprintVelocityInput {
	notes: SprintTaskNote[];
	activeSprint?: string;
	sprintStartDateIso?: string;
	sprintLengthDays?: number;
	sprintProperty?: string;
	pointsProperty?: string;
	statusProperty?: string;
	doneStatuses?: string[];
	scopeFolder?: string;
	scopeTag?: string;
	viewName?: string;
	isPro?: boolean;
}

export interface SprintVelocityReport {
	viewName: string;
	activeSprintName: string;
	sprintLengthDays: number;
	totalTasks: number;
	sprintCount: number;
	committedPoints: number;
	completedPoints: number;
	remainingPoints: number;
	completionPercent: number;
	rollingVelocity: number;
	avgCycleTimeDays: number;
	blockedCount: number;
	burndown: BurndownPoint[];
	sprints: SprintSummary[];
	retrospective: SprintRetrospectivePack | null;
	truncated: boolean;
	proNoticeNeeded: boolean;
	markdownReport: string;
	csvContent: string;
	retroMarkdown: string;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseIsoDateUtc(iso: string): Date | null {
	const m = ISO_DATE_RE.exec(iso.trim());
	if (!m) return null;
	const y = Number(m[1]);
	const mo = Number(m[2]);
	const da = Number(m[3]);
	const d = new Date(Date.UTC(y, mo - 1, da));
	if (d.getUTCFullYear() !== y || d.getUTCMonth() !== mo - 1 || d.getUTCDate() !== da) {
		return null;
	}
	return d;
}

export function formatIsoDateUtc(d: Date): string {
	const y = String(d.getUTCFullYear()).padStart(4, '0');
	const m = String(d.getUTCMonth() + 1).padStart(2, '0');
	const day = String(d.getUTCDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
	const d = parseIsoDateUtc(iso);
	if (!d) return iso;
	d.setUTCDate(d.getUTCDate() + deltaDays);
	return formatIsoDateUtc(d);
}

export function computeCycleTimeDays(startedDateIso: string | null, completedDateIso: string | null): number | null {
	if (!startedDateIso || !completedDateIso) return null;
	const s = parseIsoDateUtc(startedDateIso);
	const c = parseIsoDateUtc(completedDateIso);
	if (!s || !c) return null;
	const diffDays = Math.round((c.getTime() - s.getTime()) / 86_400_000);
	return Math.max(0, diffDays);
}

export function percentile(values: number[], p: number): number {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
	return Math.round((sorted[idx] ?? 0) * 10) / 10;
}

export function parseBaseSprintConfig(yaml: string): BaseSprintConfig {
	const cfg: BaseSprintConfig = {
		viewName: 'Sprint velocity',
		scopeFolder: '',
		scopeTag: '',
		sprintProperty: 'sprint',
		pointsProperty: 'points',
		statusProperty: 'status',
		doneStatuses: ['done', 'completed', 'closed', 'shipped'],
		sprintLengthDays: 14,
	};

	for (const rawLine of yaml.split(/\r?\n/)) {
		const line = rawLine.trim();
		if (!line || line.startsWith('#')) continue;

		const nameMatch = /^name\s*:\s*["']?([^"'\n]+)["']?$/i.exec(line);
		if (nameMatch?.[1]) cfg.viewName = nameMatch[1].trim();

		const folderMatch = /file\.inFolder\(\s*["']([^"']+)["']\s*\)/.exec(line);
		if (folderMatch?.[1]) cfg.scopeFolder = folderMatch[1].trim();

		const tagMatch = /file\.hasTag\(\s*["']#?([^"']+)["']\s*\)/.exec(line);
		if (tagMatch?.[1]) cfg.scopeTag = tagMatch[1].trim().toLowerCase();

		const lenMatch = /^sprint_days\s*:\s*(\d+)$/i.exec(line);
		if (lenMatch?.[1]) cfg.sprintLengthDays = Math.max(5, Math.min(30, Number(lenMatch[1])));

		const sprintProp = /^sprint_property\s*:\s*([a-z0-9_-]+)$/i.exec(line);
		if (sprintProp?.[1]) cfg.sprintProperty = sprintProp[1].trim();

		const ptsProp = /^points_property\s*:\s*([a-z0-9_-]+)$/i.exec(line);
		if (ptsProp?.[1]) cfg.pointsProperty = ptsProp[1].trim();
	}

	return cfg;
}

function normalizeTag(tag: string): string {
	return tag.trim().replace(/^#/, '').toLowerCase();
}

function escapeCsvCell(val: string | number | boolean): string {
	const s = String(val);
	if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
	return s;
}

function pickIsoDate(props: Record<string, unknown> | undefined, keys: string[]): string | null {
	if (!props) return null;
	for (const k of keys) {
		const v = props[k];
		if (typeof v === 'string' && parseIsoDateUtc(v.trim().slice(0, 10))) {
			return v.trim().slice(0, 10);
		}
	}
	return null;
}

function naturalSprintCompare(a: string, b: string): number {
	return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
}

function round1(val: number): number {
	return Math.round(val * 10) / 10;
}

function buildMarkdownReport(report: Omit<SprintVelocityReport, 'markdownReport' | 'csvContent' | 'retroMarkdown'>): string {
	const lines: string[] = [
		`# ${report.viewName}`,
		'',
		`Active sprint: ${report.activeSprintName || 'None'}`,
		'',
		'| Metric | Value |',
		'| --- | --- |',
		`| Committed points | ${report.committedPoints} |`,
		`| Completed points | ${report.completedPoints} (${report.completionPercent}%) |`,
		`| Rolling velocity | ${report.rollingVelocity} pts/sprint |`,
		`| Average cycle time | ${report.avgCycleTimeDays} days |`,
		'',
		'## Sprint velocity history',
		'',
		'| Sprint | Committed | Completed | Carryover | Predictability | Avg cycle time |',
		'| --- | ---: | ---: | ---: | ---: | ---: |',
	];
	for (const s of report.sprints) {
		lines.push(
			`| ${s.sprint} | ${s.committedPoints} | ${s.completedPoints} | ${s.carryoverPoints} | ${s.predictabilityPercent}% | ${s.avgCycleTimeDays}d |`,
		);
	}
	return lines.join('\n');
}

function buildMultiSprintCsv(tasks: NormalizedSprintTask[]): string {
	const header = [
		'sprint',
		'title',
		'status',
		'done',
		'points',
		'assignee',
		'started_date',
		'completed_date',
		'cycle_time_days',
		'blocked',
	].join(',');
	const rows = tasks.map((t) =>
		[
			t.sprint,
			t.title,
			t.status,
			t.isDone,
			t.points,
			t.assignee,
			t.startedDate ?? '',
			t.completedDate ?? '',
			t.cycleTimeDays ?? '',
			t.blocked,
		]
			.map(escapeCsvCell)
			.join(','),
	);
	return [header, ...rows].join('\n');
}

function buildRetroMarkdown(retro: SprintRetrospectivePack): string {
	const lines: string[] = [
		`# Sprint retrospective (${retro.activeSprint})`,
		'',
		'| Metric | Value |',
		'| --- | --- |',
		`| Forecast next-sprint capacity | ${retro.forecastNextSprintPoints} pts |`,
		`| Cycle time p50 / p85 | ${retro.p50CycleTimeDays}d / ${retro.p85CycleTimeDays}d |`,
		`| Carryover ratio | ${retro.carryoverRatioPercent}% |`,
		'',
		'## Highlights',
		'',
		...retro.highlights.map((h) => `- ${h}`),
	];
	if (retro.blockedTasks.length > 0) {
		lines.push('', '## Blocked items', '', ...retro.blockedTasks.map((b) => `- ${b}`));
	}
	return lines.join('\n');
}

export function buildSprintVelocityReport(input: SprintVelocityInput): SprintVelocityReport {
	const isPro = Boolean(input.isPro);
	const viewName = input.viewName?.trim() || 'Sprint velocity';
	const sprintLengthDays = Math.max(5, Math.min(30, Math.round(input.sprintLengthDays ?? 14)));
	const sprintProperty = input.sprintProperty?.trim() || 'sprint';
	const pointsProperty = input.pointsProperty?.trim() || 'points';
	const statusProperty = input.statusProperty?.trim() || 'status';
	const doneSet = new Set(
		(input.doneStatuses ?? ['done', 'completed', 'closed', 'shipped']).map((s) => s.trim().toLowerCase()),
	);
	const scopeFolder = (input.scopeFolder ?? '').trim().replace(/^\/|\/$/g, '');
	const scopeTag = normalizeTag(input.scopeTag ?? '');

	const maxSprints = isPro ? PRO_MAX_SPRINTS : FREE_MAX_SPRINTS;
	const maxTasks = isPro ? PRO_MAX_TASKS : FREE_MAX_TASKS;

	const parsedTasks: NormalizedSprintTask[] = [];
	for (const note of input.notes) {
		if (scopeFolder) {
			const folder = (note.folder ?? '').replace(/^\/|\/$/g, '');
			const ok =
				folder === scopeFolder ||
				folder.startsWith(`${scopeFolder}/`) ||
				note.path.startsWith(`${scopeFolder}/`);
			if (!ok) continue;
		}
		if (scopeTag) {
			const tags = (note.tags ?? []).map(normalizeTag);
			if (!tags.includes(scopeTag)) continue;
		}
		const props = note.properties ?? {};
		const rawSprint = props[sprintProperty];
		const sprint = typeof rawSprint === 'string' && rawSprint.trim() ? rawSprint.trim() : '';
		if (!sprint) continue;

		const rawStatus = props[statusProperty];
		const status = typeof rawStatus === 'string' && rawStatus.trim() ? rawStatus.trim() : 'todo';
		const isDone = doneSet.has(status.toLowerCase());
		const rawPts = Number(props[pointsProperty] ?? 0);
		const points = Number.isFinite(rawPts) && rawPts >= 0 ? round1(rawPts) : 0;
		const assignee = typeof props.assignee === 'string' && props.assignee.trim() ? props.assignee.trim() : 'Unassigned';
		const startedDate = pickIsoDate(props, ['started_date', 'started', 'start_date']);
		const completedDate = pickIsoDate(props, ['completed_date', 'completed', 'done_date']);
		const cycleTimeDays = isDone ? computeCycleTimeDays(startedDate, completedDate) : null;
		const blocked = props.blocked === true || status.toLowerCase() === 'blocked';

		parsedTasks.push({
			path: note.path,
			title: note.title,
			sprint,
			status,
			isDone,
			points,
			assignee,
			startedDate,
			completedDate,
			cycleTimeDays,
			blocked,
		});
	}

	const allSprintNames = [...new Set(parsedTasks.map((t) => t.sprint))].sort(naturalSprintCompare);
	let truncated = false;
	const keptSprintNames =
		allSprintNames.length > maxSprints ? allSprintNames.slice(allSprintNames.length - maxSprints) : allSprintNames;
	if (allSprintNames.length > maxSprints) truncated = true;

	const keptSprintSet = new Set(keptSprintNames);
	const tasksInKeptSprints = parsedTasks.filter((t) => keptSprintSet.has(t.sprint));
	const filteredTasks =
		tasksInKeptSprints.length > maxTasks ? tasksInKeptSprints.slice(0, maxTasks) : tasksInKeptSprints;
	if (tasksInKeptSprints.length > maxTasks) truncated = true;

	const sprints: SprintSummary[] = keptSprintNames.map((sprintName) => {
		const group = filteredTasks.filter((t) => t.sprint === sprintName);
		const committedPoints = round1(group.reduce((s, t) => s + t.points, 0));
		const completedPoints = round1(group.filter((t) => t.isDone).reduce((s, t) => s + t.points, 0));
		const carryoverPoints = round1(Math.max(0, committedPoints - completedPoints));
		const doneCount = group.filter((t) => t.isDone).length;
		const blockedCount = group.filter((t) => t.blocked).length;
		const cycles = group
			.map((t) => t.cycleTimeDays)
			.filter((d): d is number => d !== null);
		const avgCycleTimeDays =
			cycles.length > 0 ? round1(cycles.reduce((s, d) => s + d, 0) / cycles.length) : 0;
		const predictabilityPercent =
			committedPoints > 0 ? round1((completedPoints / committedPoints) * 100) : 0;
		return {
			sprint: sprintName,
			taskCount: group.length,
			doneCount,
			blockedCount,
			committedPoints,
			completedPoints,
			carryoverPoints,
			predictabilityPercent,
			avgCycleTimeDays,
		};
	});

	const activeSprintName =
		input.activeSprint && keptSprintSet.has(input.activeSprint)
			? input.activeSprint
			: keptSprintNames[keptSprintNames.length - 1] ?? '';

	const activeSummary = sprints.find((s) => s.sprint === activeSprintName);
	const committedPoints = activeSummary?.committedPoints ?? 0;
	const completedPoints = activeSummary?.completedPoints ?? 0;
	const remainingPoints = round1(Math.max(0, committedPoints - completedPoints));
	const completionPercent =
		committedPoints > 0 ? round1((completedPoints / committedPoints) * 100) : 0;
	const blockedCount = activeSummary?.blockedCount ?? 0;

	const rollingVelocity =
		sprints.length > 0
			? round1(sprints.reduce((s, sp) => s + sp.completedPoints, 0) / sprints.length)
			: 0;

	const allCycles = filteredTasks
		.map((t) => t.cycleTimeDays)
		.filter((d): d is number => d !== null);
	const avgCycleTimeDays =
		allCycles.length > 0 ? round1(allCycles.reduce((s, d) => s + d, 0) / allCycles.length) : 0;

	// Build daily burndown for active sprint.
	const activeTasks = filteredTasks.filter((t) => t.sprint === activeSprintName);
	const candidateDates = activeTasks
		.flatMap((t) => [t.startedDate, t.completedDate])
		.filter((d): d is string => Boolean(d))
		.sort();
	const startDateIso =
		input.sprintStartDateIso && parseIsoDateUtc(input.sprintStartDateIso)
			? input.sprintStartDateIso.trim()
			: candidateDates[0] ?? '2026-11-19';

	const burndown: BurndownPoint[] = [];
	if (activeSprintName) {
		let burned = 0;
		for (let day = 0; day < sprintLengthDays; day += 1) {
			const date = shiftIsoDate(startDateIso, day);
			const completedOnDay = round1(
				activeTasks
					.filter((t) => t.isDone && t.completedDate === date)
					.reduce((s, t) => s + t.points, 0),
			);
			burned = round1(burned + completedOnDay);
			const idealRemaining =
				sprintLengthDays > 1
					? round1(committedPoints * (1 - day / (sprintLengthDays - 1)))
					: 0;
			burndown.push({
				dayIndex: day + 1,
				date,
				idealRemaining: Math.max(0, idealRemaining),
				actualRemaining: round1(Math.max(0, committedPoints - burned)),
				completedOnDay,
			});
		}
	}

	let retrospective: SprintRetrospectivePack | null = null;
	if (isPro && activeSprintName) {
		const recentSprints = sprints.slice(-3);
		const forecastNextSprintPoints =
			recentSprints.length > 0
				? round1(recentSprints.reduce((s, sp) => s + sp.completedPoints, 0) / recentSprints.length)
				: 0;
		const p50CycleTimeDays = percentile(allCycles, 50);
		const p85CycleTimeDays = percentile(allCycles, 85);
		const carryoverRatioPercent =
			committedPoints > 0 ? round1((remainingPoints / committedPoints) * 100) : 0;
		const blockedTasks = activeTasks.filter((t) => t.blocked).map((t) => t.title);
		const highlights = [
			`Completed ${completedPoints} of ${committedPoints} committed points (${completionPercent}%).`,
			`Rolling velocity across ${sprints.length} sprint(s) is ${rollingVelocity} points.`,
			`Recommended next-sprint commitment is ${forecastNextSprintPoints} points.`,
		];
		retrospective = {
			activeSprint: activeSprintName,
			forecastNextSprintPoints,
			p50CycleTimeDays,
			p85CycleTimeDays,
			carryoverRatioPercent,
			blockedTasks,
			highlights,
		};
	}

	const base = {
		viewName,
		activeSprintName,
		sprintLengthDays,
		totalTasks: filteredTasks.length,
		sprintCount: sprints.length,
		committedPoints,
		completedPoints,
		remainingPoints,
		completionPercent,
		rollingVelocity,
		avgCycleTimeDays,
		blockedCount,
		burndown,
		sprints,
		retrospective,
		truncated,
		proNoticeNeeded: truncated && !isPro,
	};

	return {
		...base,
		markdownReport: buildMarkdownReport(base),
		csvContent: isPro ? buildMultiSprintCsv(filteredTasks) : '',
		retroMarkdown: isPro && retrospective ? buildRetroMarkdown(retrospective) : '',
	};
}
