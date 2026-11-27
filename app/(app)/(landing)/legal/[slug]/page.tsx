import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildNoIndexMetadata, buildPublicMetadata } from "@/lib/seo";
import { getLegalDocument, getLegalSlugs } from "../_lib/content";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

type LegalPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getLegalSlugs()).map((slug) => ({ slug }));
}

async function getPage(slug: string) {
  const document = await getLegalDocument(slug);

  if (!document) notFound();

  return document;
}

export async function generateMetadata({
  params,
}: LegalPageProps): Promise<Metadata> {
  const { slug } = await params;
  const document = await getLegalDocument(slug);

  if (!document) {
    return buildNoIndexMetadata({
      title: "Legal Page Not Found",
      description: "The legal page you are looking for does not exist.",
    });
  }

  return buildPublicMetadata({
    title: document.title,
    description: document.description,
    path: `/legal/${slug}`,
    type: "article",
    publishedTime: document.publishedAt,
    modifiedTime: document.updatedAt,
  });
}

export default async function LegalPage({ params }: LegalPageProps) {
  const { slug } = await params;
  const document = await getPage(slug);

  return (
    <article className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="mb-10 border-b pb-6 text-center">
        <h1 className="font-bold tracking-tight text-foreground text-4xl">
          {document.title}
        </h1>

        {document.description && (
          <p className="text-lg mt-3 text-muted-foreground">
            {document.description}
          </p>
        )}

        {document.updatedAt && (
          <p className="mt-3 flex justify-center items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays aria-hidden="true" className="size-4" />
            <span>
              Last updated{" "}
              <time dateTime={document.updatedAt}>
                {dateFormatter.format(new Date(document.updatedAt))}
              </time>
            </span>
          </p>
        )}
      </header>

      <div className="prose dark:prose-invert max-w-none">
        {document.content}
      </div>
    </article>
  );
}
