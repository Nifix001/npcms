"use client";

import { useTransition } from "react";

import { useRouter } from "next/navigation";

import { RefreshCw } from "lucide-react";

export function AuditRefreshButton() {

  const router = useRouter();

  const [pending, startTransition] =
    useTransition();

  return (

    <button
      type="button"
      disabled={pending}
      onClick={() => {
        startTransition(() => {
          router.refresh();
        });
      }}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-muted disabled:opacity-50"
    >

      <RefreshCw
        className={`size-4 ${pending ? "animate-spin" : ""}`}
      />

      {pending ? "Refreshing..." : "Refresh"}

    </button>

  );

}