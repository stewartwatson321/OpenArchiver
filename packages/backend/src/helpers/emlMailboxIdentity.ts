import { normalizeEmailAddress } from './emailAddress';

/**
 * The mailbox an EML zip import is archived under, from the zip's display name.
 *
 * Same rule as the PST importer: when the name, without its .zip extension, is already an email
 * address — the file is named after the mailbox it came from ("jessicab@example.com.zip") — that
 * address is the mailbox, so the imported history sits in the same mailbox as the mail synced from
 * the provider, and one mailbox-limited role covers both.
 *
 * Any other name gets exactly the synthetic "<name>@eml.local" mailbox it got before this rule
 * existed, character for character: the dedup gate keys on this value, so changing it for an
 * existing source would archive its whole zip a second time on the next run.
 */
export function emlMailboxIdentity(displayName: string): string {
	const withoutZip = displayName.trim().replace(/\.zip$/i, '');
	if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(withoutZip)) {
		return normalizeEmailAddress(withoutZip);
	}
	return `${displayName.replace(/ /g, '.').toLowerCase()}@eml.local`;
}
