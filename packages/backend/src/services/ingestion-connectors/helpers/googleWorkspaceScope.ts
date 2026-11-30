/**
 * Optional limits on what a Google Workspace source archives.
 *
 * Read from the environment on every call (not once at import), so a changed `.env` takes effect at
 * the next sync after a restart, and so tests can set them directly.
 *
 *   GOOGLE_WORKSPACE_INCLUDE_GROUPS  Comma-separated group addresses. Only members of these groups
 *                                    (including members of nested groups) are archived. Needs the
 *                                    extra domain-wide delegation scope
 *                                    https://www.googleapis.com/auth/admin.directory.group.member.readonly
 *   GOOGLE_WORKSPACE_INCLUDE_USERS   Comma-separated user addresses that are archived as well.
 *   GOOGLE_WORKSPACE_IMPORT_AFTER    A date (YYYY-MM-DD, read as midnight UTC) or a full ISO 8601
 *                                    date-time. A mailbox's first import, and any full re-list after
 *                                    the Gmail history window has expired, only fetches messages
 *                                    received after this moment.
 *
 * With none of them set, behaviour is unchanged: every active user, the whole mailbox.
 *
 * Invalid values are an error, never "no filter": a mistyped date must not turn into a full-history
 * import, and a mistyped group must not turn into "archive everybody".
 */

const EMAIL = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export interface GoogleWorkspaceScope {
	/** Lower-cased group addresses whose members are archived. Empty = no group filter. */
	includeGroups: string[];
	/** Lower-cased user addresses archived regardless of groups. Empty = none. */
	includeUsers: string[];
	/** Messages received at or before this moment are skipped on a full list. Undefined = none. */
	importAfter?: Date;
}

const parseAddressList = (name: string, raw: string | undefined): string[] => {
	if (!raw || !raw.trim()) return [];
	const values = raw
		.split(',')
		.map((value) => value.trim().toLowerCase())
		.filter(Boolean);
	const invalid = values.filter((value) => !EMAIL.test(value));
	if (invalid.length) {
		throw new Error(
			`${name} contains values that are not email addresses: ${invalid.join(', ')}`
		);
	}
	return [...new Set(values)];
};

const parseImportAfter = (raw: string | undefined): Date | undefined => {
	if (!raw || !raw.trim()) return undefined;
	const value = raw.trim();
	const parsed = new Date(DATE_ONLY.test(value) ? `${value}T00:00:00Z` : value);
	if (Number.isNaN(parsed.getTime())) {
		throw new Error(
			`GOOGLE_WORKSPACE_IMPORT_AFTER is not a valid date: "${value}" (use YYYY-MM-DD or ISO 8601)`
		);
	}
	// A plain YYYY-MM-DD that rolls over (2026-02-30 becomes 2 March) is a typo, not a date.
	if (DATE_ONLY.test(value) && parsed.toISOString().slice(0, 10) !== value) {
		throw new Error(`GOOGLE_WORKSPACE_IMPORT_AFTER is not a real calendar date: "${value}"`);
	}
	return parsed;
};

export const getGoogleWorkspaceScope = (
	env: NodeJS.ProcessEnv = process.env
): GoogleWorkspaceScope => ({
	includeGroups: parseAddressList(
		'GOOGLE_WORKSPACE_INCLUDE_GROUPS',
		env.GOOGLE_WORKSPACE_INCLUDE_GROUPS
	),
	includeUsers: parseAddressList(
		'GOOGLE_WORKSPACE_INCLUDE_USERS',
		env.GOOGLE_WORKSPACE_INCLUDE_USERS
	),
	importAfter: parseImportAfter(env.GOOGLE_WORKSPACE_IMPORT_AFTER),
});

/** True when any user limit is set, so the user listing must be filtered. */
export const hasUserFilter = (scope: GoogleWorkspaceScope): boolean =>
	scope.includeGroups.length > 0 || scope.includeUsers.length > 0;

/**
 * The Gmail search term for `importAfter`, or undefined. Uses epoch seconds rather than a calendar
 * date because Gmail reads `after:YYYY/MM/DD` in Pacific time; `after:<seconds>` is exact.
 */
export const gmailImportQuery = (scope: GoogleWorkspaceScope): string | undefined =>
	scope.importAfter ? `after:${Math.floor(scope.importAfter.getTime() / 1000)}` : undefined;
