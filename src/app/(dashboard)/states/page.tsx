import type { Metadata } from "next";

import {
  StatesPage,
} from "@/features/states/components/states-page";

export const metadata: Metadata = {
  title: "States & FCT",
};

export default function Page() {
  return <StatesPage />;
}