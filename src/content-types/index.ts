import { article } from "./article.ts";

/**
 * Every content type of the site. Brim reads this list. The docs and the changelog are not content types: they are
 * read from the Brim.js repository on GitHub (src/lib/github.ts).
 */
export const contentTypes = [article];
