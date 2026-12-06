import type { CaslPolicy } from '@open-archiver/types';

/**
 * What the signed-in user may use, worked out from their role's policies so the interface can
 * hide what they cannot reach. This only decides what is SHOWN: every request is still checked
 * by the backend, so a wrong answer here can hide a working page or show a refused one, never
 * grant access.
 *
 * Conditions are ignored on purpose: a rule limited to one mailbox still means the user can
 * search, just not everything.
 */
export interface Capabilities {
	superAdmin: boolean;
	dashboard: boolean;
	ingestion: boolean;
	archive: boolean;
	search: boolean;
	users: boolean;
	roles: boolean;
	settings: boolean;
	deleteArchive: boolean;
}

const asList = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function ruleCovers(rule: CaslPolicy, action: string, subject: string): boolean {
	const actions = asList(rule.action as string | string[]);
	const subjects = asList(rule.subject as string | string[]);
	return (
		(actions.includes(action) || actions.includes('manage')) &&
		(subjects.includes(subject) || subjects.includes('all'))
	);
}

export function can(policies: CaslPolicy[], action: string, subject: string): boolean {
	// An unconditional deny for this action and subject wins over any allow.
	if (policies.some((p) => p.inverted && !p.conditions && ruleCovers(p, action, subject))) {
		return false;
	}
	return policies.some((p) => !p.inverted && ruleCovers(p, action, subject));
}

export function capabilitiesFor(policies: CaslPolicy[] | null | undefined): Capabilities {
	const p = policies ?? [];
	return {
		superAdmin: can(p, 'manage', 'all'),
		dashboard: can(p, 'read', 'dashboard'),
		ingestion: can(p, 'read', 'ingestion'),
		archive: can(p, 'read', 'archive'),
		search: can(p, 'search', 'archive'),
		users: can(p, 'read', 'users'),
		roles: can(p, 'read', 'roles'),
		settings: can(p, 'manage', 'settings'),
		deleteArchive: can(p, 'delete', 'archive'),
	};
}

/** Where to send a user who lands on a page they cannot use. */
export function homeFor(c: Capabilities): string {
	if (c.dashboard) return '/dashboard';
	if (c.search) return '/dashboard/search';
	if (c.archive) return '/dashboard/archived-emails';
	return '/dashboard/settings/account';
}
