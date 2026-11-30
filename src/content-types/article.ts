import { defineContentType } from "@brimsites/brimjs";
import ArticlePage from "./ArticlePage.astro";

/**
 * The blog: articles written in the editor (or through the site MCP), each at /blog/<address>. The body is a stack of
 * blocks, so an article mixes text, pictures and code blocks. Brim adds the image, published date, author and tags.
 */
export const article = defineContentType({
  key: "article",
  label: "Articles",
  singular: "Article",
  slug: "blog",
  component: ArticlePage,
  article: true,
  feed: { description: "Articles from the Brim.js team." },
  fields: [
    {
      name: "description",
      label: "Description",
      type: "textarea",
      required: true,
      help: "Shown on cards, in search results and under the title.",
    },
    { name: "body", label: "Body", type: "blocks" },
  ],
});
