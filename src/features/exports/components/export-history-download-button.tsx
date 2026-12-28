"use client";

import {
  useState,
  useEffect,
  useRef,
} from "react";
import {
  Download,
  Loader2,
} from "lucide-react";

import {
  toast,
} from "sonner";

import {
  Button,
} from "@/components/ui/button";

import {
  downloadStoredExport,
} from "../utils/secure-export-client";

interface Props {
  jobId: string;

  expiresAt: string | null;
}

export function ExportHistoryDownloadButton({
  jobId,
  expiresAt,
}: Props) {
  const [
    isDownloading,
    setIsDownloading,
  ] = useState(false);

  const busyRef = useRef(false);

  const [now, setNow] =
    useState<number | null>(null);

  const expiration = expiresAt
    ? Date.parse(expiresAt)
    : NaN;

  useEffect(() => {
    const initial = window.setTimeout(
      () => setNow(Date.now()),
      0
    );

    const timer = window.setInterval(
      () => setNow(Date.now()),
      1000
    );

    return () => {
      window.clearTimeout(initial);

      window.clearInterval(timer);
    };
  }, []);

  const expired =
    !Number.isFinite(expiration) ||
    (
      now !== null &&
      expiration <= now
    );

  async function handleDownload() {
    if (
      busyRef.current ||
      expired ||
      now === null ||
      expiration <= Date.now()
    ) {
      return;
    }
    busyRef.current = true;

    setIsDownloading(true);

    try {
      await downloadStoredExport(
        jobId
      );

      toast.success(
        "Secure download requested."
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to download report."
      );
    } finally {
      busyRef.current = false;

      setIsDownloading(false);
    }
  }

  return (
    <Button
      type="button"

      size="sm"

      variant="outline"

      disabled={
        expired ||
        now === null ||
        isDownloading
      }
      onClick={() =>
        void handleDownload()
      }
    >
      {isDownloading ? (
        <Loader2 className="mr-2 size-4 animate-spin" />
      ) : (
        <Download className="mr-2 size-4" />
      )}

      {expired
        ? "Expired"
        : isDownloading
          ? "Preparing..."
          : "Download"}
    </Button>
  );
}