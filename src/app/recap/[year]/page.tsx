import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecapView } from "@/components/recap/recap-view";
import { SectionPageLayout } from "@/components/section-page-layout";
import { isBungieOAuthConfigured } from "@/lib/env";
import { loadRecapPageData } from "@/lib/recap/page-data";
import { RECAP_YEARS } from "@/lib/recap/years";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;
// Catalog data is read from disk and only changes with a deploy: no timed regeneration.
export const revalidate = false;

export function generateStaticParams() {
  return RECAP_YEARS.map((year) => ({ year: String(year) }));
}

export async function generateMetadata({ params }: PageProps<"/recap/[year]">): Promise<Metadata> {
  const { year } = await params;
  return pageMetadata(
    `/recap/${year}`,
    `${year} Recap · Your year in Destiny 2`,
    `Your ${year} in Destiny 2: hours played, favorite activities, combat record, moments of the year, seals and fireteam.`,
    { noindex: true },
  );
}

export default async function RecapPage({ params }: PageProps<"/recap/[year]">) {
  const year = Number((await params).year);
  if (!RECAP_YEARS.includes(year)) notFound();
  const data = await loadRecapPageData(year);
  const oauthConfigured = isBungieOAuthConfigured();
  return (
    <SectionPageLayout
      title={`${year} Recap`}
      showHeader={false}
      showBreadcrumbs={false}
      headerSlot={<RecapView year={year} data={data} oauthConfigured={oauthConfigured} />}
      oauthConfigured={oauthConfigured}
      maxWidth="5xl"
    >
      {null}
    </SectionPageLayout>
  );
}
