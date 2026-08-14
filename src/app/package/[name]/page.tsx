import { PackageDetailView } from "@/components/PackageDetailView";

export default async function PackagePage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return <PackageDetailView name={decodeURIComponent(name)} />;
}
