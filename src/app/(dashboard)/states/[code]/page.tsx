import {
  StateDetails,
} from "@/features/states/components/state-details";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function Page({
  params,
}: PageProps) {
  const { code } = await params;

  return <StateDetails code={code.toUpperCase()} />;
}