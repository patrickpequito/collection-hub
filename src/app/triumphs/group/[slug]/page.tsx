import type { Metadata } from "next";
import { NOT_FOUND_METADATA, pageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { SectionPageLayout } from "@/components/section-page-layout";
import { TriumphGroupBrowser } from "@/components/triumphs/triumph-group-browser";
import { TRIUMPH_GROUP_BANDS, triumphGroupBand } from "@/data/triumphs/seal-categories";
import { isBungieOAuthConfigured } from "@/lib/env";
import { PAGE_HEADERS } from "@/lib/page-headers";
import { getTriumphGroup, loadTriumphCatalog } from "@/lib/triumphs/load";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const group = getTriumphGroup(await loadTriumphCatalog(), slug);
  if (!group) return NOT_FOUND_METADATA;
  return pageMetadata(
    `/triumphs/group/${slug}`,
    `${group.name} triumphs · Destiny 2`,
    `Every ${group.name} triumph in Destiny 2, with your progress and what's left.`,
  );
}

type TriumphGroupPageProps = {
  params: Promise<{ slug: string }>;
};

// Catalog data is read from disk and only changes with a deploy: no timed regeneration.
export const revalidate = false;

// Render each page on its first visit, then serve it from the cache.
export function generateStaticParams() {
  return [];
}

export default async function TriumphGroupPage({ params }: TriumphGroupPageProps) {
  const { slug } = await params;
  const catalog = await loadTriumphCatalog();
  const group = getTriumphGroup(catalog, slug);
  if (!group) notFound();

  // Z / C follow the hub's left column order.
  const ordered = TRIUMPH_GROUP_BANDS.flatMap((band) =>
    catalog.groups.filter((entry) => triumphGroupBand(entry.slug) === band),
  );
  const index = ordered.findIndex((entry) => entry.slug === slug);
  const link = (entry: (typeof ordered)[number] | undefined) =>
    entry ? { href: `/triumphs/group/${entry.slug}`, label: entry.name } : undefined;

  return (
    <SectionPageLayout
      title={group.name}
      imageUrl={PAGE_HEADERS.triumphs}
      oauthConfigured={isBungieOAuthConfigured()}
      maxWidth="wide"
      headerEyebrow={`Triumphs · ${triumphGroupBand(group.slug)}`}
      siblings={{ previous: link(ordered[index - 1]), next: link(ordered[index + 1]) }}
    >
      <TriumphGroupBrowser group={group} />
    </SectionPageLayout>
  );
}
