import type { Metadata } from "next";

import {
  SchoolsPage,
} from "@/features/schools/components/schools-page";

export const metadata: Metadata = {
  title: "Schools",
};

export default function Page() {
  return <SchoolsPage />;
}