import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PolicyPageClient from "./page.client";
import { POLICY_PAGES, isPolicySlug } from "@/features/policies/policyPages";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isPolicySlug(slug)) return { title: "Không tìm thấy" };
  const page = POLICY_PAGES[slug];
  return {
    title: `${page.title} | Flower_QT`,
    description: page.description,
  };
}

export function generateStaticParams() {
  return Object.keys(POLICY_PAGES).map((slug) => ({ slug }));
}

export default async function PolicyPage({ params }: Props) {
  const { slug } = await params;
  if (!isPolicySlug(slug)) notFound();
  return <PolicyPageClient slug={slug} />;
}
