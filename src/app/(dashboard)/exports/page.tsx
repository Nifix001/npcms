import type { Metadata } from "next";

import { ExportCentre } from
  "@/features/exports/components/export-centre";

export const metadata: Metadata = {
  title: "Export Centre | NPCMS",
  description:
    "Generate and download competition reports.",
};

export default function ExportsPage() {
  return <ExportCentre />;
}