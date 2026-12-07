import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ClientOwnership } from "@/components/client-ownership";
import { CollectionsIndex } from "@/components/collections/collections-index";
import { SectionPageLayout } from "@/components/section-page-layout";
import { buildCollectibleHrefByItemHash } from "@/lib/collectible-hrefs";
import { loadCollections } from "@/lib/collections/load";
import { isBungieOAuthConfigured } from "@/lib/env";
import { PAGE_HEADERS } from "@/lib/page-headers";
import { pickReferenced } from "@/lib/pick-referenced";

// Catalog data is read from disk and only changes with a deploy: no timed regeneration.
export const revalidate = false;

export const metadata: Metadata = pageMetadata(
  "/collections",
  "Destiny 2 Collections badges",
  "Every active Destiny 2 Collections badge, with completion tracked for Hunter, Titan and Warlock.",
);

export default async function CollectionsPage() {
  const [groups, allItemHrefs] = await Promise.all([loadCollections(), buildCollectibleHrefByItemHash("/collections")]);
  // Only the links this page renders (the full map is ~0.5 MB).
  const itemHrefs = pickReferenced(allItemHrefs, [groups]);

  return (
    <SectionPageLayout
      title="Collections"
      imageUrl={PAGE_HEADERS.collections}
      oauthConfigured={isBungieOAuthConfigured()}
      maxWidth="5xl"
      backLink={{ href: "/all-loot", label: "← Loot Collector" }}
      headerEyebrow="Collections · Badges"
    >
      <ClientOwnership>
        <CollectionsIndex groups={groups} itemHrefs={itemHrefs} />
      </ClientOwnership>
    </SectionPageLayout>
  );
}
