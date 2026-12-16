import { AnimateIcon } from "@animate-ui/react/icons";
import Image from "next/image";
import Link from "next/link";
import type { Components as MarkdownComponents } from "react-markdown";
import { ExternalLink } from "@/components/animate-ui/icons/external-link";
import { getText } from "@/lib/markdown/get-text";
import { stripBasicMarkdown } from "@/lib/markdown/strip-markdown";
import { slug } from "@/lib/slugify";
import type { Lesson, MediaPrivate, MediaPublic } from "@/types/payload-types";
import { ImageZoom } from "../ui/shadcn-io/image-zoom";
import type { CalloutDivProps } from "./blocks/blocks-plugin";
import { CalloutBlock } from "./blocks/callout-block";
import type { BlockType } from "./blocks/callout-config";
import { DesmosGraph } from "./desmos/desmos-graph";
import type { DesmosDivProps } from "./desmos/desmos-plugin";
import { Heading } from "./heading";
import { KatexRenderer } from "./katex/katex-renderer";
import { MermaidDiagram } from "./mermaid/mermaid-diagram";
import type { MermaidDivProps } from "./mermaid/mermaid-plugin";
import type { MathElementProps } from "./types";

type MediaDoc = MediaPrivate | MediaPublic;
type UploadImageValue = NonNullable<Lesson["uploadImage"]> | null;

type ResolvedMediaItem = {
  src: string;
  width?: number | null;
  height?: number | null;
  blurhash?: string | null;
};

function resolveMediaItems(media?: UploadImageValue): ResolvedMediaItem[] {
  if (!media) return [];

  return media.flatMap((item): ResolvedMediaItem[] => {
    if (!item.value || typeof item.value === "string") return [];
    const doc: MediaDoc = item.value;

    const src = doc.url;
    if (!src) return [];

    return [
      {
        src,
        width: doc.width,
        height: doc.height,
        blurhash: doc.blurhash,
      },
    ];
  });
}

function getNodeId(node: unknown): string | undefined {
  const id = (node as { properties?: { id?: unknown } })?.properties?.id;
  return typeof id === "string" ? id : undefined;
}

interface CreateMarkdownComponentsOptions {
  media?: UploadImageValue | null;
  optimizeMath?: boolean;
  /**
   * must be `false` for protected media. next/image fetches images
   * server-side without forwarding auth cookies, so access-controlled images will fail to load
   *
   * @see https://nextjs.org/docs/app/api-reference/components/image#src
   */
  optimizeImages?: boolean;
}

const MATH_SSR_THRESHOLD = 15;

function hasClassName(className: unknown, target: string) {
  const classNames = Array.isArray(className)
    ? className
    : typeof className === "string"
      ? className.split(/\s+/)
      : [];

  return classNames.includes(target);
}

export function createMarkdownComponents({
  media,
  optimizeMath = false,
  optimizeImages = false,
}: CreateMarkdownComponentsOptions): MarkdownComponents {
  const resolvedMedia = resolveMediaItems(media);
  let mathElementCount = 0;
  return {
    a: ({ node, href, children, ...props }) => {
      const isExternal = href?.startsWith("http") || href?.startsWith("//");

      if (isExternal) {
        return (
          <AnimateIcon animateOnHover>
            <a
              {...props}
              href={href}
              className="inline-flex items-center gap-1 text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
              target="_blank"
              rel="noopener noreferrer"
            >
              {/* <span className="inline-flex items-center justify-center size-5">
                <img
                  src={`https://www.google.com/s2/favicons?sz=32&domain_url=${href}`}
                  alt="favicon"
                  className="size-4"
                />
              </span> */}

              <span>{children}</span>

              <ExternalLink className="ml-0.5 size-4" />
            </a>
          </AnimateIcon>
        );
      }

      return (
        <Link
          {...props}
          href={href ?? "#"}
          className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
        >
          {children}
        </Link>
      );
    },

    img: ({ node, ...props }) => {
      const matchedMedia = resolvedMedia.find((m) => m.src === props.src);
      const blurhash = matchedMedia?.blurhash;
      const width = matchedMedia?.width ?? 800;
      const height = matchedMedia?.height ?? 500;

      return (
        <ImageZoom>
          <Image
            {...props}
            src={props.src as string}
            alt={props.alt || "Image"}
            width={width}
            height={height}
            loading="lazy"
            unoptimized={!optimizeImages}
            placeholder={blurhash ? "blur" : "empty"}
            blurDataURL={blurhash || undefined}
            className="w-full rounded-2xl object-contain border-1 shadow-sm"
          />
        </ImageZoom>
      );
    },

    div({
      className,
      children,
      ...props
    }: MathElementProps & DesmosDivProps & CalloutDivProps & MermaidDivProps) {
      // handle callout blocks
      if (hasClassName(className, "callout-block")) {
        const blockType = props["data-block-type"] as BlockType;
        const blockTitle = props["data-block-title"];
        // const blockDescription = props["data-block-description"];

        return (
          <CalloutBlock type={blockType} title={blockTitle}>
            {children}
          </CalloutBlock>
        );
      }

      // handle Desmos graphs
      if (hasClassName(className, "desmos-graph")) {
        const graphUrl = props["data-graph-url"];
        const noEmbed = props["data-no-embed"] === "true";
        const title = props["data-title"];
        if (!graphUrl) return null;
        return (
          <DesmosGraph graphUrl={graphUrl} noEmbed={noEmbed} title={title}>
            {children}
          </DesmosGraph>
        );
      }

      // handle mermaid diagrams
      if (hasClassName(className, "mermaid-diagram")) {
        const code = props["data-mermaid-code"];
        if (!code) return null;
        return <MermaidDiagram code={code} />;
      }

      // KaTeX block math
      if (
        optimizeMath &&
        hasClassName(className, "math-display") &&
        typeof props["data-content"] === "string"
      ) {
        const shouldLazy = mathElementCount >= MATH_SSR_THRESHOLD;
        mathElementCount++;
        return (
          <KatexRenderer
            content={props["data-content"]}
            block
            shouldLazy={shouldLazy}
          />
        );
      }

      return <div className={className}>{children}</div>;
    },
    // KaTeX inline math
    ...(optimizeMath
      ? {
          span: ({ className, children, ...props }: MathElementProps) => {
            if (
              hasClassName(className, "math-inline") &&
              typeof props["data-content"] === "string"
            ) {
              const shouldLazy = mathElementCount >= MATH_SSR_THRESHOLD;
              mathElementCount++;
              return (
                <KatexRenderer
                  content={props["data-content"]}
                  block={false}
                  shouldLazy={shouldLazy}
                />
              );
            }
            return <span className={className}>{children}</span>;
          },
        }
      : {}),

    // generate stable IDs for h2/h3 for TOC
    h2: ({ node, ...props }) => {
      const text = stripBasicMarkdown(getText(props.children));
      const id = getNodeId(node) ?? slug(text);

      return (
        <Heading as="h2" id={id}>
          {props.children}
        </Heading>
      );
    },

    h3: ({ node, ...props }) => {
      const text = stripBasicMarkdown(getText(props.children));
      const id = getNodeId(node) ?? slug(text);

      return (
        <Heading as="h3" id={id}>
          {props.children}
        </Heading>
      );
    },

    table: ({ node, ...props }) => (
      <div className="table-container">
        <table {...props} />
      </div>
    ),
  };
}
