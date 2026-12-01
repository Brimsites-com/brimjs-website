import { Marked, type Tokens } from "marked";
import { createHighlighter, type Highlighter } from "shiki";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { BRANCH, REPO_URL } from "./github.ts";

/**
 * GitHub-flavored Markdown from the Brim.js repository, turned into the HTML the docs and the changelog show:
 * headings get ids (and are listed for "On this page"), code is highlighted, links to other docs stay on this site
 * and links to other files of the repository go to GitHub.
 */
export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

const LANGS = ["bash", "shell", "ts", "js", "json", "astro", "html", "css", "yaml", "text", "diff", "tsx", "jsx"];
let highlighter: Promise<Highlighter> | undefined;
// The JavaScript regex engine, not Oniguruma: Oniguruma's WebAssembly memory grew to about 100 MB while the docs were
// drawn and never gave it back. The HTML is the same (checked on every code block of the docs and the changelog).
const getHighlighter = () =>
  (highlighter ??= createHighlighter({ themes: ["vesper"], langs: LANGS, engine: createJavaScriptRegexEngine() }));

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[`*_~]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Where a link inside docs/<file>.md should point on this site. */
function rewriteHref(href: string, from: "docs" | "root"): string {
  if (/^(?:[a-z]+:|#|\/)/i.test(href)) return href;
  const [path, hash = ""] = href.split("#");
  const anchor = hash ? `#${hash}` : "";
  const base = from === "docs" ? "docs/" : "";
  const resolved = new URL(path, `https://x/${base}`).pathname.slice(1);
  const doc = resolved.match(/^docs\/([\w-]+)\.md$/);
  if (doc) return doc[1] === "README" ? `/docs${anchor}` : `/docs/${doc[1]}${anchor}`;
  if (resolved === "CHANGELOG.md") return `/changelog${anchor}`;
  return `${REPO_URL}/blob/${BRANCH}/${resolved}${anchor}`;
}

export async function renderMarkdown(
  source: string,
  options: { from?: "docs" | "root"; headingLevels?: number[] } = {},
): Promise<{ html: string; headings: Heading[] }> {
  const { from = "docs", headingLevels = [2, 3] } = options;
  const shiki = await getHighlighter();
  const headings: Heading[] = [];
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading(this: { parser: { parseInline: (tokens: Tokens.Generic[]) => string } }, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens);
        let id = slugify(token.text) || "section";
        const seen = used.get(id) ?? 0;
        used.set(id, seen + 1);
        if (seen) id = `${id}-${seen}`;
        if ((token.depth === 2 || token.depth === 3) && headingLevels.includes(token.depth)) {
          headings.push({ id, text: inner.replace(/<[^>]+>/g, ""), level: token.depth });
        }
        return `<h${token.depth} id="${id}"><a class="md-anchor" href="#${id}">${inner}</a></h${token.depth}>\n`;
      },
      code(token: Tokens.Code) {
        const [lang = "text", ...rest] = (token.lang ?? "").split(/\s+/);
        const title = rest.join(" ");
        const known = shiki.getLoadedLanguages().includes(lang) ? lang : "text";
        const code = shiki.codeToHtml(token.text, { lang: known, theme: "vesper" });
        const label = title || (known === "text" ? "" : lang);
        return `<figure class="md-code">${label ? `<figcaption>${escape(label)}</figcaption>` : ""}${code}<button type="button" class="md-copy" data-copy-code>Copy</button></figure>\n`;
      },
      link(this: { parser: { parseInline: (tokens: Tokens.Generic[]) => string } }, token: Tokens.Link) {
        const href = rewriteHref(token.href, from);
        const external = /^https?:/.test(href) && !href.startsWith("https://brimjs.org");
        const title = token.title ? ` title="${escape(token.title)}"` : "";
        const rel = external ? ' target="_blank" rel="noreferrer"' : "";
        return `<a href="${escape(href)}"${title}${rel}>${this.parser.parseInline(token.tokens)}</a>`;
      },
      table(this: { parser: { parseInline: (tokens: Tokens.Generic[]) => string } }, token: Tokens.Table) {
        const cell = (c: Tokens.TableCell, tag: "th" | "td") =>
          `<${tag}${c.align ? ` style="text-align:${c.align}"` : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        const head = `<tr>${token.header.map((c) => cell(c, "th")).join("")}</tr>`;
        const body = token.rows.map((row) => `<tr>${row.map((c) => cell(c, "td")).join("")}</tr>`).join("");
        return `<div class="md-table"><table><thead>${head}</thead><tbody>${body}</tbody></table></div>\n`;
      },
    },
  });
  const html = await marked.parse(source);
  return { html, headings };
}

/** Front matter of simple `key: value` lines, then the body. */
export function splitFrontMatter(source: string): { data: Record<string, string>; body: string } {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { data: {}, body: source };
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (!pair) continue;
    data[pair[1]] = pair[2].replace(/^"(.*)"$/, "$1").replace(/^'(.*)'$/, "$1").trim();
  }
  return { data, body: source.slice(match[0].length) };
}
