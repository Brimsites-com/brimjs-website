import { defineConfig } from "astro/config";
import brim from "@brimsites/brimjs";

export default defineConfig({
  // The public address of the site: canonical tags and the sitemap use it. Change it when the domain is final.
  site: process.env.SITE_URL ?? "https://brimjs.org",
  devToolbar: { enabled: false },
  // Hosting moved to brimsites.com; release notes became one page read from CHANGELOG.md on GitHub.
  redirects: {
    "/deploy": "https://brimsites.com",
    "/changelog/[slug]": "/changelog",
  },
  // Content types are declared in src/content-types/index.ts, page templates in src/page-templates/index.ts.
  integrations: [
    brim({
      identity: {
        name: "Brim.js",
        description:
          "A visual CMS built into Astro: your AI builds the website in real code, your client edits every word and picture on the page.",
        themeColor: "#ff6928",
        favicon: "/favicon-v2.svg",
        // Shown when a page without its own picture is shared (Instagram, Facebook, X, Slack): 1200x630.
        image: "/og.png",
      },
      // The pixel B's gradient and the site's paper and ink, offered first in the editor's color pickers.
      // Code blocks in articles use the same theme as the docs' code.
      code: { theme: "vesper" },
      brandColors: {
        Gold: "#ff923a",
        Orange: "#ff6928",
        Vermilion: "#ff4629",
        Red: "#ff2f3b",
        Accent: "#ff6928",
        Ink: "#141416",
        Paper: "#ffffff",
      },
    }),
  ],
});
