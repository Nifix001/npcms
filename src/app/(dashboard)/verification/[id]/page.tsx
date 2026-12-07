import {
  VerificationReview,
} from "@/features/verification/components/verification-review";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({
  params,
}: PageProps) {
  const { id } = await params;

  return <VerificationReview key={id} id={id} />;
}