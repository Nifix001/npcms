import type { Metadata } from "next";

import {
  BiometricsPage,
} from "@/features/biometrics/components/biometrics-page";

export const metadata: Metadata = {
  title: "Biometrics",
};

export default function Page() {
  return <BiometricsPage />;
}