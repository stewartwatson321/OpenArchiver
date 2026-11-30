import type { EmailObject } from '@open-archiver/types';
import { stripNullBytes } from './stripNullBytes';

/**
 * The Content-Type recorded for an attachment whose own header gives none. It is the standard
 * type for "bytes of unknown kind", so the attachment is archived and listed rather than lost.
 */
export const UNKNOWN_CONTENT_TYPE = 'application/octet-stream';

/**
 * Returns the value when it is a string, otherwise an empty string.
 *
 * The connectors copy fields straight from mailparser, whose TypeScript types say "string" but
 * whose values sometimes are not. One real case: an attachment header written as
 * `Content-Type: ; name="uploads"` (empty type, as some web upload forms send it) reaches us
 * with contentType === false. Calling .replace on that threw, so the whole email failed.
 */
const textOf = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * Strips NUL characters from every text field of an email before any of them is written, and
 * turns any field that is not text into an empty string (or, for an attachment's Content-Type,
 * application/octet-stream).
 *
 * Postgres rejects a NUL in any text column, and some old automated messages carry one at the
 * end of the Subject or a display name (#479). Edited in place rather than copied: the
 * journaling fan-out calls processEmail several times with one EmailObject, and the mailbox job
 * logs email.id after the call, so every reader should see the same values. The Message-ID
 * header is left alone here — it reaches the database only through boundMessageKey, which strips
 * it too — and the stored .eml keeps the original bytes either way.
 */
export function cleanEmailText(email: EmailObject): void {
	// No textOf here: an email without a usable id must fail loudly rather than be archived
	// under an empty key, where deduplication could mistake it for another message.
	email.id = stripNullBytes(email.id);
	email.subject = stripNullBytes(textOf(email.subject));
	if (email.threadId !== undefined) {
		email.threadId = stripNullBytes(textOf(email.threadId));
	}
	if (email.path !== undefined) {
		email.path = stripNullBytes(textOf(email.path));
	}
	if (email.tags) {
		email.tags = email.tags.map((tag) => stripNullBytes(textOf(tag)));
	}
	for (const list of [email.from, email.to, email.cc, email.bcc]) {
		for (const entry of list ?? []) {
			entry.name = stripNullBytes(textOf(entry.name));
			entry.address = stripNullBytes(textOf(entry.address));
		}
	}
	for (const attachment of email.attachments ?? []) {
		attachment.filename = stripNullBytes(textOf(attachment.filename));
		attachment.contentType =
			stripNullBytes(textOf(attachment.contentType)).trim() || UNKNOWN_CONTENT_TYPE;
	}
}
