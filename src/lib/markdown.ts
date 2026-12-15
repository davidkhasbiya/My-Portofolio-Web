/**
 * Escapes raw HTML characters to prevent XSS before Markdown transformation.
 */
function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function isSafeUrl(url: string): boolean {
	const trimmed = url.trim();
	if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
		return !trimmed.startsWith('//');
	}
	try {
		const parsed = new URL(trimmed);
		return parsed.protocol === 'https:' || parsed.protocol === 'http:';
	} catch {
		return false;
	}
}

function renderInline(escapedText: string): string {
	let out = escapedText;

	// Inline code
	out = out.replace(/`([^`]+)`/g, '<code>$1</code>');

	// Bold
	out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

	// Italic
	out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

	// Links [label](url)
	out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_match, label: string, rawUrl: string) => {
		const unescapedUrl = rawUrl.replace(/&amp;/g, '&');
		if (!isSafeUrl(unescapedUrl)) {
			return label;
		}
		const isExternal = unescapedUrl.startsWith('http://') || unescapedUrl.startsWith('https://');
		const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
		return `<a href="${escapeHtml(unescapedUrl)}"${attrs}>${label}</a>`;
	});

	return out;
}

/**
 * Renders Markdown to sanitized HTML without allowing raw HTML execution.
 */
export function renderSafeMarkdown(markdown: string): string {
	const lines = markdown.replace(/\r\n/g, '\n').split('\n');
	const html: string[] = [];
	let inCodeBlock = false;
	let codeLines: string[] = [];
	let inList = false;

	const closeList = () => {
		if (inList) {
			html.push('</ul>');
			inList = false;
		}
	};

	for (const line of lines) {
		if (line.trim().startsWith('```')) {
			closeList();
			if (inCodeBlock) {
				html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
				codeLines = [];
				inCodeBlock = false;
			} else {
				inCodeBlock = true;
			}
			continue;
		}

		if (inCodeBlock) {
			codeLines.push(line);
			continue;
		}

		const trimmed = line.trim();
		if (!trimmed) {
			closeList();
			continue;
		}

		if (trimmed.startsWith('### ')) {
			closeList();
			html.push(`<h3>${renderInline(escapeHtml(trimmed.slice(4)))}</h3>`);
			continue;
		}
		if (trimmed.startsWith('## ')) {
			closeList();
			html.push(`<h2>${renderInline(escapeHtml(trimmed.slice(3)))}</h2>`);
			continue;
		}
		if (trimmed.startsWith('# ')) {
			closeList();
			html.push(`<h1>${renderInline(escapeHtml(trimmed.slice(2)))}</h1>`);
			continue;
		}
		if (trimmed.startsWith('&gt; ') || trimmed.startsWith('> ')) {
			closeList();
			const quoteText = trimmed.startsWith('> ') ? trimmed.slice(2) : trimmed.slice(5);
			html.push(`<blockquote><p>${renderInline(escapeHtml(quoteText))}</p></blockquote>`);
			continue;
		}
		if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
			if (!inList) {
				html.push('<ul>');
				inList = true;
			}
			html.push(`<li>${renderInline(escapeHtml(trimmed.slice(2)))}</li>`);
			continue;
		}

		closeList();
		html.push(`<p>${renderInline(escapeHtml(trimmed))}</p>`);
	}

	closeList();
	if (inCodeBlock && codeLines.length > 0) {
		html.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
	}

	return html.join('\n');
}
