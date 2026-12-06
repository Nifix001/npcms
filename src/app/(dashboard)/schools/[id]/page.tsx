import {
  SchoolDetails,
} from "@/features/schools/components/school-details";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({
  params,
}: PageProps) {
  const { id } = await params;

  return <SchoolDetails id={id} />;
}