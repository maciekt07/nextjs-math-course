import "server-only";

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { compileMDX } from "next-mdx-remote/rsc";
import type { ComponentPropsWithoutRef, ReactElement } from "react";
import { cache, createElement } from "react";
import remarkGfm from "remark-gfm";
import { slug as slugify } from "@/lib/slugify";

const CONTENT_DIR = path.join(
  process.cwd(),
  "app",
  "(app)",
  "(landing)",
  "legal",
  "_content",
);

const MDX_EXTENSION = ".mdx";

type RawFrontmatter = {
  title?: unknown;
  description?: unknown;
  date?: unknown;
  updated?: unknown;
  lastUpdated?: unknown;
};

type LegalDocument = {
  slug: string;
  title: string;
  description?: string;
  publishedAt?: string;
  updatedAt?: string;
  content: ReactElement;
};

export const getLegalSlugs = cache(async () => {
  const files = await readdir(CONTENT_DIR);

  return files
    .filter((file) => file.endsWith(MDX_EXTENSION))
    .map((file) => path.basename(file, MDX_EXTENSION))
    .sort();
});

export const getLegalDocument = cache(
  async (slug: string): Promise<LegalDocument | null> => {
    if (!slug || slugify(slug) !== slug) {
      return null;
    }

    let source: string;

    try {
      source = await readFile(
        path.join(CONTENT_DIR, `${slug}${MDX_EXTENSION}`),
        "utf8",
      );
    } catch (error) {
      if (isNotFoundError(error)) {
        return null;
      }

      throw error;
    }

    const { content, frontmatter } = await compileMDX<RawFrontmatter>({
      source,
      options: {
        parseFrontmatter: true,
        mdxOptions: { remarkPlugins: [remarkGfm] },
      },
      components: {
        table: (props: ComponentPropsWithoutRef<"table">) =>
          createElement(
            "div",
            { className: "table-container" },
            createElement("table", props),
          ),
      },
    });

    const publishedAt = toIsoDate(frontmatter.date);

    return {
      slug,
      title: normalizeString(frontmatter.title) ?? titleFromSlug(slug),
      description: normalizeString(frontmatter.description),
      publishedAt,
      updatedAt:
        toIsoDate(frontmatter.updated) ??
        toIsoDate(frontmatter.lastUpdated) ??
        publishedAt,
      content,
    };
  },
);

function normalizeString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function toIsoDate(value: unknown) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  }

  const normalized = normalizeString(value);
  if (!normalized) {
    return undefined;
  }

  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function titleFromSlug(slug: string) {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function isNotFoundError(error: unknown) {
  return (
    error instanceof Error &&
    "code" in error &&
    (error as NodeJS.ErrnoException).code === "ENOENT"
  );
}
