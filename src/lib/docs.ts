import { listFolder, readFile } from "./github.ts";
import { splitFrontMatter } from "./markdown.ts";

/**
 * The docs are the Markdown files in `docs/` of the Brim.js repository, one page per file: `docs/<slug>.md`,
 * with front matter `title`, `section`, `order` and `lead`. `docs/README.md` is the folder's own index on GitHub
 * and is not a page here.
 */
export const SECTIONS = ["Start", "Build", "Content", "Run", "Guides"];

export interface Doc {
  slug: string;
  title: string;
  section: string;
  order: number;
  lead: string;
  body: string;
  path: string;
}

export async function getDocs(): Promise<Doc[]> {
  const files = (await listFolder("docs")).filter((name) => name.endsWith(".md") && name !== "README.md");
  const docs = await Promise.all(
    files.map(async (name): Promise<Doc> => {
      const path = `docs/${name}`;
      const { data, body } = splitFrontMatter(await readFile(path));
      const slug = name.replace(/\.md$/, "");
      return {
        slug,
        title: data.title || slug,
        section: SECTIONS.includes(data.section) ? data.section : "Guides",
        order: Number(data.order) || 99,
        lead: data.lead ?? "",
        body,
        path,
      };
    }),
  );
  return docs.sort(
    (a, b) =>
      SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section) || a.order - b.order || a.title.localeCompare(b.title),
  );
}

export function groupDocs(docs: Doc[]): { section: string; docs: Doc[] }[] {
  return SECTIONS.map((section) => ({ section, docs: docs.filter((doc) => doc.section === section) })).filter(
    (group) => group.docs.length > 0,
  );
}
