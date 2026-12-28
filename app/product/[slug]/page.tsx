import type { Metadata } from "next";
import { PRODUCTS } from "@/lib/data";
import ProductClient from "./ProductClient";

export function generateStaticParams() { return PRODUCTS.map(p => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = PRODUCTS.find(x => x.slug === slug);
  if (!p) return { title: "ARUVI — Silk for the woven divine" };
  const url = `https://jackmia220022-ux.github.io/aruvi-silk/product/${p.slug}/`;
  return {
    title: `${p.name} — ARUVI`,
    description: `${p.tagline}. Handwoven ${p.category} silk saree from Kanchipuram in real zari, blouse sizes 34–42.`,
    alternates: { canonical: url },
    openGraph: {
      title: `${p.name} — ARUVI`, description: p.description, url, siteName: "ARUVI", type: "website",
      images: [{ url: `https://jackmia220022-ux.github.io/aruvi-silk${p.model}`, width: 900, height: 1200, alt: `Model draped in ${p.name}` }],
    },
    twitter: { card: "summary_large_image", title: `${p.name} — ARUVI`, description: p.tagline, images: [`https://jackmia220022-ux.github.io/aruvi-silk${p.model}`] },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProductClient slug={slug} />;
}
