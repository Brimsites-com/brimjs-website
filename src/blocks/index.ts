import { defineBlock } from "@brimsites/brimjs";
import Table from "./Table.astro";

/**
 * The site's own blocks, offered in article bodies beside Brim's. A block field holds no lists, so a table is written
 * as text: one row per line, cells split by "|", the first line the header.
 */
export const table = defineBlock({
  type: "table",
  label: "Table",
  description: "Rows of cells, e.g. a comparison. One row per line, cells split by |, the first line is the header.",
  component: Table,
  fields: [
    {
      name: "rows",
      label: "Rows",
      type: "textarea",
      help: "One row per line, cells split by |, no | at the ends. The first line is the header.",
      default: "| Brim.js | Other\nThe design | Any design, in code | A theme",
    },
    {
      name: "highlight",
      label: "Highlighted column",
      type: "number",
      help: "Its number counting from 1, shown in the brand colours. 0 for none.",
      default: 0,
    },
    { name: "caption", label: "Note under the table", type: "text" },
  ],
});

export const blocks = [table];
