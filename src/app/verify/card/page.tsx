import type {
  Metadata,
} from "next";

import {
  PublicCardVerification,
} from "@/features/id-cards/components/public-card-verification";

export const metadata: Metadata = {
  title:
    "Verify Participant ID Card | NPCMS",

  description:
    "Official National Principal Cup participant ID card verification.",

  robots: {
    index: false,

    follow: false,

    nocache: true,

    googleBot: {
      index: false,

      follow: false,

      noimageindex: true,
    },
  },

  referrer: "no-referrer",
};

export default function Page() {
  return (
    <PublicCardVerification />
  );
}