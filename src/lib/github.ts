/**
 * Reads files of the Brim.js repository from GitHub while the site runs: the docs (`docs/*.md`) and `CHANGELOG.md`.
 * What is merged into main shows here within CHECK_MS, with no deploy of this site.
 *
 * GitHub is asked as little as possible. At most once per CHECK_MS the server asks which commit `main` is at, with
 * the ETag of the last answer: when nothing changed GitHub answers 304, which does not count against the rate
 * limit. Files are read at that exact commit and kept in memory until `main` moves, so each file is downloaded
 * once per change. When GitHub fails, the last good copy is served.
 *
 * The repository is private, so the server needs a token that can read its contents: set BRIMJS_GITHUB_TOKEN
 * (a fine-grained token with read access to Brimsites/brimjs, Contents only) where the site runs.
 */
export const REPO = "Brimsites/brimjs";
export const BRANCH = "main";
export const REPO_URL = `https://github.com/${REPO}`;
const CHECK_MS = 5 * 60 * 1000;
const API = `https://api.github.com/repos/${REPO}`;

export class GithubUnavailable extends Error {}

/**
 * BRIMJS_LOCAL_REPO=../brimjs reads the files from a checkout on this computer instead, to see docs before they
 * are pushed. Only for development.
 */
const LOCAL_REPO = process.env.BRIMJS_LOCAL_REPO;

async function readLocal(path: string): Promise<string> {
  const { readFile } = await import("node:fs/promises");
  const { resolve } = await import("node:path");
  return readFile(resolve(LOCAL_REPO!, path), "utf8");
}

async function listLocal(path: string): Promise<string[]> {
  const { readdir } = await import("node:fs/promises");
  const { resolve } = await import("node:path");
  const entries = await readdir(resolve(LOCAL_REPO!, path), { withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

function headers(accept: string, etag?: string): Record<string, string> {
  const token = process.env.BRIMJS_GITHUB_TOKEN ?? process.env.GITHUB_TOKEN;
  if (!token) throw new GithubUnavailable("BRIMJS_GITHUB_TOKEN is not set");
  return {
    Accept: accept,
    Authorization: `Bearer ${token}`,
    "User-Agent": "brimjs-website",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(etag && { "If-None-Match": etag }),
  };
}

/** The commit main is at, checked at most once per CHECK_MS. */
let head: { sha: string; etag?: string; checkedAt: number } | undefined;
let checking: Promise<string> | undefined;

async function currentSha(): Promise<string> {
  if (head && Date.now() - head.checkedAt < CHECK_MS) return head.sha;
  checking ??= (async () => {
    try {
      const response = await fetch(`${API}/commits/${BRANCH}`, {
        headers: headers("application/vnd.github.sha", head?.etag),
        signal: AbortSignal.timeout(8000),
      });
      if (response.status === 304 && head) {
        head = { ...head, checkedAt: Date.now() };
      } else if (response.ok) {
        const sha = (await response.text()).trim();
        if (sha !== head?.sha) files.clear();
        head = { sha, etag: response.headers.get("etag") ?? undefined, checkedAt: Date.now() };
      } else {
        throw new GithubUnavailable(`GitHub answered ${response.status} for ${BRANCH}`);
      }
    } catch (error) {
      if (!head) throw error;
      // Keep serving the commit we know; try again after the next interval.
      console.warn(`[github] ${error instanceof Error ? error.message : error}; serving ${head.sha.slice(0, 7)}`);
      head = { ...head, checkedAt: Date.now() };
    }
    return head.sha;
  })().finally(() => (checking = undefined));
  return checking;
}

/** Answers for the current commit, by key. Cleared when main moves. */
const files = new Map<string, Promise<unknown>>();

async function atHead<T>(key: string, load: (sha: string) => Promise<T>): Promise<T> {
  const sha = await currentSha();
  const id = `${sha}:${key}`;
  let entry = files.get(id) as Promise<T> | undefined;
  if (!entry) {
    entry = load(sha).then(
      (value) => {
        lastGood.set(key, value);
        return value;
      },
      (error) => {
        files.delete(id);
        if (lastGood.has(key)) return lastGood.get(key) as T;
        throw error;
      },
    );
    files.set(id, entry);
  }
  return entry;
}

/** The last copy of each answer that loaded, served when a newer one fails. */
const lastGood = new Map<string, unknown>();

async function contents(path: string, sha: string, accept: string): Promise<Response> {
  const response = await fetch(`${API}/contents/${path}?ref=${sha}`, {
    headers: headers(accept),
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 404) throw new GithubUnavailable(`${path} is not on ${BRANCH}`);
  if (!response.ok) throw new GithubUnavailable(`GitHub answered ${response.status} for ${path}`);
  return response;
}

/** A file's text at main. */
export function readFile(path: string): Promise<string> {
  if (LOCAL_REPO) return readLocal(path);
  return atHead(`file:${path}`, async (sha) => (await contents(path, sha, "application/vnd.github.raw")).text());
}

/** The names of the files in a folder at main. */
export function listFolder(path: string): Promise<string[]> {
  if (LOCAL_REPO) return listLocal(path);
  return atHead(`dir:${path}`, async (sha) => {
    const entries = (await (await contents(path, sha, "application/vnd.github+json")).json()) as {
      name: string;
      type: string;
    }[];
    return entries.filter((entry) => entry.type === "file").map((entry) => entry.name);
  });
}

/** For pages built from these files: CDN copies live as long as one check interval. */
export const CACHE_HEADER = `public, max-age=0, s-maxage=${CHECK_MS / 1000}, stale-while-revalidate=600`;
