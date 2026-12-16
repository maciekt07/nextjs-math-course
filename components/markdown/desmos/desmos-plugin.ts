import type { Root } from "mdast";
import type { ContainerDirective, LeafDirective } from "mdast-util-directive";
import { visit } from "unist-util-visit";

export interface DesmosDivProps extends React.HTMLAttributes<HTMLDivElement> {
  "data-graph-url"?: string;
  "data-no-embed"?: string;
  "data-title"?: string;
}

/**
 * plugin to handle Desmos graph syntax in markdown
 * @example
 * ::desmos{url="https://www.desmos.com/calculator/id" title="Graph title" noEmbed="true"}
 * :::desmos{url="https://www.desmos.com/calculator/id" title="Graph title"}
 * $$y = x^2$$
 * :::
 */
export function desmos() {
  return (tree: Root) => {
    visit(tree, (node) => {
      if (node.type !== "leafDirective" && node.type !== "containerDirective")
        return;
      const directiveNode = node as LeafDirective | ContainerDirective;
      if (directiveNode.name !== "desmos") return;

      if (!directiveNode.data) {
        directiveNode.data = {};
      }

      const graphUrl = directiveNode.attributes?.url;
      const noEmbed = directiveNode.attributes?.noEmbed === "true";

      directiveNode.data.hName = "div";
      directiveNode.data.hProperties = {
        className: ["desmos-graph"],
        "data-graph-url": graphUrl || "",
        "data-no-embed": noEmbed.toString(),
        "data-title": directiveNode.attributes?.title,
      };
    });
  };
}
