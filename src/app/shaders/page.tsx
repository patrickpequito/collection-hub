import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { SectionPageLayout } from "@/components/section-page-layout";
import { ShadersCatalog } from "@/components/shaders-catalog";
import { loadAllLootCatalog } from "@/lib/all-loot/search";
import { isBungieOAuthConfigured } from "@/lib/env";
import { PAGE_HEADERS } from "@/lib/page-headers";
import {
  buildShaderCatalogItems,
  loadShaderItems,
} from "@/lib/shaders/group-shaders";

// Catalog data is read from disk and only changes with a deploy: no timed regeneration.
export const revalidate = false;

export const metadata: Metadata = pageMetadata(
  "/shaders",
  "Destiny 2 shaders",
  "Every Destiny 2 shader, grouped by expansion, season, event or activity.",
);

export default async function ShadersPage() {
  const catalog = await loadAllLootCatalog();
  const shaders = loadShaderItems(catalog.items);
  const items = buildShaderCatalogItems(shaders);
  const oauthConfigured = isBungieOAuthConfigured();

  return (
    <SectionPageLayout
      title="Shaders"
      imageUrl={PAGE_HEADERS.shaders}
      oauthConfigured={oauthConfigured}
      maxWidth="wide"
      backLink={{ href: "/all-loot", label: "← Loot Collector" }}
    >
      <ShadersCatalog
        items={items}
        facetSeasons={catalog.facets.seasons}
        totalCount={shaders.length}
      />
    </SectionPageLayout>
  );
}
