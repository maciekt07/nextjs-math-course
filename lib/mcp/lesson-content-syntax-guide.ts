import { VALID_BLOCK_TYPES } from "@/components/markdown/blocks/callout-config";

const formattedBlockTypes = new Intl.ListFormat("en", {
  type: "disjunction", // or
}).format(VALID_BLOCK_TYPES);

export function getLessonContentSyntaxGuide(): string {
  return `
The \`content\`, \`videoDescription\`, and all quiz fields are Markdown
with custom extensions:

- LaTeX inline math: $...$
- LaTeX block math: $$...$$
  - Exactly two dollar signs, never three or more.
  - Block math must not share a line with other text.
  - Use a single backslash for LaTeX commands, e.g. \\frac{a}{b}
    and \\int_{a}^{b}.
  - This is raw Markdown text, not a JSON or JS string, so
    backslashes must not be escaped.

- Mermaid (https://mermaid.js.org/) diagrams: fenced \`\`\`mermaid code blocks.
  - Math inside Mermaid uses KaTeX via \`$$...$$\` (double dollar,
    even for inline expressions — not the single \`$\` used
    elsewhere), and only works in flowchart/sequence diagrams.
  - Never write math as a literal text string in a label.
  - A node/label must be either pure math or pure text, never both
    mixed in the same node.
  - Example:
    \`\`\`mermaid
    flowchart LR
      A["Function"] --> B["$$ f(x) $$"]
      B --> C["Derivative"]
    \`\`\`

- Desmos graphs support both leaf (\`::\`) and container (\`:::\`) directives.
  - \`url\` is required; \`title\` and description content are optional.
  - Set \`title="..."\` for the graph title. Put markdown description inside \`:::desmos ... :::\`.
  - Use \`noEmbed=true\` to show the full calculator instead of the preview.
  - Example: ::desmos{url="https://www.desmos.com/calculator/id" title="Graph title" noEmbed=true}
  - Container example:
  :::desmos{url="https://www.desmos.com/calculator/id" title="Graph title"}
  Explore the model $f(x)=x^2$.
  :::
  - Never invent or guess a Desmos calculator ID or URL.
  - If a graph is needed but no URL was provided, search desmos.com
    for an existing public calculator that matches the concept and
    use that URL.

- Images:
  - Upload with \`uploadMediaPublic\` (free lessons) or \`uploadMediaPrivate\` (paid lessons).
  - Attach the returned media \`id\` via the lesson's \`uploadImage\` field: \`{ relationTo: "media-public" | "media-private", value: id }\`.
  - Display with \`![alt text](url)\`, using the exact \`url\` returned by the upload tool.

- Callout blocks:
  :::type{title="Custom Title"} content :::
  - \`type\` must be one of ${formattedBlockTypes}.
  - Each type has a sensible default title if \`title\` is omitted.
  - \`card\` defaults to "You will learn".
  - \`title\` must be plain text only.
  - Callout content may contain math or any other custom syntax above.

- Markdown headings:
  - Use ## for top-level sections.
  - Use ### for subsections.
  - Do not use # (h1).
  - Put a horizontal rule (---) on its own line before and after each ## section, with a blank line above and below it.
`;
}
