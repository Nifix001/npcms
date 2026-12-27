import Link from "next/link";

import {
  Printer,
} from "lucide-react";

export default function IdCardsPage() {
  return (
    <Link
      href="/id-cards/bulk"
      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
    >
      <Printer className="h-4 w-4" />

      Bulk ID Cards
    </Link>
  );
}