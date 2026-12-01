/**
 * Reads INDEXING_ATTACHMENT_CONTENT. Attachment text is indexed unless the value is one of
 * false / 0 / no / off (any case, surrounding spaces ignored). Unset or anything else keeps the
 * default, so a typo can only leave indexing on, never switch it off by accident.
 */
export function attachmentContentIndexingEnabled(value: string | undefined): boolean {
	if (value === undefined) return true;
	return !['false', '0', 'no', 'off'].includes(value.trim().toLowerCase());
}

/**
 * The attachment entries for a search document when attachment text is not indexed: each
 * attachment keeps its file name (so "Attachment name" search still works) with empty content.
 * No attachment is read from storage or sent to the text extractor.
 */
export function attachmentNamesOnly(
	list: ReadonlyArray<{ filename?: string | null }>
): { filename: string; content: string }[] {
	return list.map((attachment) => ({
		filename: attachment.filename || 'untitled',
		content: '',
	}));
}
