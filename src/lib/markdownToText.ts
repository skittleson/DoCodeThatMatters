const SITE_URL = 'https://docodethatmatters.com';

function _absolutize(url: string): string {
  if (!url.startsWith('/')) return url;
  const last = url.split('/').pop() ?? '';
  // Static assets (have an extension) serve without trailing slash; pages with it
  if (/\.[a-z0-9]+$/i.test(last.split(/[?#]/)[0])) return SITE_URL + url;
  return SITE_URL + (url.endsWith('/') ? url : url + '/');
}

/**
 * Extract fenced code blocks (including fences indented inside list items)
 * and inline code spans into placeholders so prose regexes never touch code.
 */
function _extractCode(body: string): { text: string; fences: string[]; inlines: string[] } {
  const fences: string[] = [];
  const inlines: string[] = [];
  let text = body.replace(/^[ \t]*```[^\n]*\n[\s\S]*?\n[ \t]*```[ \t]*$/gm, (m) => {
    fences.push(m);
    return `\u0000F${fences.length - 1}\u0000`;
  });
  text = text.replace(/`[^`\n]+`/g, (m) => {
    inlines.push(m);
    return `\u0000I${inlines.length - 1}\u0000`;
  });
  return { text, fences, inlines };
}

type CodeMode = 'keep' | 'content' | 'remove';

function _restoreCode(
  text: string,
  code: { fences: string[]; inlines: string[] },
  fenceMode: CodeMode,
  inlineMode: CodeMode
): string {
  text = text.replace(/\u0000F(\d+)\u0000/g, (_m, i) => {
    const raw = code.fences[Number(i)];
    if (fenceMode === 'keep') return raw;
    if (fenceMode === 'remove') return '';
    return raw.replace(/^[ \t]*```[^\n]*\n/, '').replace(/\n[ \t]*```[ \t]*$/, '');
  });
  text = text.replace(/\u0000I(\d+)\u0000/g, (_m, i) => {
    const raw = code.inlines[Number(i)];
    if (inlineMode === 'keep') return raw;
    if (inlineMode === 'remove') return '';
    return raw.slice(1, -1);
  });
  return text;
}

/**
 * Strip raw HTML that leaks through from markdown sources: script/style/svg
 * blocks, comments, <a> unwrapped to "text (url)", <img> to "Image: alt (url)",
 * <br> to newline, remaining tags removed, common entities decoded.
 */
function _applyHtmlRules(text: string): string {
  text = text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  text = text.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, '');
  text = text.replace(/<!--[\s\S]*?-->/g, '');
  text = text.replace(/<img\b[^>]*?>/gi, (tag) => {
    const src = tag.match(/\bsrc="([^"]*)"/i)?.[1] ?? '';
    if (!src) return '';
    const alt = tag.match(/\balt="([^"]*)"/i)?.[1]?.trim() ?? '';
    const url = _absolutize(src);
    return alt ? `Image: ${alt} (${url})` : `Image: ${url}`;
  });
  text = text.replace(/<a\b[^>]*?href="([^"]*)"[^>]*?>([\s\S]*?)<\/a>/gi, (_m, href, inner) => {
    const t = inner.replace(/<[^>]+>/g, '').trim();
    const url = _absolutize(href);
    return t ? `${t} (${url})` : url;
  });
  text = text.replace(/<br\s*\/?>/gi, '\n');
  text = text.replace(/<[^>\n]+>/g, '');
  text = text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
  return text;
}

function _applyProseRules(text: string, keepHeadings = false): string {
  text = _applyHtmlRules(text);

  // Convert images ![alt](url "title") -> Image: alt (url), before link rule.
  // Fall back to the filename when alt text is empty.
  text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, alt, url) => {
    const label = alt.trim() || url.split('/').pop() || url;
    return `Image: ${label} (${_absolutize(url)})`;
  });

  // Convert markdown links [text](url) -> text (url), absolutizing internal links
  text = text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_m, t, u) => `${t} (${_absolutize(u)})`);

  // Headings: kept for LLM readers, stripped for TTS/plain
  if (!keepHeadings) {
    text = text.replace(/^#{1,6}\s+/gm, '');
  }

  // Convert bold/italic (**text**, *text*, __text__, _text_)
  text = text.replace(/(\*\*|__)(.*?)\1/g, '$2');
  text = text.replace(/(\*|_)(.*?)\1/g, '$2');

  // Convert list items (* item or - item) -> - item (normalize to dash)
  text = text.replace(/^[\*\-\+]\s+/gm, '- ');

  // Remove horizontal rules
  text = text.replace(/^[-*_]{3,}\s*$/gm, '');

  // Remove blockquote markers
  text = text.replace(/^>\s*/gm, '');

  // Collapse 3+ consecutive newlines to a single newline
  text = text.replace(/\n{3,}/g, '\n');

  return text;
}

/**
 * Converts a markdown string to plain text (RSS enclosure length).
 * - Fenced code blocks and inline code: removed entirely
 * - Raw HTML: stripped; links/images flattened to text (url)
 */
export function markdownToText(body: string): string {
  const code = _extractCode(body);
  let text = _applyProseRules(code.text);
  text = _restoreCode(text, code, 'remove', 'remove');
  return text.trim();
}

/**
 * Converts a markdown string to TTS-optimised plain text for audio generation.
 * - Fenced code blocks: removed entirely (robot shouldn't read raw code dumps)
 * - Inline code: backticks stripped, text content kept (e.g. `PowerOnState 0` → PowerOnState 0)
 * - All other prose rules identical to markdownToText
 */
export function markdownToTTSPlainText(body: string): string {
  const code = _extractCode(body);
  let text = _applyProseRules(code.text);
  text = _restoreCode(text, code, 'remove', 'content');
  return text.trim();
}

/**
 * Converts a markdown string to LLM-optimised clean markdown for index.txt
 * and llms-full.txt.
 * - Fenced code blocks and inline code: kept intact (code IS the content)
 * - Headings: kept with # markers
 * - Raw HTML: stripped; links/images flattened
 */
export function markdownToPlainText(body: string): string {
  const code = _extractCode(body);
  let text = _applyProseRules(code.text, true);
  text = _restoreCode(text, code, 'keep', 'keep');
  return text.trim();
}

/**
 * Returns the UTF-8 byte length of a string.
 */
export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/**
 * Strips the file extension from a content collection entry id.
 * In Astro v7, the built-in glob loader includes the extension in the id
 * (e.g. "small-home-automations.md" instead of "small-home-automations").
 */
export function stripExt(id: string): string {
  const dotIndex = id.lastIndexOf('.');
  return dotIndex > 0 ? id.slice(0, dotIndex) : id;
}

/**
 * Describes an audio enclosure for a post's RSS <item>.
 * `length` is the mp3's byte size (per the RSS spec's enclosure/@length).
 * `path` is the site-relative URL path to the mp3.
 */
export interface AudioEnclosure {
  path: string;
  length: number;
}

/**
 * Look up the TTS audio file for a post slug and return its enclosure info,
 * or null if no audio exists for that slug.
 *
 * Audio is generated into `public/audio/<slug>/index.mp3` (committed to git),
 * which Astro copies to `<outDir>/audio/<slug>/index.mp3` at build time, so the
 * site-relative URL `/audio/<slug>/index.mp3` resolves in the built output.
 *
 * `statSize` is injected for testability; it defaults to a real filesystem stat
 * that returns the file's byte size, or null when the file is absent.
 */
export function audioEnclosureFor(
  slug: string,
  statSize: (slug: string) => number | null = _defaultAudioSize
): AudioEnclosure | null {
  const length = statSize(slug);
  if (length === null || length <= 0) return null;
  return { path: `/audio/${slug}/index.mp3`, length };
}

/**
 * Default `statSize` for {@link audioEnclosureFor}: returns the byte size of
 * `public/audio/<slug>/index.mp3` relative to the project root, or null if the
 * file does not exist. Isolated here so the pure logic above stays testable
 * without touching disk.
 */
function _defaultAudioSize(slug: string): number | null {
  // Lazy, node-only imports — this runs at build time in the Astro endpoint.
  const { statSync } = require('node:fs') as typeof import('node:fs');
  const { join } = require('node:path') as typeof import('node:path');
  const mp3Path = join(process.cwd(), 'public', 'audio', slug, 'index.mp3');
  try {
    return statSync(mp3Path).size;
  } catch {
    return null;
  }
}
