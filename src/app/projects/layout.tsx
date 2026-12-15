import { buildSocialMetadata } from "@/lib/seo";
import { getBrandConfig } from "@/lib/brand-config";

export async function generateMetadata() {
  const { brandName } = await getBrandConfig();
  return buildSocialMetadata({
    title: "Explore",
    description: `Find campaigns, projects, and products fundraising on ${brandName}.`,
    path: "/projects",
    brandName,
  });
}

export default function ProjectsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
