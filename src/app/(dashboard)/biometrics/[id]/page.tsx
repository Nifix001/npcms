import {
  BiometricEnrollmentPage,
} from "@/features/biometrics/components/biometric-enrollment";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({
  params,
}: PageProps) {
  const { id } = await params;

  return (
    <BiometricEnrollmentPage
      key={id}
      id={id}
    />
  );
}