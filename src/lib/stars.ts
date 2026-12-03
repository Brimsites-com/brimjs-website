import { REPO } from "./github.ts";

/**
 * How many stars the Brim.js repository has, for the GitHub button in the navbar. The repository is public, so the
 * count is read without a token. It is asked at most once per CHECK_MS; when GitHub does not answer, the last count
 * is kept, and before any answer the button shows without a number.
 */
const CHECK_MS = 60 * 60 * 1000;

let last: { count: number; checkedAt: number } | undefined;
let checking: Promise<void> | undefined;

async function check(): Promise<void> {
  try {
    const response = await fetch(`https://api.github.com/repos/${REPO}`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "brimjs-website" },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const { stargazers_count } = (await response.json()) as { stargazers_count: number };
    last = { count: stargazers_count, checkedAt: Date.now() };
  } catch (error) {
    console.warn(`[stars] ${error instanceof Error ? error.message : error}`);
    if (last) last = { ...last, checkedAt: Date.now() };
  }
}

export async function stars(): Promise<number | undefined> {
  if (!last || Date.now() - last.checkedAt >= CHECK_MS) {
    checking ??= check().finally(() => (checking = undefined));
    // The first page waits for the answer; later ones get the known count while it refreshes.
    if (!last) await checking;
  }
  return last?.count;
}

/** 11 → "11", 1234 → "1.2k". */
export function formatStars(count: number): string {
  if (count < 1000) return String(count);
  return `${(count / 1000).toFixed(count < 10000 ? 1 : 0).replace(/\.0$/, "")}k`;
}
