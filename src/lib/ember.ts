import type { ThemeRegistration } from "shiki";

/** The site's code colours: the brand's, on black. */
export const ember = {
  name: "ember",
  type: "dark",
  colors: { "editor.background": "#141416", "editor.foreground": "#f7f7f8" },
  settings: [
    { settings: { foreground: "#f7f7f8" } },
    { scope: ["string", "string.quoted", "punctuation.definition.string"], settings: { foreground: "#ffc48c" } },
    { scope: ["keyword", "storage", "keyword.control", "constant.language"], settings: { foreground: "#ff8f6b" } },
    { scope: ["entity.name.tag", "support.class.component", "entity.name.function"], settings: { foreground: "#ffab4a" } },
    { scope: ["entity.other.attribute-name", "meta.object-literal.key", "variable.other.property"], settings: { foreground: "#e4e4e8" } },
    { scope: ["punctuation", "meta.brace", "comment", "keyword.operator"], settings: { foreground: "#8e8e97" } },
  ],
} satisfies ThemeRegistration;
