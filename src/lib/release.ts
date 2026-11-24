import { readFile } from "./github.ts";

export interface Release {
  version: string;
  /** The bold opening of the release's first entry: "Account emails". */
  title: string;
}

/** The newest release in CHANGELOG.md on main. Undefined when GitHub does not answer: the page goes without it. */
export async function latestRelease(): Promise<Release | undefined> {
  try {
    const changelog = await readFile("CHANGELOG.md");
    const [, version, body] = changelog.match(/^## (\d+\.\d+\.\d+)\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m) ?? [];
    if (!version) return undefined;
    const title = body.match(/\*\*([\s\S]+?)\*\*/)?.[1] ?? "";
    return { version, title: title.replace(/\s+/g, " ").replace(/[`.]/g, "").trim() };
  } catch (error) {
    console.error("[release]", error);
    return undefined;
  }
}
